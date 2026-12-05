import type { Metadata } from "next";
import { SmoothScroll } from "@/components/SmoothScroll";
import "./globals.css";

export const metadata: Metadata = {
  title: "MANVOR — Signature Faux Leather Jacket | FW26 Drop",
  description:
    "Single-silhouette architectural faux leather jackets in Noir, Dusk, and Bloodline. 420 GSM pebbled vegan hide, brushed #8 steel hardware, cupro lined.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <head>
        <link rel="preconnect" href="https://api.fontshare.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://api.fontshare.com/v2/css?f[]=panchang@300,400,500,800&f[]=satoshi@400,500,700&display=swap"
        />
      </head>
      <body className="bg-[#05070c] text-[#f3f5fa] antialiased selection:bg-[#f3f5fa] selection:text-[#05070c]">
        <SmoothScroll />
        {children}
      </body>
    </html>
  );
}
