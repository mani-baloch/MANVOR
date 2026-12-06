import { COLORWAYS, SIZES } from "@/data/jacket";

const SITE_URL = "https://manvor.vercel.app";

export function StoreJsonLd() {
  const organizationId = `${SITE_URL}/#organization`;
  const websiteId = `${SITE_URL}/#website`;

  const productSchemas = COLORWAYS.map((cw) => {
    const uniqueImages = Array.from(
      new Set([cw.heroImage, ...cw.views.map((view) => view.src)])
    ).map((src) => `${SITE_URL}${src}`);

    const allSizesSoldOut = SIZES.every((size) =>
      cw.soldOutSizes.includes(size)
    );

    return {
      "@type": "Product",
      "@id": `${SITE_URL}/#product-${cw.id}`,
      name: cw.name,
      description: cw.description,
      sku: `MANVOR-${cw.id.toUpperCase()}`,
      brand: {
        "@type": "Brand",
        name: "MANVOR",
      },
      category: "Apparel & Accessories > Clothing > Outerwear > Jackets",
      color: cw.colorName,
      material: "420 GSM Pebbled Vegan Faux Leather",
      image: uniqueImages,
      url: `${SITE_URL}/#shop`,
      offers: {
        "@type": "Offer",
        url: `${SITE_URL}/#shop`,
        priceCurrency: "PKR",
        price: cw.price,
        availability: allSizesSoldOut
          ? "https://schema.org/OutOfStock"
          : "https://schema.org/InStock",
        itemCondition: "https://schema.org/NewCondition",
        seller: {
          "@id": organizationId,
        },
      },
    };
  });

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": organizationId,
        name: "MANVOR",
        url: `${SITE_URL}/`,
        logo: `${SITE_URL}/images/manvor-logo.jpg`,
        image: `${SITE_URL}/images/hero-noir.jpg`,
        description:
          "MANVOR Faux Leather Atelier — architectural 420 GSM vegan faux leather jackets crafted for luxury outerwear in Pakistan.",
        sameAs: [
          "https://www.instagram.com/manvor.official?dmpr=MWZiNW1veHMzODJxcQ==",
          "https://www.facebook.com/share/18UVLGnSk9/",
        ],
      },
      {
        "@type": "WebSite",
        "@id": websiteId,
        name: "MANVOR",
        url: `${SITE_URL}/`,
        inLanguage: "en-PK",
        publisher: {
          "@id": organizationId,
        },
      },
      ...productSchemas,
    ],
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
      }}
    />
  );
}
