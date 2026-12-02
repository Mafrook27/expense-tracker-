import type { Metadata, Viewport } from "next";
import { DM_Serif_Display, Inter, Source_Serif_4 } from "next/font/google";
import { Toaster } from "sonner";
import { BRAND } from "@/shared/config/brand";
import { PreferencesProvider } from "@/shared/providers/preferences-provider";
import { PwaRegister } from "@/shared/ui/pwa-register";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const dmSerif = DM_Serif_Display({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-dm-serif",
  display: "swap",
});

const sourceSerif = Source_Serif_4({
  subsets: ["latin"],
  weight: ["400", "600"],
  variable: "--font-source-serif",
  display: "swap",
});

export const metadata: Metadata = {
  title: `${BRAND.name} · ${BRAND.tagline}`,
  description: BRAND.description,
  manifest: "/manifest.json",
  icons: {
    icon: "/icons/icon-192.svg",
    apple: "/icons/icon-192.svg",
  },
};

export const viewport: Viewport = {
  themeColor: "#2C6E49",
};

const themeBootScript = `
  try {
    var t = localStorage.getItem("outlay:theme");
    if (t === "dark") document.documentElement.classList.add("dark");
  } catch (e) {}
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${inter.variable} ${dmSerif.variable} ${sourceSerif.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeBootScript }} />
      </head>
      <body className="min-h-screen antialiased selection:bg-[var(--accent)] selection:text-[var(--accent-foreground)]">
        <PreferencesProvider>
          <PwaRegister />
          {children}
          <Toaster richColors position="bottom-right" />
        </PreferencesProvider>
      </body>
    </html>
  );
}
