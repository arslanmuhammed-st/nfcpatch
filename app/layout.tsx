import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { ThemeProvider } from "@/components/ThemeProvider";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "NFCPATCH — Çoklu Akıllı NFC & Dinamik QR Yönetim Platformu",
  description:
    "Google Yorum, Instagram, WhatsApp, IBAN Hızlı Ödeme, Sahibinden ve Çoklu Link akıllı NFC/QR kart yönetim altyapısı",
  icons: {
    icon: "/icon.png?v=2",
    apple: "/icon.png?v=2",
  },
};

const themeInitScript = `
(function() {
  try {
    var t = localStorage.getItem('nfcpatch-theme');
    if (t === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  } catch (e) {}
})();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="tr" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-[#ffffff] dark:bg-[#09090b] text-[#1d1d1f] dark:text-[#fafafa] min-h-screen transition-colors duration-200`}
      >
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
