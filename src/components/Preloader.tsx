"use client";

import { useEffect, useRef, useState } from "react";

interface PreloaderProps {
  onComplete: () => void;
}

const BRAND_LETTERS = ["M", "A", "N", "V", "O", "R"];

function easeInOutQuad(t: number): number {
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}

export function Preloader({ onComplete }: PreloaderProps) {
  const [dismissed, setDismissed] = useState(false);
  const [slidingUp, setSlidingUp] = useState(false);
  const pctRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let completed = false;
    let exited = false;
    let rafId = 0;
    let exitTimer = 0;

    const finishExit = () => {
      if (exited) return;
      exited = true;
      setDismissed(true);
      onComplete();
    };

    const startExit = () => {
      if (completed) return;
      completed = true;
      if (pctRef.current) pctRef.current.textContent = "100";
      if (barRef.current) barRef.current.style.transform = "scaleX(1)";
      onComplete();
      setSlidingUp(true);
      exitTimer = window.setTimeout(finishExit, 340);
    };

    const safetyTimer = window.setTimeout(finishExit, 2150);
    const durationMs = 1500;
    const startTime = performance.now();

    const tick = (now: number) => {
      const progress = Math.min(1, (now - startTime) / durationMs);
      const eased = easeInOutQuad(progress);
      const value = Math.round(eased * 100);

      if (pctRef.current) {
        pctRef.current.textContent = String(value);
      }
      if (barRef.current) {
        barRef.current.style.transform = `scaleX(${eased})`;
      }

      if (progress < 1) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        startExit();
      }
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(exitTimer);
      window.clearTimeout(safetyTimer);
    };
  }, [onComplete]);

  if (dismissed) return null;

  return (
    <div
      aria-hidden="true"
      className={`fixed inset-0 z-50 flex flex-col justify-between bg-[#05070c] px-[var(--pad)] pb-7 pt-7 text-[#f3f5fa] transition-transform duration-300 ease-[cubic-bezier(0.76,0,0.24,1)] will-change-transform sm:pb-8 sm:pt-8 ${
        slidingUp ? "-translate-y-full pointer-events-none" : "translate-y-0"
      }`}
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
            BLACK · BROWN · BURGUNDY
          </div>
          <div
            ref={pctRef}
            className="font-display text-[32px] font-extrabold leading-none tabular-nums sm:text-[44px]"
          >
            0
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
