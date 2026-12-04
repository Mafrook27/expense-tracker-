import { and, asc, eq } from "drizzle-orm";
import { db, ensureDbReady } from "@/shared/db/client";
import { estateAccounts } from "@/shared/db/tables/estate-accounts";
import { estateEntries } from "@/shared/db/tables/estate-entries";
import {
  decryptField,
  decryptRequiredField,
  encryptField,
  encryptRequiredField,
} from "@/shared/security/crypto";
import type {
  CreateEstateAccountInput,
  CreateEstateEntryInput,
  ImportEstateInput,
  UpdateEstateAccountInput,
  UpdateEstateEntryInput,
} from "./schemas";
import type {
  EstateAccountItem,
  EstateAccountStatus,
  EstateAmountStatus,
  EstateEntryItem,
  EstateEntryKind,
  EstatePayload,
} from "./types";

export class EstateServiceError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

/** AAD binds each encrypted value to its owner, table and column. */
const aad = (userId: string, table: string, column: string) => `${userId}:${table}:${column}`;

const ACCOUNT_STATUS_ORDER: Record<EstateAccountStatus, number> = {
  IN_PROGRESS: 0,
  PENDING: 1,
  NOT_VERIFIED: 2,
  RECOVERED: 3,
};

function nullableTrim(value: string | null | undefined): string | null {
  const t = value?.trim();
  return t ? t : null;
}

async function assertAccountOwned(userId: string, accountId: string | null | undefined) {
  if (!accountId) return;
  const [row] = await db
    .select({ id: estateAccounts.id })
    .from(estateAccounts)
    .where(and(eq(estateAccounts.id, accountId), eq(estateAccounts.userId, userId)))
    .limit(1);
  if (!row) throw new EstateServiceError("Linked account not found", 404);
}

export async function getEstate(userId: string): Promise<EstatePayload> {
  await ensureDbReady();

  const [accountRows, entryRows] = await Promise.all([
    db
      .select()
      .from(estateAccounts)
      .where(eq(estateAccounts.userId, userId))
      .orderBy(asc(estateAccounts.sortOrder), asc(estateAccounts.createdAt)),
    db.select().from(estateEntries).where(eq(estateEntries.userId, userId)),
  ]);

  const withdrawnByAccount = new Map<string, number>();
  for (const e of entryRows) {
    if (e.kind === "WITHDRAWAL" && e.estateAccountId) {
      withdrawnByAccount.set(
        e.estateAccountId,
        (withdrawnByAccount.get(e.estateAccountId) ?? 0) + e.amount
      );
    }
  }

  const accounts: EstateAccountItem[] = accountRows.map((r) => {
    const withdrawnAmount = withdrawnByAccount.get(r.id) ?? 0;
    const amountStatus = r.amountStatus as EstateAmountStatus;
    const status = r.status as EstateAccountStatus;
    const remainingAmount =
      amountStatus === "UNKNOWN" || status === "RECOVERED"
        ? 0
        : Math.max(0, r.expectedAmount - withdrawnAmount);
    return {
      id: r.id,
      institution: decryptRequiredField(r.institution, aad(userId, "estate_accounts", "institution")),
      accountLabel: decryptField(r.accountLabel, aad(userId, "estate_accounts", "account_label")),
      expectedAmount: r.expectedAmount,
      amountStatus,
      status,
      notes: decryptField(r.notes, aad(userId, "estate_accounts", "notes")),
      sortOrder: r.sortOrder,
      withdrawnAmount,
      remainingAmount,
    };
  });

  accounts.sort(
    (a, b) =>
      ACCOUNT_STATUS_ORDER[a.status] - ACCOUNT_STATUS_ORDER[b.status] || a.sortOrder - b.sortOrder
  );

  const accountName = new Map(
    accounts.map((a) => [a.id, a.accountLabel ? `${a.institution} · ${a.accountLabel}` : a.institution])
  );

  const entries: EstateEntryItem[] = entryRows
    .map((r) => ({
      id: r.id,
      kind: r.kind as EstateEntryKind,
      estateAccountId: r.estateAccountId,
      accountName: r.estateAccountId ? (accountName.get(r.estateAccountId) ?? null) : null,
      date: r.date,
      party: decryptField(r.party, aad(userId, "estate_entries", "party")),
      holder: decryptField(r.holder, aad(userId, "estate_entries", "holder")),
      amount: r.amount,
      notes: decryptField(r.notes, aad(userId, "estate_entries", "notes")),
    }))
    // Dated entries oldest first; undated ones after them.
    .sort((a, b) => (a.date ?? "9999").localeCompare(b.date ?? "9999"));

  const sumKind = (kind: EstateEntryKind) =>
    entries.filter((e) => e.kind === kind).reduce((s, e) => s + e.amount, 0);
  const withdrawnTotal = sumKind("WITHDRAWAL");
  const loanRepaidTotal = sumKind("LOAN_REPAID");
  const otherTotal = sumKind("OTHER");
  const notDone = accounts.filter((a) => a.status !== "RECOVERED");

  return {
    accounts,
    entries,
    summary: {
      totalAccounts: accounts.length,
      recoveredAccounts: accounts.length - notDone.length,
      notVerifiedAccounts: accounts.filter((a) => a.status === "NOT_VERIFIED").length,
      recoveredTotal: withdrawnTotal + loanRepaidTotal + otherTotal,
      withdrawnTotal,
      loanRepaidTotal,
      otherTotal,
      pendingKnown: notDone.reduce((s, a) => s + a.remainingAmount, 0),
      pendingUnknownCount: notDone.filter((a) => a.amountStatus === "UNKNOWN").length,
      expectedKnown: accounts
        .filter((a) => a.amountStatus !== "UNKNOWN")
        .reduce((s, a) => s + a.expectedAmount, 0),
    },
  };
}

// ---------- Accounts ----------

export async function createEstateAccount(
  userId: string,
  data: CreateEstateAccountInput,
  sortOrder?: number
) {
  await ensureDbReady();
  const id = `est-${crypto.randomUUID().slice(0, 10)}`;
  const nowIso = new Date().toISOString();

  let order = sortOrder;
  if (order === undefined) {
    const rows = await db
      .select({ sortOrder: estateAccounts.sortOrder })
      .from(estateAccounts)
      .where(eq(estateAccounts.userId, userId));
    order = rows.reduce((m, r) => Math.max(m, r.sortOrder), -1) + 1;
  }

  await db.insert(estateAccounts).values({
    id,
    userId,
    institution: encryptRequiredField(data.institution.trim(), aad(userId, "estate_accounts", "institution")),
    accountLabel: encryptField(nullableTrim(data.accountLabel), aad(userId, "estate_accounts", "account_label")),
    expectedAmount: data.amountStatus === "UNKNOWN" ? 0 : data.expectedAmount,
    amountStatus: data.amountStatus,
    status: data.status,
    notes: encryptField(nullableTrim(data.notes), aad(userId, "estate_accounts", "notes")),
    sortOrder: order,
    createdAt: nowIso,
    updatedAt: nowIso,
  });
  return { id };
}

export async function updateEstateAccount(
  userId: string,
  id: string,
  patch: UpdateEstateAccountInput
) {
  await ensureDbReady();
  const [existing] = await db
    .select()
    .from(estateAccounts)
    .where(and(eq(estateAccounts.id, id), eq(estateAccounts.userId, userId)))
    .limit(1);
  if (!existing) throw new EstateServiceError("Account not found", 404);

  const nextAmountStatus = patch.amountStatus ?? existing.amountStatus;

  await db
    .update(estateAccounts)
    .set({
      ...(patch.institution !== undefined
        ? {
            institution: encryptRequiredField(
              patch.institution.trim(),
              aad(userId, "estate_accounts", "institution")
            ),
          }
        : {}),
      ...(patch.accountLabel !== undefined
        ? {
            accountLabel: encryptField(
              nullableTrim(patch.accountLabel),
              aad(userId, "estate_accounts", "account_label")
            ),
          }
        : {}),
      ...(patch.amountStatus !== undefined ? { amountStatus: patch.amountStatus } : {}),
      ...(nextAmountStatus === "UNKNOWN"
        ? { expectedAmount: 0 }
        : patch.expectedAmount !== undefined
          ? { expectedAmount: patch.expectedAmount }
          : {}),
      ...(patch.status !== undefined ? { status: patch.status } : {}),
      ...(patch.notes !== undefined
        ? { notes: encryptField(nullableTrim(patch.notes), aad(userId, "estate_accounts", "notes")) }
        : {}),
      updatedAt: new Date().toISOString(),
    })
    .where(and(eq(estateAccounts.id, id), eq(estateAccounts.userId, userId)));
}

export async function deleteEstateAccount(userId: string, id: string) {
  await ensureDbReady();
  const [existing] = await db
    .select({ id: estateAccounts.id })
    .from(estateAccounts)
    .where(and(eq(estateAccounts.id, id), eq(estateAccounts.userId, userId)))
    .limit(1);
  if (!existing) throw new EstateServiceError("Account not found", 404);

  // Keep the money history; just unlink it from the removed account.
  await db
    .update(estateEntries)
    .set({ estateAccountId: null })
    .where(and(eq(estateEntries.estateAccountId, id), eq(estateEntries.userId, userId)));
  await db
    .delete(estateAccounts)
    .where(and(eq(estateAccounts.id, id), eq(estateAccounts.userId, userId)));
}

// ---------- Entries ----------

export async function createEstateEntry(userId: string, data: CreateEstateEntryInput) {
  await ensureDbReady();
  await assertAccountOwned(userId, data.estateAccountId);
  const id = `ese-${crypto.randomUUID().slice(0, 10)}`;

  await db.insert(estateEntries).values({
    id,
    userId,
    kind: data.kind,
    estateAccountId: data.estateAccountId ?? null,
    date: data.date ?? null,
    party: encryptField(nullableTrim(data.party), aad(userId, "estate_entries", "party")),
    holder: encryptField(nullableTrim(data.holder), aad(userId, "estate_entries", "holder")),
    amount: data.amount,
    notes: encryptField(nullableTrim(data.notes), aad(userId, "estate_entries", "notes")),
    createdAt: new Date().toISOString(),
  });
  return { id };
}

export async function updateEstateEntry(
  userId: string,
  id: string,
  patch: UpdateEstateEntryInput
) {
  await ensureDbReady();
  const [existing] = await db
    .select({ id: estateEntries.id })
    .from(estateEntries)
    .where(and(eq(estateEntries.id, id), eq(estateEntries.userId, userId)))
    .limit(1);
  if (!existing) throw new EstateServiceError("Entry not found", 404);
  if (patch.estateAccountId !== undefined) {
    await assertAccountOwned(userId, patch.estateAccountId);
  }

  await db
    .update(estateEntries)
    .set({
      ...(patch.kind !== undefined ? { kind: patch.kind } : {}),
      ...(patch.estateAccountId !== undefined ? { estateAccountId: patch.estateAccountId } : {}),
      ...(patch.date !== undefined ? { date: patch.date } : {}),
      ...(patch.party !== undefined
        ? { party: encryptField(nullableTrim(patch.party), aad(userId, "estate_entries", "party")) }
        : {}),
      ...(patch.holder !== undefined
        ? { holder: encryptField(nullableTrim(patch.holder), aad(userId, "estate_entries", "holder")) }
        : {}),
      ...(patch.amount !== undefined ? { amount: patch.amount } : {}),
      ...(patch.notes !== undefined
        ? { notes: encryptField(nullableTrim(patch.notes), aad(userId, "estate_entries", "notes")) }
        : {}),
    })
    .where(and(eq(estateEntries.id, id), eq(estateEntries.userId, userId)));
}

export async function deleteEstateEntry(userId: string, id: string) {
  await ensureDbReady();
  const [existing] = await db
    .select({ id: estateEntries.id })
    .from(estateEntries)
    .where(and(eq(estateEntries.id, id), eq(estateEntries.userId, userId)))
    .limit(1);
  if (!existing) throw new EstateServiceError("Entry not found", 404);
  await db
    .delete(estateEntries)
    .where(and(eq(estateEntries.id, id), eq(estateEntries.userId, userId)));
}

// ---------- One-time import ----------

/**
 * Loads the starting list from a private JSON file. Refuses when data already
 * exists so a second click can never create duplicates.
 */
export async function importEstate(userId: string, data: ImportEstateInput) {
  await ensureDbReady();
  const [anyAccount] = await db
    .select({ id: estateAccounts.id })
    .from(estateAccounts)
    .where(eq(estateAccounts.userId, userId))
    .limit(1);
  const [anyEntry] = await db
    .select({ id: estateEntries.id })
    .from(estateEntries)
    .where(eq(estateEntries.userId, userId))
    .limit(1);
  if (anyAccount || anyEntry) {
    throw new EstateServiceError("Import works only on an empty panel. Delete existing rows first.", 409);
  }

  const refs = new Set<string>();
  for (const a of data.accounts) {
    if (refs.has(a.ref)) throw new EstateServiceError(`Duplicate account ref "${a.ref}"`);
    refs.add(a.ref);
  }
  for (const e of data.entries) {
    if (e.accountRef && !refs.has(e.accountRef)) {
      throw new EstateServiceError(`Entry refers to unknown account ref "${e.accountRef}"`);
    }
  }

  const idByRef = new Map<string, string>();
  for (const [index, { ref, ...account }] of data.accounts.entries()) {
    const { id } = await createEstateAccount(userId, account, index);
    idByRef.set(ref, id);
  }
  for (const { accountRef, ...entry } of data.entries) {
    await createEstateEntry(userId, {
      ...entry,
      estateAccountId: accountRef ? (idByRef.get(accountRef) ?? null) : null,
    });
  }

  return { accounts: data.accounts.length, entries: data.entries.length };
}
