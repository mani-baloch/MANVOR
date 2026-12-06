import type { Metadata } from "next";
import { HomePageClient } from "@/components/HomePageClient";
import { StoreJsonLd } from "@/components/StoreJsonLd";

export const metadata: Metadata = {
  alternates: {
    canonical: "https://manvor.vercel.app/",
  },
};

export default function HomePage() {
  return (
    <>
      <StoreJsonLd />
      <HomePageClient />
    </>
  );
}
