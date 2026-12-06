import type { Metadata, Viewport } from "next";
import { SmoothScroll } from "@/components/SmoothScroll";
import "./globals.css";

const SITE_URL = "https://manvor.vercel.app";

export const viewport: Viewport = {
  themeColor: "#05070c",
  colorScheme: "dark",
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "MANVOR — Premium Faux Leather Jackets in Pakistan | FW26 Drop",
    template: "%s | MANVOR",
  },
  description:
    "Shop MANVOR luxury 420 GSM faux leather jackets in Black, Brown, and Burgundy across Pakistan. Signature architectural tailored fit, brushed #8 steel hardware, breathable cupro lining.",
  applicationName: "MANVOR",
  keywords: [
    "MANVOR",
    "faux leather jackets",
    "premium jackets",
    "men's jackets Pakistan",
    "luxury jackets Pakistan",
    "black faux leather jacket",
    "brown faux leather jacket",
    "burgundy faux leather jacket",
  ],
  authors: [{ name: "MANVOR", url: `${SITE_URL}/` }],
  creator: "MANVOR",
  publisher: "MANVOR",
  alternates: {
    canonical: `${SITE_URL}/`,
  },
  openGraph: {
    type: "website",
    locale: "en_PK",
    url: `${SITE_URL}/`,
    siteName: "MANVOR",
    title: "MANVOR — Premium Faux Leather Jackets in Pakistan | FW26 Drop",
    description:
      "Architectural 420 GSM faux leather jackets in Black, Brown, and Burgundy. Brushed #8 YKK steel hardware, cupro lined, delivered across Pakistan.",
    images: [
      {
        url: "/images/hero-noir.jpg",
        width: 1280,
        height: 714,
        alt: "MANVOR Black Faux Leather Jacket — FW26 Luxury Collection",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "MANVOR — Premium Faux Leather Jackets in Pakistan | FW26 Drop",
    description:
      "Architectural 420 GSM faux leather jackets in Black, Brown, and Burgundy. Luxury outerwear in Pakistan.",
    images: ["/images/hero-noir.jpg"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  // Google Search Console HTML meta tag verification:
  // Set NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION in Vercel / .env.local,
  // or replace the placeholder token below with your Search Console verification code.
  verification: {
    google:
      process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION?.trim() ||
      "REPLACE_WITH_GOOGLE_SITE_VERIFICATION_CODE",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <head>
        <link
          rel="preload"
          as="image"
          href="/images/hero-noir.jpg"
          fetchPriority="high"
        />
        <link
          rel="preload"
          as="font"
          type="font/woff2"
          href="/fonts/panchang-800.woff2"
          crossOrigin="anonymous"
        />
        <link
          rel="preload"
          as="font"
          type="font/woff2"
          href="/fonts/satoshi-400.woff2"
          crossOrigin="anonymous"
        />
      </head>
      <body className="bg-[#05070c] text-[#f3f5fa] antialiased selection:bg-[#f3f5fa] selection:text-[#05070c]">
        <SmoothScroll />
        {children}
      </body>
    </html>
  );
}
