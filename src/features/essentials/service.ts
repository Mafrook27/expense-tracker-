import { eq } from "drizzle-orm";
import { db, ensureDbReady } from "@/shared/db/client";
import { accounts } from "@/shared/db/tables/accounts";
import { assets } from "@/shared/db/tables/assets";
import { financialProfile } from "@/shared/db/tables/financial-profile";
import { decryptRequiredField } from "@/shared/security/crypto";
import type { UpdateFinancialProfileInput } from "./schemas";
import type { EssentialsHealthPayload, HealthStatus } from "./types";

function estimateYearsToFi(savingsRateDecimal: number): number | null {
  if (savingsRateDecimal <= 0.01) return null;
  if (savingsRateDecimal >= 0.99) return 1;
  const r = 0.05;
  const targetRatio = (25 * (1 - savingsRateDecimal)) / savingsRateDecimal;
  const years = Math.log(1 + targetRatio * r) / Math.log(1 + r);
  return Math.max(1, Math.round(years));
}

export async function getEssentialsHealth(
  userId: string
): Promise<EssentialsHealthPayload> {
  await ensureDbReady();

  const [profileRows, rawAccounts, rawAssets] = await Promise.all([
    db
      .select()
      .from(financialProfile)
      .where(eq(financialProfile.userId, userId))
      .limit(1),
    db.select().from(accounts).where(eq(accounts.userId, userId)),
    db.select().from(assets).where(eq(assets.userId, userId)),
  ]);

  const accountRows = rawAccounts.map((a) => ({
    ...a,
    name: decryptRequiredField(a.name, `${userId}:accounts:name`),
  }));
  const assetRows = rawAssets.map((a) => ({
    ...a,
    name: decryptRequiredField(a.name, `${userId}:assets:name`),
    tags: decryptRequiredField(a.tags ?? "", `${userId}:assets:tags`),
  }));

  const profile = profileRows[0] ?? {
    id: `profile-${userId}`,
    monthlyIncome: 0,
    monthlyExpense: 0,
    termInsuranceCover: 0,
    healthInsuranceCover: 0,
    dependents: 0,
    updatedAt: new Date().toISOString(),
  };

  const emergencyAccounts = accountRows.filter(
    (a) => a.isEmergency && a.balance > 0
  );
  const emergencyAssets = assetRows.filter((a) =>
    a.tags
      .split(",")
      .map((t) => t.trim().toLowerCase())
      .includes("emergency")
  );

  const totalTagged =
    emergencyAccounts.reduce((s, a) => s + a.balance, 0) +
    emergencyAssets.reduce((s, a) => s + a.currentValue, 0);

  const runwayMonths =
    profile.monthlyExpense > 0
      ? Number((totalTagged / profile.monthlyExpense).toFixed(1))
      : 0;

  const emergencyStatus: HealthStatus =
    runwayMonths >= 6 ? "Strong" : runwayMonths >= 3 ? "OK" : "Risky";
  const emergencyPoints =
    runwayMonths >= 6 ? 2.5 : runwayMonths >= 3 ? 1.8 : Math.min(1.5, runwayMonths * 0.5);

  const monthlySavings = Math.max(0, profile.monthlyIncome - profile.monthlyExpense);
  const ratePct =
    profile.monthlyIncome > 0
      ? Math.max(0, Math.round((monthlySavings / profile.monthlyIncome) * 100))
      : 0;
  const savingsStatus: HealthStatus =
    ratePct >= 30 ? "Strong" : ratePct >= 15 ? "OK" : "Risky";
  const savingsPoints =
    ratePct >= 30 ? 2.5 : ratePct >= 15 ? 1.8 : Math.min(1.4, (ratePct / 15) * 1.4);
  const yearsToFi = estimateYearsToFi(ratePct / 100);

  const multiplier = profile.dependents > 0 ? 12 : 5;
  const recommendedTerm =
    profile.monthlyIncome > 0
      ? Math.max(2500000, profile.monthlyIncome * 12 * multiplier)
      : 0;
  const termRatio =
    recommendedTerm > 0 ? Math.min(100, (profile.termInsuranceCover / recommendedTerm) * 100) : 0;
  const termStatus: HealthStatus =
    termRatio >= 85 ? "Strong" : termRatio >= 40 ? "OK" : "Risky";
  const termPoints = Number(((termRatio / 100) * 2.5).toFixed(2));

  const recommendedHealth = 500000 + profile.dependents * 250000;
  const healthRatio =
    recommendedHealth > 0
      ? Math.min(100, (profile.healthInsuranceCover / recommendedHealth) * 100)
      : 0;
  const healthStatus: HealthStatus =
    healthRatio >= 90 ? "Strong" : healthRatio >= 50 ? "OK" : "Risky";
  const healthPoints = Number(((healthRatio / 100) * 2.5).toFixed(2));

  const overallScore = Number(
    Math.min(10, emergencyPoints + savingsPoints + termPoints + healthPoints).toFixed(1)
  );
  const overallLabel =
    overallScore >= 7.5
      ? "Strong"
      : overallScore >= 4.5
        ? "Getting There"
        : "Needs Work";

  return {
    profile,
    overallScore,
    overallLabel,
    emergencyFund: {
      totalTagged,
      runwayMonths,
      status: emergencyStatus,
      taggedAccountNames: [
        ...emergencyAccounts.map((a) => a.name),
        ...emergencyAssets.map((a) => a.name),
      ],
    },
    savingsRate: {
      ratePct,
      monthlySavings,
      yearsToFi,
      status: savingsStatus,
    },
    termInsurance: {
      cover: profile.termInsuranceCover,
      recommendedCover: recommendedTerm,
      coverageRatioPct: Math.round(termRatio),
      status: termStatus,
    },
    healthInsurance: {
      cover: profile.healthInsuranceCover,
      recommendedCover: recommendedHealth,
      dependents: profile.dependents,
      coverageRatioPct: Math.round(healthRatio),
      status: healthStatus,
    },
  };
}

export async function updateFinancialProfile(
  userId: string,
  input: UpdateFinancialProfileInput
) {
  await ensureDbReady();
  const existing = await db
    .select()
    .from(financialProfile)
    .where(eq(financialProfile.userId, userId))
    .limit(1);
  const nowIso = new Date().toISOString();

  if (existing.length === 0) {
    await db.insert(financialProfile).values({
      id: `profile-${userId}`,
      userId,
      ...input,
      updatedAt: nowIso,
    });
  } else {
    await db
      .update(financialProfile)
      .set({ ...input, updatedAt: nowIso })
      .where(eq(financialProfile.id, existing[0].id));
  }

  return getEssentialsHealth(userId);
}
