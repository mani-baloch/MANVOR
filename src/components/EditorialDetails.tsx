"use client";

import { Layers, ShieldCheck, SlidersHorizontal } from "lucide-react";
import { Colorway } from "@/data/jacket";

interface EditorialDetailsProps {
  activeColorway: Colorway;
}

function FeatureIcon({ kind }: { kind: "collar" | "grain" | "zipper" }) {
  if (kind === "collar") {
    return <ShieldCheck className="size-4 text-[#f3f5fa]" strokeWidth={1.6} />;
  }
  if (kind === "grain") {
    return <Layers className="size-4 text-[#f3f5fa]" strokeWidth={1.6} />;
  }
  return <SlidersHorizontal className="size-4 text-[#f3f5fa]" strokeWidth={1.6} />;
}

export function EditorialDetails({ activeColorway }: EditorialDetailsProps) {
  return (
    <div id="lookbook" className="px-[var(--pad)] pb-14 pt-8 sm:pb-20 sm:pt-12 md:pt-16">
      {/* Editorial Split Headline */}
      <div className="mb-8 sm:mb-10 md:mb-14">
        <div className="mb-3 text-[10.5px] font-medium uppercase tracking-[0.12em] text-[#f3f5fa]/60 sm:mb-4 sm:text-[11px]">
          LOOK {activeColorway.lookNumber} · THE DETAILS
        </div>

        <div className="grid grid-cols-1 items-end gap-5 sm:gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
          <h3
            className="font-display font-light uppercase leading-[1.04] tracking-[-0.02em] text-[#f3f5fa]"
            style={{ fontSize: "clamp(26px, 5.2vw, 74px)" }}
          >
            <span className="block">{activeColorway.editorialHeadline[0]}</span>
            <span className="block text-[#f3f5fa]/65">
              {activeColorway.editorialHeadline[1]}
            </span>
          </h3>

          <p className="text-[14.5px] leading-[1.58] text-[#f3f5fa]/68">
            {activeColorway.editorialCopy}
          </p>
        </div>
      </div>

      {/* 4-Column Technical Spec Metrics Grid */}
      <div className="grid grid-cols-2 border-y border-[#f3f5fa]/16 md:grid-cols-4">
        {activeColorway.metrics.map((metric, idx) => (
          <div
            key={`${activeColorway.id}-${metric.label}`}
            className={`flex flex-col justify-between gap-3.5 py-5 sm:gap-5 sm:py-7 ${
              idx % 2 === 0 ? "pr-4 sm:pr-5" : "pl-4 sm:pl-5 border-l border-[#f3f5fa]/16"
            } md:px-6 ${
              idx === 0 ? "md:pl-0 md:border-l-0" : "md:border-l md:border-[#f3f5fa]/16"
            } ${idx >= 2 ? "border-t border-[#f3f5fa]/16 md:border-t-0" : ""}`}
          >
            <div
              className="font-display font-light leading-none tracking-[-0.01em] text-[#f3f5fa]"
              style={{ fontSize: "clamp(22px, 3vw, 44px)" }}
            >
              {metric.value}
            </div>
            <div className="text-[10px] font-medium uppercase tracking-[0.1em] text-[#f3f5fa]/60 sm:text-[11px]">
              {metric.label}
            </div>
          </div>
        ))}
      </div>

      {/* 3-Column Craftsmanship / Macro Cards */}
      <div
        id="craft"
        className="mt-10 grid grid-cols-1 gap-4 sm:mt-12 sm:grid-cols-2 sm:gap-5 md:mt-16 lg:grid-cols-3 md:gap-6"
      >
        {activeColorway.features.map((feat) => (
          <article
            key={`${activeColorway.id}-${feat.index}`}
            className="group overflow-hidden rounded-[16px] border border-[#f3f5fa]/18 bg-[#f3f5fa]/[0.055] shadow-[inset_0_1px_0_rgba(243,245,250,0.08)] transition-colors hover:border-[#f3f5fa]/36 hover:bg-[#f3f5fa]/[0.08]"
          >
            <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#f3f5fa]/[0.03]">
              <img
                src={feat.image}
                alt={`${activeColorway.name} — ${feat.title}`}
                loading="lazy"
                decoding="async"
                className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
              />
              <div className="absolute left-4 top-4 flex size-9 items-center justify-center rounded-full border border-[#f3f5fa]/25 bg-[#05070c]/55 backdrop-blur-md">
                <FeatureIcon kind={feat.icon} />
              </div>
            </div>

            <div className="p-5 sm:p-6">
              <div className="text-[11px] font-medium tracking-[0.12em] text-[#f3f5fa]/50">
                {feat.index}
              </div>
              <h4 className="font-display mt-2 text-[15px] font-normal uppercase leading-[1.3] tracking-[0.02em] text-[#f3f5fa]">
                {feat.title}
              </h4>
              <p className="mt-2.5 text-[14px] leading-[1.55] text-[#f3f5fa]/64">
                {feat.body}
              </p>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
