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
      <div className="mt-7 flex flex-col items-center gap-4 border-t border-[#f3f5fa]/16 pt-6 text-center text-[12px] text-[#f3f5fa]/64 sm:mt-8 md:flex-row md:flex-wrap md:items-center md:justify-between md:text-left">
        <div>© 2026 MANVOR — Faux Leather Atelier</div>

        <div className="flex flex-wrap items-center justify-center gap-3">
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

        <div className="flex items-center gap-2.5">
          <a
            href="https://www.instagram.com/manvor.official?dmpr=MWZiNW1veHMzODJxcQ=="
            target="_blank"
            rel="noopener noreferrer"
            aria-label="MANVOR on Instagram"
            className="inline-flex items-center gap-1.5 rounded-full border border-[#f3f5fa]/18 bg-[#f3f5fa]/[0.05] px-3 py-1.5 text-[11.5px] font-medium text-[#f3f5fa]/85 transition-all hover:border-[#f3f5fa]/45 hover:bg-[#f3f5fa]/[0.1] hover:text-[#f3f5fa]"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="size-3.5"
            >
              <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
              <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
              <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
            </svg>
            <span>Instagram</span>
          </a>

          <a
            href="https://www.facebook.com/share/18UVLGnSk9/"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="MANVOR on Facebook"
            className="inline-flex items-center gap-1.5 rounded-full border border-[#f3f5fa]/18 bg-[#f3f5fa]/[0.05] px-3 py-1.5 text-[11.5px] font-medium text-[#f3f5fa]/85 transition-all hover:border-[#f3f5fa]/45 hover:bg-[#f3f5fa]/[0.1] hover:text-[#f3f5fa]"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="size-3.5"
            >
              <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
            </svg>
            <span>Facebook</span>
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
