"use client";

import { useCallback, useEffect, useState } from "react";
import { COLORWAYS, Colorway } from "@/data/jacket";
import { Preloader } from "@/components/Preloader";
import { Navbar } from "@/components/Navbar";
import { HeroGlassScene } from "@/components/HeroGlassScene";
import { ProductConfigurator } from "@/components/ProductConfigurator";
import { EditorialDetails } from "@/components/EditorialDetails";
import { Footer } from "@/components/Footer";
import { SmoothScroll } from "@/components/SmoothScroll";
import {
  CartItem,
  CartSheet,
  OrderConfirmation,
  SizeGuideDialog,
} from "@/components/CartAndModals";

export default function HomePage() {
  const [ready, setReady] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);
  const [externalConfirmation, setExternalConfirmation] =
    useState<OrderConfirmation | null>(null);

  useEffect(() => {
    const sp = new URLSearchParams(window.location.search);
    const payment = sp.get("payment");
    const orderId = sp.get("orderId");
    const total = Number(sp.get("total") || "0");
    if (payment === "success" && orderId) {
      const timer = window.setTimeout(() => {
        setExternalConfirmation({
          orderId,
          subtotalPkr: total,
          codFeePkr: 0,
          totalPkr: total,
          customerName: "",
          city: "",
          paymentMethod: "SAFEPAY",
          whatsappSent: true,
        });
        setCartOpen(true);
        window.history.replaceState({}, "", "/");
      }, 150);
      return () => window.clearTimeout(timer);
    }
  }, []);

  const activeColorway = COLORWAYS[activeIndex] || COLORWAYS[0];

  const handlePreloaderComplete = useCallback(() => {
    setReady(true);
  }, []);

  const handleAddToBag = (colorway: Colorway, size: string) => {
    setCart((prev) => {
      const existing = prev.find(
        (item) => item.colorway.id === colorway.id && item.size === size
      );
      if (existing) {
        return prev.map((item) =>
          item.colorway.id === colorway.id && item.size === size
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }
      return [...prev, { colorway, size, quantity: 1 }];
    });
  };

  const handleUpdateQty = (id: string, size: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.colorway.id === id && item.size === size
            ? { ...item, quantity: item.quantity + delta }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const handleRemoveItem = (id: string, size: string) => {
    setCart((prev) =>
      prev.filter((item) => !(item.colorway.id === id && item.size === size))
    );
  };

  const totalCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <main className="relative min-h-screen bg-[#05070c] text-[#f3f5fa]">
      <SmoothScroll />
      <Preloader onComplete={handlePreloaderComplete} />

      <Navbar
        ready={ready}
        cartCount={totalCount}
        onOpenCart={() => setCartOpen(true)}
      />

      <HeroGlassScene
        ready={ready}
        activeColorway={activeColorway}
        activeIndex={activeIndex}
        onSelectIndex={setActiveIndex}
      />

      <section
        id="shop"
        className="product-lift relative z-20 border-t border-[#f3f5fa]/12 bg-[#05070c] bg-[radial-gradient(ellipse_at_top,rgba(243,245,250,0.05),transparent_55%)]"
      >
        <ProductConfigurator
          activeColorway={activeColorway}
          cartCount={totalCount}
          onSelectIndex={setActiveIndex}
          onAddToBag={handleAddToBag}
          onOpenCart={() => setCartOpen(true)}
          onOpenSizeGuide={() => setSizeGuideOpen(true)}
        />

        <EditorialDetails activeColorway={activeColorway} />

        <Footer />
      </section>

      <CartSheet
        open={cartOpen}
        onOpenChange={setCartOpen}
        items={cart}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={handleRemoveItem}
        onClearCart={() => setCart([])}
        externalConfirmation={externalConfirmation}
        onClearExternalConfirmation={() => setExternalConfirmation(null)}
      />

      <SizeGuideDialog
        open={sizeGuideOpen}
        onOpenChange={setSizeGuideOpen}
      />
    </main>
  );
}
