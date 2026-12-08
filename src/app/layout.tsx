import type { Metadata, Viewport } from "next";
import { Inter, Noto_Sans_Devanagari } from "next/font/google";
import "./globals.css";
import { LanguageProvider } from "@/components/LanguageProvider";
import { PwaProvider } from "@/components/pwa/PwaProvider";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const devanagari = Noto_Sans_Devanagari({
  variable: "--font-devanagari",
  subsets: ["devanagari"],
  weight: ["400", "500", "600", "700"],
});

export const viewport: Viewport = {
  themeColor: "#0B2545",
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  applicationName: "IAF Prep",
  title: "IAF Prep",
  description:
    "Private bilingual Computer-Based Test (CBT) PWA for Indian Air Force preparation.",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    title: "IAF Prep",
    statusBarStyle: "black-translucent",
  },
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
  robots: {
    index: false,
    follow: false,
    nocache: true,
    googleBot: {
      index: false,
      follow: false,
    },
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${inter.variable} ${devanagari.variable} antialiased min-h-screen bg-slate-50 text-slate-900`}
      >
        <PwaProvider>
          <LanguageProvider>{children}</LanguageProvider>
        </PwaProvider>
      </body>
    </html>
  );
}
