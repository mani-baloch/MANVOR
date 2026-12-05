import type { Metadata } from "next";
import { SmoothScroll } from "@/components/SmoothScroll";
import "./globals.css";

export const metadata: Metadata = {
  title: "MANVOR — Signature Faux Leather Jacket | FW26 Drop",
  description:
    "Single-silhouette architectural faux leather jackets in Black, Brown, and Burgundy. 420 GSM pebbled vegan hide, brushed #8 steel hardware, cupro lined.",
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
