"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";

interface PreloaderProps {
  onComplete: () => void;
}

const BRAND_LETTERS = ["M", "A", "N", "V", "O", "R"];

export function Preloader({ onComplete }: PreloaderProps) {
  const [pct, setPct] = useState(0);
  const [dismissed, setDismissed] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let completed = false;
    const finish = () => {
      if (completed) return;
      completed = true;
      setDismissed(true);
      onComplete();
    };

    const safetyTimer = window.setTimeout(finish, 2750);

    const ctx = gsap.context(() => {
      const counter = { val: 0 };

      const tl = gsap.timeline({
        onComplete: () => {
          onComplete();
          gsap.to(rootRef.current, {
            yPercent: -100,
            duration: 0.45,
            ease: "power3.inOut",
            onComplete: finish,
          });
        },
      });

      tl.to(counter, {
        val: 100,
        duration: 2.0,
        ease: "power2.inOut",
        onUpdate: () => {
          const v = Math.round(counter.val);
          setPct(v);
          if (barRef.current) {
            barRef.current.style.transform = `scaleX(${v / 100})`;
          }
        },
      });
    }, rootRef);

    return () => {
      window.clearTimeout(safetyTimer);
      ctx.revert();
    };
  }, [onComplete]);

  if (dismissed) return null;

  return (
    <div
      ref={rootRef}
      aria-hidden="true"
      className="fixed inset-0 z-50 flex flex-col justify-between bg-[#05070c] px-[var(--pad)] pb-7 pt-7 text-[#f3f5fa] sm:pb-8 sm:pt-8"
    >
      <div className="flex items-center justify-between gap-3 text-[10px] font-medium uppercase tracking-[0.12em] text-[#f3f5fa]/65 sm:text-[11px]">
        <span>MANVOR ATELIER</span>
        <span className="text-right">FW26 — FAUX LEATHER DROP</span>
      </div>

      <div className="flex items-center justify-center overflow-hidden">
        <div
          className="font-display flex select-none font-extrabold uppercase leading-none tracking-[0.02em]"
          style={{ fontSize: "clamp(34px, 9.5vw, 150px)" }}
        >
          {BRAND_LETTERS.map((ch, idx) => (
            <span key={idx} className="inline-block">
              {ch}
            </span>
          ))}
        </div>
      </div>

      <div className="relative">
        <div className="mb-4 flex items-end justify-between gap-3 sm:mb-5">
          <div className="text-[10px] font-medium uppercase tracking-[0.12em] text-[#f3f5fa]/65 sm:text-[11px]">
            NOIR · DUSK · BLOODLINE
          </div>
          <div className="font-display text-[32px] font-extrabold leading-none tabular-nums sm:text-[44px]">
            {pct}
          </div>
        </div>
        <div className="h-px w-full bg-[#f3f5fa]/22">
          <div
            ref={barRef}
            className="h-full w-full origin-left bg-[#f3f5fa]"
            style={{ transform: "scaleX(0)" }}
          />
        </div>
      </div>
    </div>
  );
}
