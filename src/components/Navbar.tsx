"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

interface NavbarProps {
  ready: boolean;
  cartCount: number;
  onOpenCart: () => void;
}

export function Navbar({
  ready,
  cartCount,
  onOpenCart,
}: NavbarProps) {
  const [solid, setSolid] = useState(false);

  useEffect(() => {
    let threshold = window.innerHeight * 0.45;
    const onResize = () => {
      threshold = window.innerHeight * 0.45;
    };
    const onScroll = () => {
      const next = window.scrollY > threshold;
      setSolid((prev) => (prev === next ? prev : next));
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  return (
    <header
      className={cn(
        "fixed left-0 right-0 top-0 z-30 h-[64px] md:h-[76px] transition-colors duration-500",
        solid
          ? "bg-[#05070c]/82 backdrop-blur-xl"
          : "bg-transparent"
      )}
    >
      <div className="flex h-full w-full items-center justify-between px-[var(--pad)]">
        {/* Brand */}
        <div className="overflow-hidden">
          <a
            href="#top"
            className={cn(
              "font-display inline-block text-[17px] md:text-[19px] font-extrabold uppercase leading-none tracking-[0.02em] text-[#f3f5fa] transition-transform duration-700",
              ready ? "translate-y-0" : "translate-y-[160%]"
            )}
          >
            MANVOR
          </a>
        </div>

        {/* Right Action: Cart */}
        <div className="flex items-center justify-end">
          <button
            type="button"
            onClick={onOpenCart}
            className={cn(
              "overflow-hidden text-[13px] font-medium tracking-[0.01em] text-[#f3f5fa] transition-transform duration-700 cursor-pointer",
              ready ? "translate-y-0" : "translate-y-[160%]"
            )}
          >
            <span className="roll">
              <span data-t={`Cart (${cartCount})`}>Cart ({cartCount})</span>
            </span>
          </button>
        </div>
      </div>

      {/* Bottom inset hairline */}
      <div className="px-[var(--pad)]">
        <div
          className={cn(
            "h-px w-full origin-center bg-[#f3f5fa]/22 transition-transform duration-1000 ease-out",
            ready ? "scale-x-100" : "scale-x-0"
          )}
        />
      </div>
    </header>
  );
}
