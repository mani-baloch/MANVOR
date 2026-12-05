"use client";

import { useEffect, useState } from "react";
import { Menu } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";

interface NavbarProps {
  ready: boolean;
  cartCount: number;
  onOpenCart: () => void;
}

const NAV_LINKS = [
  { label: "Shop", href: "#shop" },
  { label: "Lookbook", href: "#lookbook" },
  { label: "Craft", href: "#craft" },
  { label: "Care", href: "#care" },
];

export function Navbar({
  ready,
  cartCount,
  onOpenCart,
}: NavbarProps) {
  const [solid, setSolid] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setSolid(window.scrollY > window.innerHeight * 0.45);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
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
      <div className="grid h-full w-full grid-cols-[1fr_auto] items-center px-[var(--pad)] md:grid-cols-[1fr_auto_1fr]">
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

        {/* Center Nav */}
        <nav
          aria-label="Primary"
          className="hidden items-center gap-[34px] md:flex"
        >
          {NAV_LINKS.map((item, idx) => (
            <a
              key={item.label}
              href={item.href}
              className={cn(
                "overflow-hidden text-[13px] font-medium tracking-[0.01em] text-[#f3f5fa] transition-transform duration-700",
                ready ? "translate-y-0" : "translate-y-[160%]"
              )}
              style={{ transitionDelay: `${idx * 45}ms` }}
            >
              <span className="roll">
                <span data-t={item.label}>{item.label}</span>
              </span>
            </a>
          ))}
        </nav>

        {/* Right Actions */}
        <div className="flex items-center justify-end gap-5 md:gap-6">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#f3f5fa] md:hidden cursor-pointer"
            aria-label="Open menu"
          >
            <Menu className="size-4" />
            <span>Menu</span>
          </button>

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

      {/* Mobile Menu Sheet */}
      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent>
          <SheetHeader>
            <SheetTitle>MANVOR</SheetTitle>
            <SheetDescription>FW26 Faux Leather Drop</SheetDescription>
          </SheetHeader>
          <div className="flex flex-col gap-6 p-6">
            {NAV_LINKS.map((item) => (
              <a
                key={item.label}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="font-display text-2xl font-medium uppercase tracking-[0.02em] text-[#f3f5fa] transition-opacity hover:opacity-70"
              >
                {item.label}
              </a>
            ))}
          </div>
        </SheetContent>
      </Sheet>
    </header>
  );
}
