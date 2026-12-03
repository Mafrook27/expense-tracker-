import { eq } from "drizzle-orm";
import type { LibSQLDatabase } from "drizzle-orm/libsql";
import { encryptField, encryptRequiredField, hashSecret } from "@/shared/security/crypto";
import type * as schema from "./schema";
import {
  accounts,
  allocationTargets,
  assets,
  budgets,
  financialProfile,
  goals,
  liabilities,
  recurringRules,
  sipPlans,
  snapshots,
  transactions,
  users,
} from "./schema";

type Db = LibSQLDatabase<typeof schema>;

export const DEMO_USER_ID = "usr-demo";
export const DEMO_USER_EMAIL = "demo@outlay.app";
export const DEMO_USER_PASSWORD = "OutlayDemo123!";
export const DEMO_USER_PIN = "123456";

function isoMonthDate(monthsAgo: number, day: number): string {
  const now = new Date();
  const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - monthsAgo, day));
  return d.toISOString().slice(0, 10);
}

export async function seedDatabaseIfEmpty(db: Db) {
  const [existingDemoUser] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.id, DEMO_USER_ID))
    .limit(1);

  if (!existingDemoUser) {
    const nowIso = new Date().toISOString();
    const [passwordHash, pinHash] = await Promise.all([
      hashSecret(DEMO_USER_PASSWORD),
      hashSecret(DEMO_USER_PIN),
    ]);
    await db
      .insert(users)
      .values({
        id: DEMO_USER_ID,
        email: DEMO_USER_EMAIL,
        name: "Demo Ledger",
        passwordHash,
        emailVerified: true,
        pinHash,
        pinLength: 6,
        pinFailedAttempts: 0,
        pinIdleMinutes: 15,
        createdAt: nowIso,
        updatedAt: nowIso,
      })
      .onConflictDoNothing();
  }

  const existingDemoAccounts = await db
    .select({ id: accounts.id })
    .from(accounts)
    .where(eq(accounts.userId, DEMO_USER_ID))
    .limit(1);

  if (existingDemoAccounts.length > 0) {
    const existingProfile = await db
      .select({ id: financialProfile.id })
      .from(financialProfile)
      .where(eq(financialProfile.userId, DEMO_USER_ID))
      .limit(1);
    if (existingProfile.length === 0) {
      await insertDefaultFinancialProfile(db, DEMO_USER_ID);
    }
    return;
  }

  await insertSampleData(db, DEMO_USER_ID);
}

export async function clearAllData(db: Db, userId: string) {
  await db.delete(recurringRules).where(eq(recurringRules.userId, userId));
  await db.delete(transactions).where(eq(transactions.userId, userId));
  await db.delete(accounts).where(eq(accounts.userId, userId));
  await db.delete(assets).where(eq(assets.userId, userId));
  await db.delete(liabilities).where(eq(liabilities.userId, userId));
  await db.delete(snapshots).where(eq(snapshots.userId, userId));
  await db.delete(financialProfile).where(eq(financialProfile.userId, userId));
  await db.delete(allocationTargets).where(eq(allocationTargets.userId, userId));
  await db.delete(sipPlans).where(eq(sipPlans.userId, userId));
  await db.delete(budgets).where(eq(budgets.userId, userId));
  await db.delete(goals).where(eq(goals.userId, userId));
}

export async function resetAndSeedDatabase(db: Db, userId: string) {
  await clearAllData(db, userId);
  await insertSampleData(db, userId);
}

async function insertDefaultFinancialProfile(db: Db, userId: string) {
  const id = userId === DEMO_USER_ID ? "profile-default" : `profile-${userId}`;
  await db.insert(financialProfile).values({
    id,
    userId,
    monthlyIncome: 171200,
    monthlyExpense: 43800,
    termInsuranceCover: 10000000,
    healthInsuranceCover: 500000,
    dependents: 2,
    updatedAt: new Date().toISOString(),
  });
}

async function insertSampleData(db: Db, userId: string) {
  const nowIso = new Date().toISOString();
  const suffix = userId === DEMO_USER_ID ? "" : `-${crypto.randomUUID().slice(0, 6)}`;

  const idHdfc = `acc-hdfc-salary${suffix}`;
  const idIcici = `acc-icici-daily${suffix}`;
  const idBackup = `acc-ippb-backup${suffix}`;
  const idZerodha = `acc-zerodha-broker${suffix}`;
  const idAxisCc = `acc-axis-cc${suffix}`;
  const idWallet = `acc-cash-wallet${suffix}`;

  const encAccName = (v: string) =>
    encryptRequiredField(v, `${userId}:accounts:name`);
  const encAccInst = (v: string) =>
    encryptRequiredField(v, `${userId}:accounts:institution`);
  const encAccMask = (v: string | null) =>
    encryptField(v, `${userId}:accounts:accountMask`);

  await db.insert(accounts).values([
    {
      id: idHdfc,
      userId,
      name: encAccName("Primary Account"),
      type: "SAVINGS",
      groupType: "BANK",
      institution: encAccInst("HDFC Bank"),
      accountMask: encAccMask("4821"),
      isDefault: true,
      isEmergency: true,
      accentColor: "#2563EB",
      balance: 245000,
      currency: "INR",
      createdAt: nowIso,
    },
    {
      id: idIcici,
      userId,
      name: encAccName("Everyday Reserve"),
      type: "CHECKING",
      groupType: "BANK",
      institution: encAccInst("State Bank of India"),
      accountMask: encAccMask("8075"),
      isDefault: false,
      isEmergency: true,
      accentColor: "#D97706",
      balance: 82000,
      currency: "INR",
      createdAt: nowIso,
    },
    {
      id: idBackup,
      userId,
      name: encAccName("Digital Savings"),
      type: "SAVINGS",
      groupType: "BANK",
      institution: encAccInst("ICICI Bank"),
      accountMask: encAccMask("1904"),
      isDefault: false,
      isEmergency: false,
      accentColor: "#E11D48",
      balance: 40000,
      currency: "INR",
      createdAt: nowIso,
    },
    {
      id: idZerodha,
      userId,
      name: encAccName("Zerodha"),
      type: "BROKER",
      groupType: "BROKER",
      institution: encAccInst("Zerodha"),
      accountMask: null,
      isDefault: false,
      isEmergency: false,
      accentColor: "#D97706",
      balance: 28500,
      currency: "INR",
      createdAt: nowIso,
    },
    {
      id: idAxisCc,
      userId,
      name: encAccName("Axis Ace Card"),
      type: "CREDIT_CARD",
      groupType: "CREDIT_CARD",
      institution: encAccInst("Axis Bank"),
      accountMask: encAccMask("9214"),
      isDefault: false,
      isEmergency: false,
      accentColor: "#7B3F7A",
      balance: -46000,
      currency: "INR",
      createdAt: nowIso,
    },
    {
      id: idWallet,
      userId,
      name: encAccName("Cash Wallet"),
      type: "CASH",
      groupType: "CASH",
      institution: encAccInst("Wallet"),
      accountMask: null,
      isDefault: false,
      isEmergency: false,
      accentColor: "#2C6E49",
      balance: 14000,
      currency: "INR",
      createdAt: nowIso,
    },
  ]);

  const encAstName = (v: string) =>
    encryptRequiredField(v, `${userId}:assets:name`);
  const encAstInst = (v: string | null) =>
    encryptField(v, `${userId}:assets:institution`);
  const encAstTags = (v: string) =>
    encryptRequiredField(v, `${userId}:assets:tags`);

  await db.insert(assets).values([
    {
      id: `ast-flat${suffix}`,
      userId,
      name: encAstName("2BHK Apartment, Whitefield"),
      category: "REAL_ESTATE",
      subType: "Residential Property",
      investedAmount: 5000000,
      currentValue: 6500000,
      currency: "INR",
      geography: "India",
      institution: encAstInst("Self-held"),
      tags: encAstTags(""),
      updatedAt: nowIso,
    },
    {
      id: `ast-nifty${suffix}`,
      userId,
      name: encAstName("UTI Nifty 50 Index Fund"),
      category: "EQUITY",
      subType: "Index Mutual Fund",
      investedAmount: 610000,
      currentValue: 862000,
      currency: "INR",
      geography: "India",
      institution: encAstInst("Zerodha"),
      tags: encAstTags("retirement,core"),
      updatedAt: nowIso,
    },
    {
      id: `ast-ppfc${suffix}`,
      userId,
      name: encAstName("Parag Parikh Flexi Cap"),
      category: "EQUITY",
      subType: "Equity Mutual Fund",
      investedAmount: 485000,
      currentValue: 634000,
      currency: "INR",
      geography: "India",
      institution: encAstInst("Zerodha"),
      tags: encAstTags("core"),
      updatedAt: nowIso,
    },
    {
      id: `ast-nasdaq${suffix}`,
      userId,
      name: encAstName("Motilal Oswal Nasdaq 100 FoF"),
      category: "EQUITY",
      subType: "International ETF / FoF",
      investedAmount: 310000,
      currentValue: 420000,
      currency: "INR",
      geography: "USA",
      institution: encAstInst("Groww"),
      tags: encAstTags("global"),
      updatedAt: nowIso,
    },
    {
      id: `ast-hdfc-eq${suffix}`,
      userId,
      name: encAstName("HDFC Bank (250 shares)"),
      category: "EQUITY",
      subType: "Direct Equity",
      investedAmount: 181000,
      currentValue: 242000,
      currency: "INR",
      geography: "India",
      institution: encAstInst("Zerodha"),
      tags: encAstTags(""),
      updatedAt: nowIso,
    },
    {
      id: `ast-epf${suffix}`,
      userId,
      name: encAstName("EPF / VPF Corpus"),
      category: "DEBT",
      subType: "EPF / VPF",
      investedAmount: 781000,
      currentValue: 781000,
      currency: "INR",
      geography: "India",
      institution: encAstInst("EPFO"),
      tags: encAstTags("retirement"),
      updatedAt: nowIso,
    },
    {
      id: `ast-ppf${suffix}`,
      userId,
      name: encAstName("PPF Account (SBI)"),
      category: "DEBT",
      subType: "PPF",
      investedAmount: 523000,
      currentValue: 523000,
      currency: "INR",
      geography: "India",
      institution: encAstInst("SBI"),
      tags: encAstTags("tax-saving"),
      updatedAt: nowIso,
    },
    {
      id: `ast-gold${suffix}`,
      userId,
      name: encAstName("Sovereign Gold Bonds (2023)"),
      category: "COMMODITIES",
      subType: "Gold / SGB",
      investedAmount: 250000,
      currentValue: 318000,
      currency: "INR",
      geography: "India",
      institution: encAstInst("RBI / Zerodha"),
      tags: encAstTags("hedge"),
      updatedAt: nowIso,
    },
  ]);

  const encLiaName = (v: string) =>
    encryptRequiredField(v, `${userId}:liabilities:name`);

  await db.insert(liabilities).values([
    {
      id: `lia-home${suffix}`,
      userId,
      name: encLiaName("HDFC Home Loan"),
      type: "HOME_LOAN",
      principalAmount: 4500000,
      outstandingBalance: 3820000,
      interestRate: 8.45,
      emiAmount: 39200,
      currency: "INR",
      updatedAt: nowIso,
    },
    {
      id: `lia-car${suffix}`,
      userId,
      name: encLiaName("Vehicle Loan"),
      type: "VEHICLE_LOAN",
      principalAmount: 720000,
      outstandingBalance: 418000,
      interestRate: 9.1,
      emiAmount: 15800,
      currency: "INR",
      updatedAt: nowIso,
    },
    {
      id: `lia-cc${suffix}`,
      userId,
      name: encLiaName("Axis Ace Card Outstanding"),
      type: "CREDIT_CARD",
      principalAmount: 46000,
      outstandingBalance: 46000,
      interestRate: 0,
      emiAmount: 0,
      currency: "INR",
      updatedAt: nowIso,
    },
  ]);

  const snapshotSeries = [
    { monthsAgo: 8, label: "Year baseline", assets: 9480000, liabilities: 4500000 },
    { monthsAgo: 7, label: null, assets: 9630000, liabilities: 4450000 },
    { monthsAgo: 6, label: null, assets: 9730000, liabilities: 4420000 },
    { monthsAgo: 5, label: null, assets: 9860000, liabilities: 4390000 },
    { monthsAgo: 4, label: null, assets: 9980000, liabilities: 4360000 },
    { monthsAgo: 3, label: null, assets: 10100000, liabilities: 4340000 },
    { monthsAgo: 2, label: "Annual bonus", assets: 10220000, liabilities: 4310000 },
    { monthsAgo: 1, label: null, assets: 10340000, liabilities: 4300000 },
    { monthsAgo: 0, label: "Latest", assets: 10689500, liabilities: 4284000 },
  ];

  await db.insert(snapshots).values(
    snapshotSeries.map((s, idx) => ({
      id: `snap-${idx + 1}${suffix}`,
      userId,
      date: isoMonthDate(s.monthsAgo, 2),
      label: encryptField(s.label, `${userId}:snapshots:label`),
      totalAssets: s.assets,
      totalLiabilities: s.liabilities,
      netWorth: s.assets - s.liabilities,
      currency: "INR",
      createdAt: nowIso,
    }))
  );

  const encTxDesc = (v: string) =>
    encryptRequiredField(v, `${userId}:transactions:description`);
  const encTxNotes = (v: string | null) =>
    encryptField(v, `${userId}:transactions:notes`);
  const encTxTags = (v: string) =>
    encryptRequiredField(v, `${userId}:transactions:tags`);

  const rawTxs: {
    id: string;
    accountId: string;
    type: string;
    category: string;
    description: string;
    amount: number;
    date: string;
    isRecurring: boolean;
    tags?: string;
    notes: string | null;
  }[] = [
    {
      id: "tx-1",
      accountId: idHdfc,
      type: "INCOME",
      category: "SALARY",
      description: "Monthly salary credit",
      amount: 168000,
      date: isoMonthDate(0, 1),
      isRecurring: true,
      tags: "income,salary",
      notes: "Net take-home pay",
    },
    {
      id: "tx-2",
      accountId: idIcici,
      type: "INCOME",
      category: "DIVIDEND",
      description: "HDFC Bank & ETF dividend",
      amount: 3200,
      date: isoMonthDate(0, 2),
      isRecurring: false,
      notes: null,
    },
    {
      id: "tx-3",
      accountId: idHdfc,
      type: "INVESTMENT",
      category: "INVESTMENT",
      description: "Monthly Nifty 50 & Flexi Cap SIP",
      amount: 45000,
      date: isoMonthDate(0, 2),
      isRecurring: true,
      tags: "sip,core",
      notes: "Automated Zerodha Coin SIP",
    },
    {
      id: "tx-4",
      accountId: idIcici,
      type: "EXPENSE",
      category: "GROCERIES",
      description: "BigBasket & DMart essentials",
      amount: 14200,
      date: isoMonthDate(0, 3),
      isRecurring: false,
      notes: "Monthly pantry + fresh produce",
    },
    {
      id: "tx-5",
      accountId: idAxisCc,
      type: "EXPENSE",
      category: "FOOD",
      description: "Swiggy & weekend coffee",
      amount: 9600,
      date: isoMonthDate(0, 2),
      isRecurring: false,
      notes: null,
    },
    {
      id: "tx-6",
      accountId: idAxisCc,
      type: "EXPENSE",
      category: "SHOPPING",
      description: "Amazon & Myntra order",
      amount: 7400,
      date: isoMonthDate(0, 3),
      isRecurring: false,
      notes: "Running shoes & desk cable tray",
    },
    {
      id: "tx-7",
      accountId: idIcici,
      type: "EXPENSE",
      category: "TRANSPORT",
      description: "Uber rides & fuel refill",
      amount: 5200,
      date: isoMonthDate(0, 2),
      isRecurring: false,
      notes: null,
    },
    {
      id: "tx-8",
      accountId: idHdfc,
      type: "EXPENSE",
      category: "UTILITIES",
      description: "BESCOM electricity + ACT fiber",
      amount: 4300,
      date: isoMonthDate(0, 1),
      isRecurring: true,
      notes: "Auto-pay bill",
    },
    {
      id: "tx-9",
      accountId: idWallet,
      type: "EXPENSE",
      category: "ENTERTAINMENT",
      description: "Cinema & streaming bundle",
      amount: 3100,
      date: isoMonthDate(0, 2),
      isRecurring: false,
      notes: null,
    },
    {
      id: "tx-10",
      accountId: idHdfc,
      type: "INCOME",
      category: "SALARY",
      description: "Monthly salary credit",
      amount: 168000,
      date: isoMonthDate(1, 1),
      isRecurring: true,
      notes: null,
    },
    {
      id: "tx-11",
      accountId: idHdfc,
      type: "INVESTMENT",
      category: "INVESTMENT",
      description: "Monthly Nifty 50 & Flexi Cap SIP",
      amount: 45000,
      date: isoMonthDate(1, 5),
      isRecurring: true,
      notes: null,
    },
    {
      id: "tx-12",
      accountId: idAxisCc,
      type: "EXPENSE",
      category: "TRANSPORT",
      description: "Coorg weekend road trip",
      amount: 18500,
      date: isoMonthDate(1, 19),
      isRecurring: false,
      notes: "Stay + highway tolls",
    },
    {
      id: "tx-13",
      accountId: idIcici,
      type: "EXPENSE",
      category: "GROCERIES",
      description: "Monthly supermarket restock",
      amount: 12800,
      date: isoMonthDate(1, 8),
      isRecurring: false,
      notes: null,
    },
    {
      id: "tx-14",
      accountId: idHdfc,
      type: "EXPENSE",
      category: "UTILITIES",
      description: "Electricity + fiber broadband",
      amount: 4300,
      date: isoMonthDate(1, 10),
      isRecurring: true,
      notes: null,
    },
    {
      id: "tx-15",
      accountId: idAxisCc,
      type: "EXPENSE",
      category: "FOOD",
      description: "Team lunch & dining out",
      amount: 8200,
      date: isoMonthDate(1, 14),
      isRecurring: false,
      notes: null,
    },
    {
      id: "tx-16",
      accountId: idIcici,
      type: "EXPENSE",
      category: "HEALTHCARE",
      description: "Annual health checkup",
      amount: 6400,
      date: isoMonthDate(1, 22),
      isRecurring: false,
      notes: "Preventive lab panel",
    },
    {
      id: "tx-17",
      accountId: idHdfc,
      type: "TRANSFER",
      category: "CREDIT_CARD_PAYMENT",
      description: "Axis Ace card bill settlement",
      amount: 29400,
      date: isoMonthDate(1, 25),
      isRecurring: false,
      notes: null,
    },
    {
      id: "tx-18",
      accountId: idHdfc,
      type: "INCOME",
      category: "SALARY",
      description: "Monthly salary credit",
      amount: 168000,
      date: isoMonthDate(2, 1),
      isRecurring: true,
      notes: null,
    },
    {
      id: "tx-19",
      accountId: idHdfc,
      type: "INCOME",
      category: "OTHER",
      description: "Quarterly performance bonus",
      amount: 85000,
      date: isoMonthDate(2, 12),
      isRecurring: false,
      notes: "Q3 payout",
    },
    {
      id: "tx-20",
      accountId: idHdfc,
      type: "INVESTMENT",
      category: "INVESTMENT",
      description: "SIP + Sovereign Gold top-up",
      amount: 65000,
      date: isoMonthDate(2, 15),
      isRecurring: false,
      notes: null,
    },
    {
      id: "tx-21",
      accountId: idIcici,
      type: "EXPENSE",
      category: "GROCERIES",
      description: "Organic market & staples",
      amount: 11900,
      date: isoMonthDate(2, 7),
      isRecurring: false,
      notes: null,
    },
    {
      id: "tx-22",
      accountId: idAxisCc,
      type: "EXPENSE",
      category: "EDUCATION",
      description: "TypeScript & systems course",
      amount: 4900,
      date: isoMonthDate(2, 18),
      isRecurring: false,
      notes: null,
    },
    {
      id: "tx-23",
      accountId: idHdfc,
      type: "EXPENSE",
      category: "UTILITIES",
      description: "Electricity + fiber broadband",
      amount: 4150,
      date: isoMonthDate(2, 10),
      isRecurring: true,
      notes: null,
    },
    {
      id: "tx-24",
      accountId: idAxisCc,
      type: "EXPENSE",
      category: "SHOPPING",
      description: "Festive gifts & homeware",
      amount: 14600,
      date: isoMonthDate(2, 24),
      isRecurring: false,
      notes: null,
    },
  ];

  await db.insert(transactions).values(
    rawTxs.map((tx) => ({
      id: `${tx.id}${suffix}`,
      userId,
      accountId: tx.accountId,
      type: tx.type,
      category: tx.category,
      description: encTxDesc(tx.description),
      amount: tx.amount,
      currency: "INR",
      date: tx.date,
      isRecurring: tx.isRecurring,
      tags: encTxTags(tx.tags ?? ""),
      notes: encTxNotes(tx.notes),
      createdAt: nowIso,
    }))
  );

  await insertDefaultFinancialProfile(db, userId);

  await db.insert(budgets).values([
    { userId, category: "GROCERIES", monthlyLimit: 12000, updatedAt: nowIso },
    { userId, category: "FOOD", monthlyLimit: 8000, updatedAt: nowIso },
    { userId, category: "UTILITIES", monthlyLimit: 5000, updatedAt: nowIso },
    { userId, category: "TRANSPORT", monthlyLimit: 4500, updatedAt: nowIso },
    { userId, category: "ENTERTAINMENT", monthlyLimit: 4000, updatedAt: nowIso },
    { userId, category: "SHOPPING", monthlyLimit: 10000, updatedAt: nowIso },
  ]);

  const encRecDesc = (v: string) =>
    encryptRequiredField(v, `${userId}:recurring_rules:description`);
  const currentYm = new Date().toISOString().slice(0, 7);

  await db.insert(recurringRules).values([
    {
      id: `rec-salary${suffix}`,
      userId,
      accountId: idHdfc,
      type: "INCOME",
      category: "SALARY",
      description: encRecDesc("Monthly Tech Salary Credit"),
      amount: 171200,
      dayOfMonth: 1,
      active: true,
      lastPostedMonth: currentYm,
      createdAt: nowIso,
    },
    {
      id: `rec-emi${suffix}`,
      userId,
      accountId: idHdfc,
      type: "EXPENSE",
      category: "EMI_LOANS",
      description: encRecDesc("Home Loan EMI"),
      amount: 34200,
      dayOfMonth: 5,
      active: true,
      lastPostedMonth: currentYm,
      createdAt: nowIso,
    },
    {
      id: `rec-utilities${suffix}`,
      userId,
      accountId: idHdfc,
      type: "EXPENSE",
      category: "UTILITIES",
      description: encRecDesc("Electricity + Fiber Broadband"),
      amount: 4200,
      dayOfMonth: 10,
      active: true,
      lastPostedMonth: null,
      createdAt: nowIso,
    },
    {
      id: `rec-sip-nifty${suffix}`,
      userId,
      accountId: idHdfc,
      type: "INVESTMENT",
      category: "INVESTMENT",
      description: encRecDesc("UTI Nifty 50 Index SIP"),
      amount: 25000,
      dayOfMonth: 7,
      active: true,
      lastPostedMonth: currentYm,
      createdAt: nowIso,
    },
    {
      id: `rec-subs${suffix}`,
      userId,
      accountId: idAxisCc,
      type: "EXPENSE",
      category: "SUBSCRIPTIONS",
      description: encRecDesc("Cloud, Music & Streaming Bundle"),
      amount: 1650,
      dayOfMonth: 15,
      active: true,
      lastPostedMonth: null,
      createdAt: nowIso,
    },
  ]);

  const encGoalName = (v: string) =>
    encryptRequiredField(v, `${userId}:goals:name`);
  const encGoalNotes = (v: string | null) =>
    encryptField(v, `${userId}:goals:notes`);

  await db.insert(goals).values([
    {
      id: `goal-emergency${suffix}`,
      userId,
      name: encGoalName("6-Month Emergency Reserve"),
      category: "EMERGENCY",
      targetAmount: 300000,
      currentAmount: 245000,
      monthlyContribution: 12000,
      targetDate: "2027-06",
      notes: encGoalNotes("Parked across HDFC Savings & Liquid reserve"),
      createdAt: nowIso,
    },
    {
      id: `goal-prepay${suffix}`,
      userId,
      name: encGoalName("Home Loan Principal Prepayment"),
      category: "HOME",
      targetAmount: 1000000,
      currentAmount: 420000,
      monthlyContribution: 25000,
      targetDate: "2028-12",
      notes: encGoalNotes("Annual 1-EMI extra principal acceleration"),
      createdAt: nowIso,
    },
    {
      id: `goal-travel${suffix}`,
      userId,
      name: encGoalName("Europe Family Trip"),
      category: "TRAVEL",
      targetAmount: 450000,
      currentAmount: 185000,
      monthlyContribution: 18000,
      targetDate: "2028-04",
      notes: encGoalNotes("Flights + Schengen rail & stays"),
      createdAt: nowIso,
    },
    {
      id: `goal-fi${suffix}`,
      userId,
      name: encGoalName("Financial Independence Corpus"),
      category: "RETIREMENT",
      targetAmount: 25000000,
      currentAmount: 6500000,
      monthlyContribution: 60000,
      targetDate: "2036-03",
      notes: encGoalNotes("25x annual expenses target"),
      createdAt: nowIso,
    },
  ]);
}
