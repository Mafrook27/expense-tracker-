export type IndianBankCategory =
  | "private"
  | "public"
  | "payments"
  | "small-finance"
  | "foreign";

export interface IndianBankEntry {
  slug: string;
  name: string;
  category: IndianBankCategory;
  popular?: boolean;
  aliases?: readonly string[];
  brandColor?: string;
}

export const INDIAN_BANK_CDN_BASE =
  "https://cdn.jsdelivr.net/gh/praveenpuglia/indian-banks/assets/logos";

export const INDIAN_BANK_CATEGORY_LABELS: Record<IndianBankCategory, string> = {
  public: "Public Sector",
  private: "Private Sector",
  payments: "Payments Bank",
  "small-finance": "Small Finance",
  foreign: "Foreign Bank",
};

const POPULAR_META: Record<
  string,
  { popular?: boolean; aliases?: string[]; brandColor?: string }
> = {
  hdfc: { popular: true, aliases: ["HDFC"], brandColor: "#004C8F" },
  sbin: { popular: true, aliases: ["SBI"], brandColor: "#2563EB" },
  icic: { popular: true, aliases: ["ICICI"], brandColor: "#B02A30" },
  utib: { popular: true, aliases: ["Axis", "UTIB"], brandColor: "#97144D" },
  kkbk: { popular: true, aliases: ["Kotak", "Kotak Bank"], brandColor: "#ED1C24" },
  ioba: { popular: true, aliases: ["IOB"], brandColor: "#1D4ED8" },
  ipos: { popular: true, aliases: ["IPPB", "India Post"], brandColor: "#C2593F" },
  cnrb: { popular: true, aliases: ["Canara"], brandColor: "#0284C7" },
  barb: { popular: true, aliases: ["BOB", "Baroda"], brandColor: "#EA580C" },
  punb: { popular: true, aliases: ["PNB"], brandColor: "#881337" },
  idfb: { popular: true, aliases: ["IDFC", "IDFC First"], brandColor: "#9D174D" },
  indb: { popular: true, aliases: ["IndusInd"], brandColor: "#9A3412" },
  fdrl: { popular: true, aliases: ["Federal"], brandColor: "#1E40AF" },
  yesb: { popular: true, aliases: ["Yes Bank"], brandColor: "#1D4ED8" },
  aubl: { popular: true, aliases: ["AU", "AU Bank"], brandColor: "#7C3AED" },
  airp: { popular: true, aliases: ["Airtel"], brandColor: "#DC2626" },
  pytm: { popular: true, aliases: ["Paytm"], brandColor: "#0284C7" },
  jiop: { popular: true, aliases: ["Jio"], brandColor: "#2563EB" },
  ubin: { popular: true, aliases: ["Union Bank", "UBI"], brandColor: "#DC2626" },
  bkid: { popular: true, aliases: ["BOI"], brandColor: "#D97706" },
  cbin: { aliases: ["CBI", "Central Bank"], brandColor: "#1D4ED8" },
  idib: { aliases: ["IB", "Indian Bank"], brandColor: "#1E3A8A" },
  kvbl: { aliases: ["KVB", "Karur Vysya"], brandColor: "#246141" },
  sibl: { aliases: ["SIB", "South Indian"], brandColor: "#B91C1C" },
  tmbl: { aliases: ["TMB"], brandColor: "#7C3AED" },
  ciub: { aliases: ["CUB", "City Union"], brandColor: "#0284C7" },
  scbl: { aliases: ["Standard Chartered"], brandColor: "#059669" },
  hsbc: { aliases: ["HSBC"], brandColor: "#DC2626" },
  dbss: { aliases: ["DBS"], brandColor: "#DC2626" },
  citi: { aliases: ["Citibank"], brandColor: "#1D4ED8" },
  fino: { aliases: ["FINO"], brandColor: "#1D4ED8" },
  nesf: { aliases: ["Slice", "North East Small Finance"], brandColor: "#7C3AED" },
};

const RAW_BANKS: [string, string, IndianBankCategory][] = [
  ["hdfc", "HDFC Bank", "private"],
  ["sbin", "State Bank of India", "public"],
  ["icic", "ICICI Bank Limited", "private"],
  ["utib", "Axis Bank", "private"],
  ["kkbk", "Kotak Mahindra Bank Limited", "private"],
  ["ioba", "Indian Overseas Bank", "public"],
  ["ipos", "India Post Payments Bank", "payments"],
  ["cnrb", "Canara Bank", "public"],
  ["barb", "Bank of Baroda", "public"],
  ["punb", "Punjab National Bank", "public"],
  ["idfb", "IDFC First Bank Limited", "private"],
  ["indb", "IndusInd Bank", "private"],
  ["fdrl", "Federal Bank", "private"],
  ["yesb", "Yes Bank", "private"],
  ["aubl", "AU Small Finance Bank Limited", "small-finance"],
  ["ubin", "Union Bank of India", "public"],
  ["bkid", "Bank of India", "public"],
  ["airp", "Airtel Payments Bank", "payments"],
  ["pytm", "Paytm Payments Bank", "payments"],
  ["jiop", "Jio Payments Bank", "payments"],
  ["abbl", "AB Bank", "foreign"],
  ["abna", "NatWest Markets", "foreign"],
  ["anzb", "Australia and New Zealand Banking Group", "foreign"],
  ["barc", "Barclays Bank", "foreign"],
  ["bbkm", "Bank of Bahrain and Kuwait", "foreign"],
  ["bcey", "Bank of Ceylon", "foreign"],
  ["bdbl", "Bandhan Bank", "private"],
  ["bnpa", "BNP Paribas", "foreign"],
  ["bofa", "Bank of America", "foreign"],
  ["botm", "MUFG Bank", "foreign"],
  ["cbin", "Central Bank of India", "public"],
  ["chas", "J.P. Morgan Chase Bank", "foreign"],
  ["citi", "Citibank", "foreign"],
  ["ciub", "City Union Bank", "private"],
  ["clbl", "Capital Small Finance Bank", "small-finance"],
  ["crly", "Crédit Agricole Corporate and Investment Bank", "foreign"],
  ["csbk", "CSB Bank Limited", "private"],
  ["ctcb", "CTBC Bank", "foreign"],
  ["dbss", "DBS Bank India", "foreign"],
  ["dcbl", "DCB Bank Limited", "private"],
  ["deut", "Deutsche Bank", "foreign"],
  ["dlxb", "Dhanalakshmi Bank", "private"],
  ["ebil", "Emirates NBD Bank", "foreign"],
  ["esfb", "Equitas Small Finance Bank", "small-finance"],
  ["esmf", "ESAF Small Finance Bank", "small-finance"],
  ["fino", "FINO Payments Bank", "payments"],
  ["firn", "FirstRand Bank", "foreign"],
  ["hsbc", "HSBC", "foreign"],
  ["hvbk", "Woori Bank", "foreign"],
  ["ibbk", "Maybank Indonesia", "foreign"],
  ["ibkl", "IDBI Bank", "private"],
  ["ibko", "Industrial Bank of Korea", "foreign"],
  ["icbk", "Industrial and Commercial Bank of China", "foreign"],
  ["idib", "Indian Bank", "public"],
  ["jaka", "Jammu and Kashmir Bank", "private"],
  ["jsfb", "Jana Small Finance Bank", "small-finance"],
  ["karb", "Karnataka Bank Limited", "private"],
  ["kbkb", "KB Kookmin Bank", "foreign"],
  ["koex", "Hana Bank", "foreign"],
  ["kvbl", "Karur Vysya Bank", "private"],
  ["mahb", "Bank of Maharashtra", "public"],
  ["mhcb", "Mizuho Bank", "foreign"],
  ["mshq", "Mashreq Bank", "foreign"],
  ["nbad", "First Abu Dhabi Bank", "foreign"],
  ["nesf", "slice Small Finance Bank", "small-finance"],
  ["nosc", "Scotiabank", "foreign"],
  ["ntbl", "The Nainital Bank Limited", "private"],
  ["psib", "Punjab and Sind Bank", "public"],
  ["qnba", "Qatar National Bank", "foreign"],
  ["rabo", "Rabobank", "foreign"],
  ["ratn", "RBL Bank Limited", "private"],
  ["sabr", "Sberbank", "foreign"],
  ["sbld", "Sonali Bank", "foreign"],
  ["scbl", "Standard Chartered Bank", "foreign"],
  ["shbk", "Shinhan Bank", "foreign"],
  ["sibl", "South Indian Bank", "private"],
  ["smbc", "Sumitomo Mitsui Banking Corporation", "foreign"],
  ["smcb", "Shivalik Small Finance Bank", "small-finance"],
  ["soge", "Société Générale", "foreign"],
  ["stcb", "SBM Bank India", "foreign"],
  ["sury", "Suryoday Small Finance Bank", "small-finance"],
  ["tmbl", "Tamilnad Mercantile Bank Limited", "private"],
  ["ucba", "UCO Bank", "public"],
  ["ujvn", "Ujjivan Small Finance Bank Ltd", "small-finance"],
  ["unba", "Unity Small Finance Bank", "small-finance"],
  ["uovb", "United Overseas Bank", "foreign"],
  ["utks", "Utkarsh Small Finance Bank", "small-finance"],
];

export const INDIAN_BANKS_CATALOG: IndianBankEntry[] = RAW_BANKS.map(
  ([slug, name, category]) => {
    const extra = POPULAR_META[slug];
    return {
      slug,
      name,
      category,
      popular: extra?.popular ?? false,
      aliases: extra?.aliases,
      brandColor: extra?.brandColor,
    };
  }
);

export function mergeRemoteBanksData(
  banksJson: Record<string, string>,
  typesJson: Record<string, IndianBankCategory>
): IndianBankEntry[] {
  const entries: IndianBankEntry[] = Object.entries(banksJson).map(
    ([slug, name]) => {
      const extra = POPULAR_META[slug];
      return {
        slug,
        name,
        category: typesJson[slug] ?? "private",
        popular: extra?.popular ?? false,
        aliases: extra?.aliases,
        brandColor: extra?.brandColor,
      };
    }
  );

  return entries.sort((a, b) => {
    if (Boolean(a.popular) !== Boolean(b.popular)) {
      return a.popular ? -1 : 1;
    }
    return a.name.localeCompare(b.name);
  });
}

export function getBankLogoCandidates(slug: string): string[] {
  const clean = slug.trim().toLowerCase();
  if (!clean) return [];
  return [
    `${INDIAN_BANK_CDN_BASE}/${clean}/symbol.svg`,
    `${INDIAN_BANK_CDN_BASE}/${clean}/symbol.png`,
    `${INDIAN_BANK_CDN_BASE}/${clean}/logo.svg`,
    `${INDIAN_BANK_CDN_BASE}/${clean}/logo.png`,
  ];
}

function normalizeBankQuery(input: string): string {
  return input
    .toLowerCase()
    .replace(/\b(limited|ltd|bank|of|india|payments?)\b/g, " ")
    .replace(/[^a-z0-9]/g, "")
    .trim();
}

export function resolveIndianBank(
  bankSlug?: string | null,
  institution?: string | null
): IndianBankEntry | null {
  if (bankSlug) {
    const bySlug = INDIAN_BANKS_CATALOG.find(
      (b) => b.slug === bankSlug.trim().toLowerCase()
    );
    if (bySlug) return bySlug;
  }

  if (!institution) return null;
  const rawLower = institution.trim().toLowerCase();
  if (!rawLower) return null;

  // Exact full-name or slug match
  const exact = INDIAN_BANKS_CATALOG.find(
    (b) => b.slug === rawLower || b.name.toLowerCase() === rawLower
  );
  if (exact) return exact;

  // Alias match (e.g. SBI, IOB, HDFC, IPPB)
  const aliasMatch = INDIAN_BANKS_CATALOG.find((b) =>
    b.aliases?.some((al) => {
      const aLow = al.toLowerCase();
      return rawLower === aLow || rawLower.includes(aLow);
    })
  );
  if (aliasMatch) return aliasMatch;

  // Normalized stem match (e.g. "ICICI Bank" -> "ICICI Bank Limited")
  const normalizedInput = normalizeBankQuery(rawLower);
  if (!normalizedInput) return null;

  return (
    INDIAN_BANKS_CATALOG.find((b) => {
      const normName = normalizeBankQuery(b.name);
      return (
        normName === normalizedInput ||
        normName.includes(normalizedInput) ||
        normalizedInput.includes(normName)
      );
    }) ?? null
  );
}
