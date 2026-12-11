import "./globals.css";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Geist } from "next/font/google";
import { cn } from "@/lib/utils";
import type { Metadata } from "next";
import { Analytics } from "@vercel/analytics/next"
import { SpeedInsights } from "@vercel/speed-insights/next"
import ChatbotWidget from "@/components/chatbot-widget";

const geist = Geist({subsets:['latin'],variable:'--font-sans'});


export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    
    <html
      lang="id"
      data-theme="blue"
      suppressHydrationWarning
      className={cn("font-sans", geist.variable)}
    >
      <body className="min-h-screen bg-background text-foreground">
        <Navbar />

        <main>{children}</main>
        <Analytics />
        <SpeedInsights/>
        <ChatbotWidget />
        <Footer />
      </body>
    </html>
  );
  
}

export const metadata: Metadata = {
  // Judul tebal yang muncul di WhatsApp
  title: "Portal Warga RT 07/XIV Bukit Amarilis",

  // Teks deskripsi di bawah judul
  description:
    "Sistem informasi, transparansi keuangan, dan agenda warga RT 007 / RW XIV Bukit Amarilis.",

  // Konfigurasi Open Graph untuk WhatsApp, Facebook, Telegram, dll
  openGraph: {
    title: "Portal Warga RT 07/XIV Bukit Amarilis",
    description:
      "Sistem informasi, transparansi keuangan, dan agenda warga RT 007 / RW XIV Bukit Amarilis.",
    url: "https://myamarilis.id",
    siteName: "MyAmarilis",
    images: [
      {
        // WAJIB URL absolut lengkap (bukan hanya '/og-image.jpg')
        url: "https://myamarilis.id/og-image.jpg",
        width: 800,
        height: 430,
        alt: "Logo RT 07/XIV Bukit Amarilis",
      },
    ],
    locale: "id_ID",
    type: "website",
  },
};