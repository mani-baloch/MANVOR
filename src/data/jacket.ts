export type ColorwayId = "noir" | "dusk" | "bloodline";

export interface GalleryView {
  key: "front" | "worn" | "back" | "detail";
  label: string;
  src: string;
  alt: string;
}

export interface SpecMetric {
  value: string;
  label: string;
}

export interface FeatureCard {
  index: string;
  title: string;
  body: string;
  image: string;
  icon: "collar" | "grain" | "zipper";
}

export interface Colorway {
  id: ColorwayId;
  lookNumber: string;
  name: string;
  title: string;
  tagline: string;
  colorName: string;
  swatchHex: string;
  price: number;
  heroLede: [string, string, string];
  description: string;
  heroImage: string;
  editorialHeadline: [string, string];
  editorialCopy: string;
  metrics: SpecMetric[];
  features: FeatureCard[];
  detailsList: string[];
  fitList: string[];
  careList: string[];
  views: GalleryView[];
  soldOutSizes: string[];
}

export const JACKET_PRICE_PKR = 4999;
export const COD_FEE_PKR = 200;

export function formatPKR(amount: number): string {
  return `${amount.toLocaleString("en-US")} PKR`;
}

export const SIZES = ["S", "M", "L", "XL"] as const;

export const SIZE_GUIDE_ROWS = [
  { size: "S", chest: '38–40"', shoulder: '18.0"', sleeve: '25.2"', length: '25.5"' },
  { size: "M", chest: '40–42"', shoulder: '18.8"', sleeve: '25.8"', length: '26.2"' },
  { size: "L", chest: '42–44"', shoulder: '19.5"', sleeve: '26.4"', length: '27.0"' },
  { size: "XL", chest: '44–46"', shoulder: '20.2"', sleeve: '27.0"', length: '27.6"' },
];

export const COLORWAYS: Colorway[] = [
  {
    id: "noir",
    lookNumber: "01",
    name: "Black Faux Leather Jacket",
    title: "BLACK FAUX LEATHER JACKET",
    tagline: "The one you grab on the way out.",
    colorName: "Obsidian Grain",
    swatchHex: "#151821",
    price: 4999,
    heroLede: [
      "Faux leather sculpted for night hours.",
      "420 GSM vegan grain, brushed steel zip,",
      "the one you grab on the way out.",
    ],
    description:
      "Cut in a clean boxy-tailored block from heavyweight 420 GSM pebbled faux leather. Finished with a sharp pointed collar, horizontal chest yoke seam, angled welt pockets, and custom brushed silver hardware.",
    heroImage: "/images/hero-noir.jpg",
    editorialHeadline: ["BUILT FOR", "EVERY EXIT."],
    editorialCopy:
      "Every panel of the Noir edition is engineered to break in without cracking—combining a supple, full-grain vegan shell with breathable matte cupro lining.",
    metrics: [
      { value: "420", label: "GSM VEGAN HIDE" },
      { value: "100%", label: "ANIMAL FREE" },
      { value: "#8 YKK", label: "BRUSHED METAL ZIP" },
      { value: "0", label: "CRACKING / PEEL" },
    ],
    features: [
      {
        index: "01",
        title: "STRUCTURED POINT COLLAR",
        body: "Interlined collar stand holds a crisp architectural frame open or zipped straight to the throat.",
        image: "/images/detail-noir.jpg",
        icon: "collar",
      },
      {
        index: "02",
        title: "PEBBLED MATTE GRAIN",
        body: "Water-repellent plant-backed polyurethane engineered with authentic micro-pebble depth and dry touch.",
        image: "/images/back-noir.jpg",
        icon: "grain",
      },
      {
        index: "03",
        title: "BOXED NIGHT DRAPE",
        body: "Dropped slightly at the shoulder with articulated sleeves and a clean cropped waist that sits right on the belt.",
        image: "/images/worn-noir.jpg",
        icon: "zipper",
      },
    ],
    detailsList: [
      "420 GSM high-density pebbled vegan faux leather shell",
      "Breathable 100% cupro twill interior lining with internal chest pocket",
      "Custom brushed nickel #8 YKK center front zipper",
      "Horizontal chest yoke seam with reinforced twin-needle topstitch",
      "Two angled welt hand pockets and structured snap-tab cuffs",
    ],
    fitList: [
      "Boxy, slightly cropped waist silhouette designed to layer over knitwear",
      "Model is 186 cm / 6'1\" and wears size M",
      "True to size — take your usual size for a sharp structured fit",
    ],
    careList: [
      "Wipe clean with a soft damp microfiber cloth after rain exposure",
      "Hang on a wide contoured hanger; never fold sharply or tumble dry",
      "Store away from direct radiator heat; no leather conditioning oils required",
    ],
    views: [
      {
        key: "worn",
        label: "Worn lookbook",
        src: "/images/worn-noir.jpg",
        alt: "Model wearing MANVOR Black Faux Leather Jacket",
      },
      {
        key: "front",
        label: "Front view",
        src: "/images/front-noir.jpg",
        alt: "MANVOR Black Faux Leather Jacket front studio view",
      },
      {
        key: "back",
        label: "Back view",
        src: "/images/back-noir.jpg",
        alt: "MANVOR Black Faux Leather Jacket back yoke view",
      },
      {
        key: "detail",
        label: "Collar & zip detail",
        src: "/images/detail-noir.jpg",
        alt: "Macro detail of MANVOR Black Faux Leather Jacket collar and brushed silver zipper",
      },
    ],
    soldOutSizes: [],
  },
  {
    id: "dusk",
    lookNumber: "02",
    name: "Brown Faux Leather Jacket",
    title: "BROWN FAUX LEATHER JACKET",
    tagline: "Made for the last light.",
    colorName: "Dark Espresso",
    swatchHex: "#31201a",
    price: 4999,
    heroLede: [
      "Burnished espresso faux leather.",
      "Made for the last light,",
      "tailored with razor-clean seams.",
    ],
    description:
      "A deep roasted-espresso finish with subtle satin depth that catches low evening light. Built on the exact MANVOR single-block pattern with horizontal chest yoke, silver hardware, and smooth satin-cupro lining.",
    heroImage: "/images/hero-dusk.jpg",
    editorialHeadline: ["MADE FOR THE", "LAST LIGHT."],
    editorialCopy:
      "Dusk replaces loud hardware with tonal espresso stitching and a rich multi-layered pigment coat that deepens cleanly with wear.",
    metrics: [
      { value: "420", label: "GSM VEGAN HIDE" },
      { value: "−10°C", label: "WIND SEALED" },
      { value: "100%", label: "CUPRO LINED" },
      { value: "#8 YKK", label: "SILVER HARDWARE" },
    ],
    features: [
      {
        index: "01",
        title: "BURNISHED ESPRESSO COAT",
        body: "Low-luster satin topcoat catches warm dusk highlights along the yoke seam and sleeve folds.",
        image: "/images/detail-dusk.jpg",
        icon: "collar",
      },
      {
        index: "02",
        title: "BACK YOKE ARCHITECTURE",
        body: "Full-width rear shoulder yoke and center spine seam stabilize the silhouette across the upper back.",
        image: "/images/back-dusk.jpg",
        icon: "grain",
      },
      {
        index: "03",
        title: "EFFORTLESS LAYERING",
        body: "Cut with clean armhole clearance to glide effortlessly over heavyweight merino or cotton tees.",
        image: "/images/worn-dusk.jpg",
        icon: "zipper",
      },
    ],
    detailsList: [
      "420 GSM smooth-sheen espresso vegan faux leather shell",
      "Wind-resistant laminated membrane backing for cold dusk commutes",
      "Custom brushed silver #8 YKK center zip with storm placket",
      "Tonal espresso high-tensile core-spun stitching throughout",
      "Twin deep welt side pockets lined in brushed cotton moleskin",
    ],
    fitList: [
      "Relaxed shoulder line with structured chest and tapered cuff",
      "Model is 185 cm / 6'1\" and wears size M",
      "Size up only if layering over heavy hoodies",
    ],
    careList: [
      "Spot clean gently using cold water and mild soap if needed",
      "Air dry naturally on a broad shoulder hanger",
      "Keep away from sharp abrasive surfaces and direct heat",
    ],
    views: [
      {
        key: "worn",
        label: "Worn lookbook",
        src: "/images/worn-dusk.jpg",
        alt: "Model wearing MANVOR Brown Faux Leather Jacket",
      },
      {
        key: "front",
        label: "Front view",
        src: "/images/front-dusk.jpg",
        alt: "MANVOR Brown Faux Leather Jacket front studio view",
      },
      {
        key: "back",
        label: "Back view",
        src: "/images/back-dusk.jpg",
        alt: "MANVOR Brown Faux Leather Jacket back yoke view",
      },
      {
        key: "detail",
        label: "Collar & zip detail",
        src: "/images/detail-dusk.jpg",
        alt: "Macro detail of MANVOR Brown Faux Leather Jacket collar and silver zipper",
      },
    ],
    soldOutSizes: [],
  },
  {
    id: "bloodline",
    lookNumber: "03",
    name: "Burgundy Faux Leather Jacket",
    title: "BURGUNDY FAUX LEATHER JACKET",
    tagline: "Some things run deeper.",
    colorName: "Oxblood Matte",
    swatchHex: "#441c24",
    price: 4999,
    heroLede: [
      "Deep oxblood vegan leather.",
      "Some things run deeper—",
      "sharp collar, cold steel, pure attitude.",
    ],
    description:
      "Limited archive oxblood edition. Rich wine-burgundy matte faux hide contrasted against cold brushed silver zip teeth, sculpted chest yoke seams, and a whisper-quiet cupro interior.",
    heroImage: "/images/hero-bloodline.jpg",
    editorialHeadline: ["SOME THINGS", "RUN DEEPER."],
    editorialCopy:
      "Dyed to a dark, nocturnal oxblood that reads nearly black in shadow and reveals deep crimson undertones under direct street light.",
    metrics: [
      { value: "430", label: "GSM ARCHIVE HIDE" },
      { value: "LTD", label: "SMALL BATCH DROP" },
      { value: "#8 YKK", label: "SILVER HARDWARE" },
      { value: "100%", label: "CRUELTY FREE" },
    ],
    features: [
      {
        index: "01",
        title: "NOCTURNAL OXBLOOD DYE",
        body: "Multi-pass deep burgundy pigment shifts from dark wine in daylight to near-obsidian after midnight.",
        image: "/images/detail-bloodline.jpg",
        icon: "collar",
      },
      {
        index: "02",
        title: "TAILORED BACK PANEL",
        body: "Clean dartless back construction maintains uninterrupted oxblood tone from collar to straight hem.",
        image: "/images/back-bloodline.jpg",
        icon: "grain",
      },
      {
        index: "03",
        title: "COLD SILVER CONTRAST",
        body: "High-grade brushed nickel zipper cuts a sharp vertical line against the deep burgundy shell.",
        image: "/images/worn-bloodline.jpg",
        icon: "zipper",
      },
    ],
    detailsList: [
      "430 GSM archive-weight matte oxblood vegan faux leather",
      "Numbered interior MANVOR woven archival label",
      "Heavy-gauge brushed silver front zip with solid metal puller",
      "Reinforced welt pockets and clean single-seam cuff band",
      "Smooth breathable dark charcoal cupro lining",
    ],
    fitList: [
      "Identical MANVOR signature boxy-tailored block",
      "Model is 187 cm / 6'1.5\" and wears size M",
      "True to size across shoulders and chest",
    ],
    careList: [
      "Wipe gently with a dry or lightly dampened lint-free cloth",
      "Store hung in the supplied breathable cotton garment bag",
      "Do not iron, dry clean, or expose to solvents",
    ],
    views: [
      {
        key: "worn",
        label: "Worn lookbook",
        src: "/images/worn-bloodline.jpg",
        alt: "Model wearing MANVOR Burgundy Faux Leather Jacket",
      },
      {
        key: "front",
        label: "Front view",
        src: "/images/front-bloodline.jpg",
        alt: "MANVOR Burgundy Faux Leather Jacket front studio view",
      },
      {
        key: "back",
        label: "Back view",
        src: "/images/back-bloodline.jpg",
        alt: "MANVOR Burgundy Faux Leather Jacket back yoke view",
      },
      {
        key: "detail",
        label: "Collar & zip detail",
        src: "/images/detail-bloodline.jpg",
        alt: "Macro detail of MANVOR Burgundy Faux Leather Jacket collar and brushed silver zipper",
      },
    ],
    soldOutSizes: ["XL"],
  },
];
