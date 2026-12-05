"use client";

import { ArrowUp } from "lucide-react";

export function Footer() {
  return (
    <footer className="overflow-hidden px-[var(--pad)] pb-8 pt-10 md:pt-16">
      {/* Full-Bleed Monumental Wordmark */}
      <div
        aria-hidden="true"
        className="font-display flex w-full select-none justify-between pr-[0.03em] font-extrabold uppercase leading-[0.88] tracking-[-0.03em] text-[#f3f5fa]"
        style={{ fontSize: "clamp(28px, 11.4vw, 210px)" }}
      >
        {["M", "A", "N", "V", "O", "R"].map((ch, idx) => (
          <span key={idx}>{ch}</span>
        ))}
      </div>

      {/* Bottom Utility Row */}
      <div className="mt-7 flex flex-col items-center gap-3.5 border-t border-[#f3f5fa]/16 pt-6 text-center text-[12px] text-[#f3f5fa]/64 sm:mt-8 sm:flex-row sm:items-center sm:justify-between sm:text-left">
        <div>© 2026 MANVOR — Faux Leather Atelier</div>

        <div className="flex items-center gap-3">
          <a href="#care" className="transition-colors hover:text-[#f3f5fa]">
            Shipping
          </a>
          <span>·</span>
          <a href="#care" className="transition-colors hover:text-[#f3f5fa]">
            Returns
          </a>
          <span>·</span>
          <a href="#shop" className="transition-colors hover:text-[#f3f5fa]">
            Contact
          </a>
        </div>

        <a
          href="#top"
          className="inline-flex items-center gap-1.5 font-bold text-[#f3f5fa] transition-opacity hover:opacity-75"
        >
          <span>Back to the glass</span>
          <ArrowUp className="size-3.5" />
        </a>
      </div>
    </footer>
  );
}
