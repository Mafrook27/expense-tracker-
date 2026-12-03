import type { Metadata, Viewport } from "next";
import { DM_Serif_Display, Inter, Source_Serif_4 } from "next/font/google";
import { Toaster } from "sonner";
import { BRAND } from "@/shared/config/brand";
import { AuthProvider } from "@/shared/providers/auth-provider";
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
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: BRAND.name,
  },
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-192.svg", type: "image/svg+xml" },
    ],
    apple: "/icons/icon-192.png",
  },
};

export const viewport: Viewport = {
  themeColor: "#246141",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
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
          <AuthProvider>
            <PwaRegister />
            {children}
            <Toaster richColors position="bottom-right" />
          </AuthProvider>
        </PreferencesProvider>
      </body>
    </html>
  );
}
