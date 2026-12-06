"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowRight, ChevronLeft, ChevronRight, Sparkles } from "lucide-react";
import { Colorway, COLORWAYS, formatPKR } from "@/data/jacket";
import { cn } from "@/lib/utils";

interface HeroGlassSceneProps {
  ready: boolean;
  activeColorway: Colorway;
  activeIndex: number;
  onSelectIndex: (index: number) => void;
}

export function HeroGlassScene({
  ready,
  activeColorway,
  activeIndex,
  onSelectIndex,
}: HeroGlassSceneProps) {
  const heroRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const cursorRef = useRef<HTMLDivElement>(null);

  const [hasInteracted, setHasInteracted] = useState(false);
  const [isCleared, setIsCleared] = useState(false);
  const [showCursor, setShowCursor] = useState(false);
  const [cursorLinkHover, setCursorLinkHover] = useState(false);
  const [frostEnabled, setFrostEnabled] = useState(false);

  // Enable frost wipe system ONLY on laptop/desktop (>= 1024px with fine pointer)
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px) and (pointer: fine)");
    const sync = () => setFrostEnabled(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  // Paint the frosted glass layer ONCE per colorway/resize (zero distortion on portrait & landscape!)
  const paintFrostLayer = useCallback((imageSrc: string) => {
    const canvas = canvasRef.current;
    const hero = heroRef.current;
    if (!canvas || !hero) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const rectW = Math.max(1, hero.clientWidth);
    const rectH = Math.max(1, hero.clientHeight);
    const scale = 540 / Math.max(rectW, rectH);
    const w = Math.max(120, Math.round(rectW * scale));
    const h = Math.max(120, Math.round(rectH * scale));

    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }

    const drawFrostTint = () => {
      ctx.globalCompositeOperation = "source-over";
      ctx.fillStyle = "rgba(14, 18, 28, 0.56)";
      ctx.fillRect(0, 0, w, h);

      // Subtle icy condensation vignette
      const maxR = Math.max(w, h);
      const grad = ctx.createRadialGradient(
        w * 0.5,
        h * 0.45,
        maxR * 0.08,
        w * 0.5,
        h * 0.5,
        maxR * 0.72
      );
      grad.addColorStop(0, "rgba(243, 245, 250, 0.08)");
      grad.addColorStop(1, "rgba(5, 7, 12, 0.45)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    };

    const img = new Image();
    img.onload = () => {
      ctx.clearRect(0, 0, w, h);

      // Cover crop math matching exact hero container aspect ratio
      const ir = img.naturalWidth / Math.max(1, img.naturalHeight);
      const cr = w / h;
      let dw = w;
      let dh = h;
      let dx = 0;
      let dy = 0;
      if (cr > ir) {
        dh = w / ir;
        dy = (h - dh) * 0.12;
      } else {
        dw = h * ir;
        dx = (w - dw) * 0.5;
      }

      // Cross-browser proportional blur (works identically on iOS Safari & Android Chrome)
      const blurDivisor = 9;
      const tiny = document.createElement("canvas");
      tiny.width = Math.max(16, Math.round(w / blurDivisor));
      tiny.height = Math.max(16, Math.round(h / blurDivisor));
      const tctx = tiny.getContext("2d");
      if (tctx) {
        tctx.imageSmoothingEnabled = true;
        tctx.drawImage(
          img,
          dx / blurDivisor,
          dy / blurDivisor,
          dw / blurDivisor,
          dh / blurDivisor
        );
        ctx.save();
        ctx.imageSmoothingEnabled = true;
        ctx.globalAlpha = 0.85;
        ctx.drawImage(tiny, 0, 0, w, h);
        ctx.restore();
      } else {
        ctx.drawImage(img, dx, dy, dw, dh);
      }

      drawFrostTint();
    };
    img.src = imageSrc;
  }, []);

  useEffect(() => {
    if (!frostEnabled) return;
    let paintRaf = 0;
    if (!isCleared) {
      paintRaf = window.requestAnimationFrame(() => {
        paintFrostLayer(activeColorway.heroImage);
      });
    }
    let timer = 0;
    const onResize = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        if (!isCleared && frostEnabled) {
          paintFrostLayer(activeColorway.heroImage);
        }
      }, 160);
    };
    window.addEventListener("resize", onResize);
    return () => {
      if (paintRaf) window.cancelAnimationFrame(paintRaf);
      window.clearTimeout(timer);
      window.removeEventListener("resize", onResize);
    };
  }, [activeColorway.heroImage, frostEnabled, isCleared, paintFrostLayer]);

  // Hide custom WIPE cursor when scrolled down into the product configurator
  useEffect(() => {
    if (!frostEnabled) return;
    let threshold = window.innerHeight * 0.35;
    const onResize = () => {
      threshold = window.innerHeight * 0.35;
    };
    const onScroll = () => {
      if (window.scrollY > threshold) {
        setShowCursor((prev) => (prev ? false : prev));
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
    };
  }, [frostEnabled]);

  const wipeAtPoint = useCallback((clientX: number, clientY: number, radius = 28) => {
    const canvas = canvasRef.current;
    if (!canvas || isCleared || !frostEnabled) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const nx = (clientX / window.innerWidth) * canvas.width;
    const ny = (clientY / window.innerHeight) * canvas.height;

    const grad = ctx.createRadialGradient(nx, ny, 0, nx, ny, radius);
    grad.addColorStop(0, "rgba(0, 0, 0, 0.92)");
    grad.addColorStop(0.55, "rgba(0, 0, 0, 0.45)");
    grad.addColorStop(1, "rgba(0, 0, 0, 0)");

    ctx.save();
    ctx.globalCompositeOperation = "destination-out";
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(nx, ny, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    setHasInteracted(true);
  }, [frostEnabled, isCleared]);

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    if (!frostEnabled) return;
    const x = e.clientX;
    const y = e.clientY;

    if (cursorRef.current) {
      cursorRef.current.style.left = `${x}px`;
      cursorRef.current.style.top = `${y}px`;
    }

    const target = e.target as HTMLElement | null;
    const isInteractive = Boolean(target?.closest("a, button, [role='tab']"));
    setCursorLinkHover(isInteractive);
    const inHero = window.scrollY <= window.innerHeight * 0.35;
    setShowCursor(e.pointerType === "mouse" && inHero);

    if (!isInteractive) {
      wipeAtPoint(x, y, 26);
    }
  };

  const handleExhaleClick = (e: React.MouseEvent<HTMLElement>) => {
    if (!frostEnabled) return;
    const target = e.target as HTMLElement | null;
    if (target?.closest("a, button, [role='tab']")) return;

    if (cursorRef.current) {
      cursorRef.current.classList.remove("is-puff");
      void cursorRef.current.offsetWidth;
      cursorRef.current.classList.add("is-puff");
    }

    wipeAtPoint(e.clientX, e.clientY, 64);
  };

  const toggleFrost = () => {
    const nextCleared = !isCleared;
    setIsCleared(nextCleared);
    setHasInteracted(true);
    if (!nextCleared) {
      paintFrostLayer(activeColorway.heroImage);
    }
  };

  const cycleLook = (dir: -1 | 1) => {
    const next = (activeIndex + dir + COLORWAYS.length) % COLORWAYS.length;
    onSelectIndex(next);
  };

  const titleChars = ["M", "A", "N", "V", "O", "R"];

  return (
    <section
      id="top"
      ref={heroRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={() => setShowCursor(false)}
      onClick={handleExhaleClick}
      className={cn(
        "sticky top-0 z-0 h-[100svh] min-h-[580px] w-full touch-pan-y overflow-hidden will-change-transform",
        frostEnabled && "lg:cursor-none"
      )}
    >
      {/* Background Stage */}
      <div className="pointer-events-none absolute inset-0 z-0">
        <img
          src={activeColorway.heroImage}
          alt={`MANVOR ${activeColorway.name} — ${activeColorway.colorName}`}
          loading="eager"
          fetchPriority="high"
          decoding="sync"
          className="h-full w-full object-cover object-top transition-opacity duration-500"
        />
        {frostEnabled && (
          <canvas
            ref={canvasRef}
            className={cn(
              "hidden lg:block absolute inset-0 h-full w-full transition-opacity duration-500",
              isCleared ? "opacity-0" : "opacity-100"
            )}
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-b from-[#05070c]/55 via-transparent to-[#05070c]/92" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[46%] bg-gradient-to-t from-[#05070c]/90 via-[#05070c]/45 to-transparent md:hidden" />
      </div>

      {/* Custom Circular Cursor (laptop/desktop only) */}
      <div
        ref={cursorRef}
        aria-hidden="true"
        className={cn(
          "wipe-cursor hidden",
          frostEnabled && "lg:flex",
          showCursor ? "opacity-100" : "opacity-0",
          cursorLinkHover && "is-link"
        )}
      >
        <span className="wipe-cursor-label text-[10px] font-bold uppercase tracking-[0.16em] text-[#f3f5fa] transition-all duration-300">
          WIPE
        </span>
      </div>

      {/* Foreground Hero UI */}
      <div className="relative z-10 flex h-full flex-col justify-between px-[var(--pad)] pb-4 pt-[76px] sm:pb-5 sm:pt-[92px] md:pb-4 md:pt-[100px]">
        {/* Top Metadata Row */}
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1 text-[10px] font-medium uppercase tracking-[0.08em] text-[#f3f5fa]/70 sm:text-[11px] sm:tracking-[0.1em] md:text-[12px]">
            <div className="overflow-hidden">
              <p
                className={cn(
                  "transition-transform duration-500",
                  ready ? "translate-y-0" : "translate-y-[150%]"
                )}
              >
                FW26 COLLECTION
              </p>
            </div>
            <div className="overflow-hidden">
              <p
                className={cn(
                  "whitespace-nowrap text-[#f3f5fa] transition-transform duration-500 delay-75",
                  ready ? "translate-y-0" : "translate-y-[150%]"
                )}
              >
                FAUX LEATHER DROP — 01
              </p>
            </div>
          </div>

          {frostEnabled && (
            <div className="hidden shrink-0 flex-col items-end gap-2 text-right lg:flex">
              <div
                className={cn(
                  "space-y-1 text-[12px] font-medium uppercase tracking-[0.1em] text-[#f3f5fa]/70 transition-all duration-500",
                  hasInteracted
                    ? "max-h-0 overflow-hidden opacity-0 blur-sm"
                    : "max-h-16 opacity-100"
                )}
              >
                <p>WIPE THE GLASS</p>
                <p className="text-[#f3f5fa]">CLICK TO EXHALE</p>
              </div>

              <button
                type="button"
                onClick={toggleFrost}
                className={cn(
                  "inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full border border-[#f3f5fa]/22 bg-[#f3f5fa]/10 px-4 py-2 text-[11px] font-bold uppercase tracking-[0.1em] text-[#f3f5fa] backdrop-blur-sm transition-all hover:border-[#f3f5fa]/45 hover:bg-[#f3f5fa]/18 cursor-pointer",
                  ready ? "translate-y-0 opacity-100" : "translate-y-2 opacity-0"
                )}
              >
                <Sparkles className="size-3.5 text-[#f3f5fa]/80" />
                <span>{isCleared ? "FOG THE GLASS" : "CLEAR THE GLASS"}</span>
              </button>
            </div>
          )}
        </div>

        {/* Action Row (bottom-anchored well below face/center above MANVOR on all screens) */}
        <div className="mt-auto mb-3 grid grid-cols-1 items-end gap-3.5 sm:mb-4 sm:gap-5 md:mb-3 md:grid-cols-3 md:items-end md:gap-6">
          {/* Mobile 1-line tagline */}
          <p className="max-w-[280px] text-[13.5px] leading-[1.4] text-[#f3f5fa]/82 md:hidden">
            {activeColorway.tagline}
          </p>

          {/* Left Editorial Lede */}
          <div className="hidden max-w-[310px] space-y-0.5 text-[15px] leading-[1.45] text-[#f3f5fa]/85 md:block">
            {activeColorway.heroLede.map((line, i) => (
              <div key={`${activeColorway.id}-${i}`} className="overflow-hidden">
                <p
                  className={cn(
                    "transition-all duration-500",
                    ready ? "translate-y-0 opacity-100" : "translate-y-[140%] opacity-0"
                  )}
                  style={{ transitionDelay: `${80 + i * 50}ms` }}
                >
                  {line}
                </p>
              </div>
            ))}
          </div>

          {/* Center Pill CTA */}
          <div className="flex justify-start md:justify-center">
            <a
              href="#shop"
              className={cn(
                "group inline-flex h-[46px] items-center gap-2.5 rounded-full bg-[#f3f5fa] px-5 text-[13.5px] font-bold text-[#070a12] transition-all duration-500 hover:bg-white sm:h-[52px] sm:gap-3 sm:px-[26px] sm:text-[14px]",
                ready
                  ? "[clip-path:inset(0%_0%_round_999px)] opacity-100"
                  : "[clip-path:inset(0%_50%_round_999px)] opacity-0"
              )}
            >
              <span className="roll">
                <span data-t="Shop the drop">Shop the drop</span>
              </span>
              <ArrowRight className="size-4 transition-transform duration-300 group-hover:translate-x-1" />
            </a>
          </div>

          {/* Right Look Switcher */}
          <div className="flex items-center justify-between gap-4 md:justify-end">
            <div className="text-left md:text-right">
              <div className="text-[11px] font-medium uppercase tracking-[0.12em] text-[#f3f5fa]/65">
                LOOK {activeColorway.lookNumber} / 0{COLORWAYS.length}
              </div>
              <div className="mt-0.5 text-[14px] font-bold text-[#f3f5fa]">
                {activeColorway.name}
              </div>
              <div className="text-[13px] text-[#f3f5fa]/70">
                {activeColorway.colorName} — {formatPKR(activeColorway.price)}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => cycleLook(-1)}
                aria-label="Previous jacket colorway"
                className={cn(
                  "flex size-[38px] items-center justify-center rounded-full border border-[#f3f5fa]/28 bg-[#f3f5fa]/10 text-[#f3f5fa] transition-all hover:border-[#f3f5fa]/70 hover:bg-[#f3f5fa]/20 cursor-pointer",
                  ready ? "scale-100 opacity-100" : "scale-0 opacity-0"
                )}
              >
                <ChevronLeft className="size-4" />
              </button>
              <button
                type="button"
                onClick={() => cycleLook(1)}
                aria-label="Next jacket colorway"
                className={cn(
                  "flex size-[38px] items-center justify-center rounded-full border border-[#f3f5fa]/28 bg-[#f3f5fa]/10 text-[#f3f5fa] transition-all hover:border-[#f3f5fa]/70 hover:bg-[#f3f5fa]/20 cursor-pointer",
                  ready ? "scale-100 opacity-100" : "scale-0 opacity-0"
                )}
              >
                <ChevronRight className="size-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Bottom Monumental Title + Blurred Floor Reflection */}
        <div className="relative select-none pt-1 sm:pt-2">
          <h1
            aria-label="MANVOR"
            className="font-display flex w-full justify-between pr-[0.03em] font-extrabold uppercase leading-[0.88] tracking-[-0.03em] text-[#f3f5fa]"
            style={{ fontSize: "clamp(30px, 9.2vw, 155px)" }}
          >
            {titleChars.map((ch, idx) => (
              <span
                key={idx}
                className={cn(
                  "inline-block transition-all duration-700 ease-out",
                  ready
                    ? "translate-y-0 opacity-100"
                    : "translate-y-[36%] opacity-0"
                )}
                style={{ transitionDelay: `${100 + idx * 35}ms` }}
              >
                {ch}
              </span>
            ))}
          </h1>

          {/* Inverted Icy Floor Reflection */}
          <div
            aria-hidden="true"
            className="pointer-events-none mt-1 h-[24px] overflow-hidden sm:h-[32px] md:h-[46px]"
          >
            <div
              className="font-display flex w-full justify-between pr-[0.03em] font-extrabold uppercase leading-[0.88] tracking-[-0.03em] text-[#f3f5fa] opacity-25"
              style={{
                fontSize: "clamp(30px, 9.2vw, 155px)",
                transform: "scaleY(-1) translateZ(0)",
                willChange: "transform",
                filter: "blur(6px)",
                maskImage:
                  "linear-gradient(to bottom, rgba(0,0,0,0) 60%, rgba(0,0,0,0.9) 100%)",
                WebkitMaskImage:
                  "linear-gradient(to bottom, rgba(0,0,0,0) 60%, rgba(0,0,0,0.9) 100%)",
              }}
            >
              {titleChars.map((ch, idx) => (
                <span key={idx}>{ch}</span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
