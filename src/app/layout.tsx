import type { Metadata, Viewport } from "next";
import "./globals.css";
import { AppProviders } from "@/components/providers/app-providers";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { FloatingActions } from "@/components/layout/floating-actions";
import { getAppUrl } from "@/lib/env";

export const viewport: Viewport = {
  themeColor: "#065f46",
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  metadataBase: new URL(getAppUrl()),
  title: {
    default: "HopeBridge Foundation | Transparent Charitable Fundraising in India",
    template: "%s | HopeBridge Foundation",
  },
  description:
    "Support verified grassroots causes across India in hunger relief, education, primary healthcare, elder care, women empowerment, and emergency relief with radical financial transparency.",
  manifest: "/manifest.json",
  openGraph: {
    type: "website",
    locale: "en_IN",
    siteName: "HopeBridge Foundation",
    title: "Small Acts of Kindness. Meaningful Change.",
    description:
      "Verified Indian nonprofit fundraising platform powered by Razorpay and real-time public financial transparency.",
    images: [{ url: "/images/hero-community.svg", width: 1200, height: 760 }],
  },
  twitter: {
    card: "summary_large_image",
    title: "HopeBridge Foundation",
    description: "Small Acts of Kindness. Meaningful Change.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-white text-gray-900 antialiased dark:bg-[#0b1411] dark:text-gray-100">
        <AppProviders>
          <Navbar />
          <main>{children}</main>
          <Footer />
          <FloatingActions />
        </AppProviders>
      </body>
    </html>
  );
}
