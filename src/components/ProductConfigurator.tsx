"use client";

import { useState } from "react";
import { ArrowRight, Check, Sparkles } from "lucide-react";
import { Colorway, COLORWAYS, formatPKR, SIZES } from "@/data/jacket";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Separator } from "@/components/ui/separator";

interface ProductConfiguratorProps {
  activeColorway: Colorway;
  cartCount: number;
  onSelectIndex: (index: number) => void;
  onAddToBag: (colorway: Colorway, size: string) => void;
  onOpenCart: () => void;
  onOpenSizeGuide: () => void;
}

export function ProductConfigurator({
  activeColorway,
  cartCount,
  onSelectIndex,
  onAddToBag,
  onOpenCart,
  onOpenSizeGuide,
}: ProductConfiguratorProps) {
  const [viewIndex, setViewIndex] = useState(0);
  const [selectedSize, setSelectedSize] = useState<string>("M");
  const [addedFlash, setAddedFlash] = useState(false);

  const effectiveSize = activeColorway.soldOutSizes.includes(selectedSize)
    ? (SIZES.find((s) => !activeColorway.soldOutSizes.includes(s)) ?? "M")
    : selectedSize;

  const handleAdd = () => {
    onAddToBag(activeColorway, effectiveSize);
    setAddedFlash(true);
    setTimeout(() => setAddedFlash(false), 1800);
  };

  const currentView = activeColorway.views[viewIndex] || activeColorway.views[0];

  return (
    <div className="grid min-h-[600px] grid-cols-1 items-start gap-6 px-[var(--pad)] pb-12 pt-[72px] sm:gap-8 sm:pb-16 sm:pt-[88px] lg:min-h-[100vh] lg:grid-cols-[minmax(0,1fr)_440px] lg:gap-10 lg:pt-[104px]">
      {/* Left: Vertical Thumbnail Rail + 4:5 Studio Stage */}
      <div className="flex flex-col-reverse gap-3.5 sm:gap-4 lg:flex-row lg:items-start lg:gap-5">
        {/* Desktop vertical rail / Mobile horizontal rail */}
        <div
          role="tablist"
          aria-label="Product views"
          className="flex snap-x snap-mandatory gap-2.5 overflow-x-auto pb-1 lg:w-[76px] lg:shrink-0 lg:flex-col lg:overflow-visible lg:pb-0"
        >
          {activeColorway.views.map((view, idx) => {
            const isActive = idx === viewIndex;
            return (
              <button
                key={`${activeColorway.id}-${view.key}`}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setViewIndex(idx)}
                className={cn(
                  "relative aspect-[3/4] w-[62px] shrink-0 snap-start overflow-hidden rounded-[6px] border bg-[#f3f5fa]/[0.05] backdrop-blur-md transition-all duration-300 sm:w-[70px] lg:w-full cursor-pointer",
                  isActive
                    ? "border-[#f3f5fa] opacity-100 ring-1 ring-[#f3f5fa] ring-offset-2 ring-offset-[#05070c]/60"
                    : "border-[#f3f5fa]/18 opacity-60 hover:opacity-95"
                )}
              >
                <img
                  src={view.src}
                  alt={view.alt}
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover object-top"
                />
              </button>
            );
          })}
        </div>

        {/* Main 4:5 Stage (only mounts active image for fast memory/decode) */}
        <div className="relative mx-auto aspect-[4/5] w-full max-w-[660px] overflow-hidden rounded-[12px] border border-[#f3f5fa]/18 bg-[#f3f5fa]/[0.06] backdrop-blur-xl shadow-[0_18px_50px_rgba(0,0,0,0.35),inset_0_1px_0_rgba(243,245,250,0.1)]">
          <img
            key={currentView.src}
            src={currentView.src}
            alt={currentView.alt}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover object-top animate-in fade-in duration-300"
          />

          {/* Subtle glass badge bottom-right */}
          <div className="pointer-events-none absolute bottom-4 right-4 inline-flex items-center gap-1.5 rounded-full border border-[#f3f5fa]/22 bg-[#05070c]/55 px-3 py-1.5 text-[10px] font-medium uppercase tracking-[0.12em] text-[#f3f5fa]/85 backdrop-blur-md">
            <Sparkles className="size-3" />
            <span>{currentView.label}</span>
          </div>

          {/* Mobile dot indicator */}
          <div className="absolute bottom-4 left-4 flex items-center gap-1.5 lg:hidden">
            {activeColorway.views.map((v, idx) => (
              <span
                key={v.key}
                className={cn(
                  "h-1.5 rounded-full transition-all",
                  idx === viewIndex
                    ? "w-5 bg-[#f3f5fa]"
                    : "w-1.5 bg-[#f3f5fa]/35"
                )}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Right: Sticky Configurator Panel */}
      <aside className="rounded-[18px] border border-[#f3f5fa]/18 bg-[#f3f5fa]/[0.065] p-4 backdrop-blur-2xl shadow-[0_20px_60px_rgba(0,0,0,0.35),inset_0_1px_0_rgba(243,245,250,0.12)] sm:p-6 lg:sticky lg:top-[96px]">
        {/* Breadcrumbs */}
        <div className="flex items-center justify-between text-[10.5px] font-medium uppercase tracking-[0.1em] text-[#f3f5fa]/60 sm:text-[11px]">
          <span>FW26 / FAUX LEATHER</span>
          <span>THE MANVOR DROP</span>
        </div>

        {/* 3-Colorway Switcher (shadcn Tabs) */}
        <div className="mt-4">
          <Tabs
            value={activeColorway.id}
            onValueChange={(val) => {
              const found = COLORWAYS.findIndex((c) => c.id === val);
              if (found !== -1) onSelectIndex(found);
            }}
          >
            <TabsList className="grid-cols-3 gap-1.5 sm:gap-2">
              {COLORWAYS.map((cw, idx) => (
                <TabsTrigger
                  key={cw.id}
                  value={cw.id}
                  onClick={() => onSelectIndex(idx)}
                  className="h-[54px] items-center gap-1.5 p-1.5 sm:h-[62px] sm:gap-2 sm:p-[7px]"
                >
                  <img
                    src={cw.views[0].src}
                    alt={cw.name}
                    loading="lazy"
                    decoding="async"
                    className="h-full w-7 shrink-0 rounded-[5px] object-cover object-top sm:w-9 sm:rounded-[6px]"
                  />
                  <div className="min-w-0">
                    <div className="text-[9px] font-medium uppercase tracking-[0.08em] text-[#f3f5fa]/55 sm:text-[10px] sm:tracking-[0.1em]">
                      LOOK {cw.lookNumber}
                    </div>
                    <div className="truncate text-[10px] font-bold text-[#f3f5fa] sm:text-[11.5px]">
                      {cw.id.toUpperCase()}
                    </div>
                  </div>
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        </div>

        {/* Title & Price */}
        <div className="mt-5 flex flex-wrap items-baseline justify-between gap-2 sm:flex-nowrap sm:gap-4">
          <h2 className="font-display text-[17px] font-medium uppercase leading-[1.2] tracking-[0.01em] text-[#f3f5fa] sm:text-[21px]">
            {activeColorway.title}
          </h2>
          <span className="shrink-0 text-[16px] font-bold tabular-nums text-[#f3f5fa] sm:text-[18px]">
            {formatPKR(activeColorway.price)}
          </span>
        </div>

        <p className="mt-2.5 text-[14.5px] leading-[1.55] text-[#f3f5fa]/68">
          {activeColorway.description}
        </p>

        <Separator className="my-5" />

        {/* Colour Row */}
        <div className="flex items-center justify-between text-[13px]">
          <span className="font-medium text-[#f3f5fa]/64">Colour</span>
          <div className="flex items-center gap-2.5 font-medium text-[#f3f5fa]">
            <span
              className="size-3 rounded-full ring-1 ring-[#f3f5fa]/35 ring-offset-2 ring-offset-[#080b12]"
              style={{ backgroundColor: activeColorway.swatchHex }}
            />
            <span>{activeColorway.colorName}</span>
          </div>
        </div>

        {/* Size Selector */}
        <div className="mt-5">
          <div className="mb-2.5 flex items-center justify-between text-[13px]">
            <div className="flex items-center gap-2">
              <span className="font-medium text-[#f3f5fa]/64">Size</span>
              <span className="font-bold text-[#f3f5fa]">{effectiveSize}</span>
            </div>
            <button
              type="button"
              onClick={onOpenSizeGuide}
              className="text-[12px] font-medium text-[#f3f5fa]/64 underline underline-offset-4 transition-colors hover:text-[#f3f5fa] cursor-pointer"
            >
              Size guide
            </button>
          </div>

          <div className="grid grid-cols-4 gap-2">
            {SIZES.map((size) => {
              const soldOut = activeColorway.soldOutSizes.includes(size);
              const isSelected = effectiveSize === size;
              return (
                <button
                  key={size}
                  type="button"
                  disabled={soldOut}
                  onClick={() => setSelectedSize(size)}
                  className={cn(
                    "h-[42px] rounded-[10px] border text-[13px] font-bold transition-all backdrop-blur-sm",
                    soldOut
                      ? "cursor-not-allowed border-[#f3f5fa]/12 bg-[#f3f5fa]/[0.02] text-[#f3f5fa]/35 line-through"
                      : isSelected
                        ? "border-[#f3f5fa] bg-[#f3f5fa] text-[#0b0e14] cursor-pointer"
                        : "border-[#f3f5fa]/18 bg-[#f3f5fa]/[0.04] text-[#f3f5fa] hover:border-[#f3f5fa]/55 hover:bg-[#f3f5fa]/[0.09] cursor-pointer"
                  )}
                >
                  {size}
                </button>
              );
            })}
          </div>
        </div>

        {/* Primary Add to Bag CTA */}
        <Button
          type="button"
          size="lg"
          onClick={handleAdd}
          className="mt-6 h-[56px] w-full justify-between px-7"
        >
          {addedFlash ? (
            <>
              <span>Added to bag</span>
              <Check className="size-4" strokeWidth={2.5} />
            </>
          ) : (
            <>
              <span>Add to bag</span>
              <span className="tabular-nums">{formatPKR(activeColorway.price)}</span>
            </>
          )}
        </Button>

        {cartCount > 0 && (
          <Button
            type="button"
            variant="outline"
            size="lg"
            onClick={onOpenCart}
            className="mt-2.5 h-[48px] w-full justify-between px-6 text-xs uppercase tracking-[0.08em]"
          >
            <span>Open bag &amp; checkout ({cartCount})</span>
            <ArrowRight className="size-3.5" />
          </Button>
        )}

        {/* 3 Expandable Accordions (shadcn Accordion) */}
        <div id="care" className="mt-5 border-t border-[#f3f5fa]/16">
          <Accordion type="single" collapsible defaultValue="details">
            <AccordionItem value="details">
              <AccordionTrigger>Details &amp; materials</AccordionTrigger>
              <AccordionContent>
                <ul className="space-y-1.5 pl-4 text-[#f3f5fa]/68 list-disc">
                  {activeColorway.detailsList.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </AccordionContent>
            </AccordionItem>

            <AccordionItem value="fit">
              <AccordionTrigger>Size &amp; fit</AccordionTrigger>
              <AccordionContent>
                <ul className="space-y-1.5 pl-4 text-[#f3f5fa]/68 list-disc">
                  {activeColorway.fitList.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </AccordionContent>
            </AccordionItem>

            <AccordionItem value="care" className="border-b-0">
              <AccordionTrigger>Care</AccordionTrigger>
              <AccordionContent>
                <ul className="space-y-1.5 pl-4 text-[#f3f5fa]/68 list-disc">
                  {activeColorway.careList.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        </div>
      </aside>
    </div>
  );
}
