"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Search, Heart, ShoppingBag, Menu, X, User, IdCard, Shirt, Hash } from "lucide-react";
import { Logo } from "./Logo";
import { NAV_CATEGORIES, MegaMenuPanel, NavCategoryItem } from "./MegaMenu";
import { useCart } from "@/hooks/useCart";
import { useWishlist } from "@/hooks/useWishlist";
import { useSearchDrawer } from "@/hooks/useSearchDrawer";
import { cn } from "@/lib/utils";

  function CapNavIcon({ className }: { className?: string }) {
    return (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.9}
          strokeLinecap="round"
          strokeLinejoin="round"
          className={className}
          aria-hidden="true"
        >
          <path d="M4 15a8 8 0 0 1 16 0v2H4v-2Z" />
          <path d="M12 7v8" />
          <path d="M4 17c4 2 11 2 18 0" />
        </svg>
  );
  }

  function HoodieNavIcon({ className }: { className?: string }) {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.9}
        strokeLinecap="round"
        strokeLinejoin="round"
        className={className}
        aria-hidden="true"
      >
        <path d="M8 5a4 4 0 0 1 8 0l4 3-2 4-2-1v9H8v-9l-2 1-2-4 4-3Z" />
        <path d="M10 9v3" />
        <path d="M14 9v3" />
      </svg>
    );
  }

  const PRIMARY_NAV_ITEMS = [
    { id: "magnetic-badge", label: "Magnetic Badge", href: "/category/magnetic-badges", categorySlug: "magnetic-badges", icon: "badge" as const },
    { id: "t-shirts", label: "T-Shirts", href: "/category/t-shirts", categorySlug: "t-shirts", icon: "shirt" as const },
    { id: "hoodies", label: "Hoodies", href: "/category/hoodies", categorySlug: "hoodies", icon: "hoodie" as const },
    { id: "caps", label: "Caps", href: "/category/caps", categorySlug: "caps", icon: "cap" as const },
    { id: "best-seller", label: "Best Seller", href: "/category/best-sellers", categorySlug: null, icon: "hash" as const },
  ];

function NavItemIcon({ icon }: { icon: "badge" | "shirt" | "hoodie" | "hash" | "cap" }) {
  if (icon === "badge") return <IdCard className="h-4 w-4 shrink-0" aria-hidden="true" />;
  if (icon === "shirt") return <Shirt className="h-4 w-4 shrink-0" aria-hidden="true" />;
  if (icon === "hoodie") return <HoodieNavIcon className="h-4 w-4 shrink-0" />;
  if (icon === "hash") return <Hash className="h-4 w-4 shrink-0" aria-hidden="true" />;
  return <CapNavIcon className="h-4 w-4 shrink-0" />;
}

export function Header({
  cmsNav: _cmsNav,
}: {
  cmsNav?: {
    links: Array<{ id: string; label: string; url: string; sortOrder?: number }>;
  };
} = {}) {
  const pathname = usePathname();
  const [activeCategory, setActiveCategory] = useState<NavCategoryItem | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isVisible, setIsVisible] = useState(true);
  const lastScrollY = useRef(0);
  const closeTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const { items: cartItems, openCart } = useCart();
  const { items: wishlistItems, openWishlist } = useWishlist();
  const { openSearch } = useSearchDrawer();

  const totalCartCount = cartItems.reduce((acc, curr) => acc + curr.qty, 0);
  const wishlistCount = wishlistItems.length;

  // Bump animation trigger when cart count changes
  const [cartBump, setCartBump] = useState(false);
  useEffect(() => {
    if (totalCartCount > 0) {
      setCartBump(true);
      const timer = setTimeout(() => setCartBump(false), 300);
      return () => clearTimeout(timer);
    }
  }, [totalCartCount]);

  // Hide on scroll down, show on scroll up
  useEffect(() => {
    const handleScroll = () => {
      const currentScrollY = window.scrollY;

      if (currentScrollY > 120 && currentScrollY > lastScrollY.current + 5) {
        setIsVisible(false); // scrolling down
        setActiveCategory(null);
      } else if (currentScrollY < lastScrollY.current - 5) {
        setIsVisible(true); // scrolling up
      }

      lastScrollY.current = currentScrollY;
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const handleMouseEnterCategory = (cat: NavCategoryItem | null) => {
    if (closeTimeoutRef.current) {
      clearTimeout(closeTimeoutRef.current);
      closeTimeoutRef.current = null;
    }
    if (cat) {
      setActiveCategory(cat);
    } else {
      setActiveCategory(null);
    }
  };

  const handleMouseLeaveNav = () => {
    if (closeTimeoutRef.current) {
      clearTimeout(closeTimeoutRef.current);
    }
    closeTimeoutRef.current = setTimeout(() => {
      setActiveCategory(null);
    }, 250);
  };

  // Close mega menu on route change
  useEffect(() => {
    if (closeTimeoutRef.current) {
      clearTimeout(closeTimeoutRef.current);
    }
    setActiveCategory(null);
  }, [pathname]);

  // Pure Admin Layout: Never render storefront header on admin routes
  if (pathname?.startsWith("/admin")) {
    return null;
  }

  return (
    <>
      <header
        className={cn(
          "sticky top-0 z-40 w-full bg-paper/95 backdrop-blur-md border-b border-ink/20 transition-transform duration-300 ease-editorial",
          isVisible ? "translate-y-0" : "-translate-y-full"
        )}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-18 flex items-center justify-between">
          {/* 1. Left: Mobile Hamburger & Brand Logo */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 text-ink hover:text-violet transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet"
              aria-label="Open mobile navigation"
            >
              <Menu className="h-6 w-6 stroke-[2]" />
            </button>
            <Logo />
          </div>

          {/* 2. Middle: Desktop Navigation Links with Mega-Menu Trigger */}
          <nav className="hidden lg:flex items-center space-x-1" aria-label="Main Navigation">
                  {
                    PRIMARY_NAV_ITEMS.map((item) => {
                      const matchedCategory = item.categorySlug
                        ? NAV_CATEGORIES.find((cat) => cat.slug === item.categorySlug) || null
                        : null;
                      const isActive = matchedCategory && activeCategory?.slug === matchedCategory.slug;
                      const isCurrentRoute =
                        pathname === item.href ||
                        (matchedCategory && pathname.includes(matchedCategory.slug));

            return (
            <div
              key={item.id}
              onMouseEnter={() => handleMouseEnterCategory(matchedCategory)}
              onMouseLeave={handleMouseLeaveNav}
              className="relative"
            >
              <Link
                href={item.href}
                className={cn(
                  "px-3.5 py-2 text-xs font-mono uppercase tracking-wider font-semibold transition-colors rounded-xs select-none flex items-center gap-1.5",
                  isActive || isCurrentRoute
                    ? "text-violet font-bold bg-violet/5"
                    : "text-ink/80 hover:text-ink hover:bg-ink/5"
                )}
              >
                <NavItemIcon icon={item.icon} />
                <span>{item.label}</span>
              </Link>
            </div>
            );
            })}
          </nav>

          {/* 3. Right: Action Buttons (Search, Account, Wishlist, Cart) */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            {/* Search Trigger Button */}
            <button
              type="button"
              onClick={openSearch}
              className="p-2.5 text-ink hover:text-violet hover:bg-ink/5 rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet"
              aria-label="Search custom products"
            >
              <Search className="h-5 w-5 stroke-[2]" />
            </button>

            {/* Account Link */}
            <Link
              href="/account"
              className="hidden sm:inline-flex p-2.5 text-ink hover:text-violet hover:bg-ink/5 rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet"
              aria-label="Customer Account"
            >
              <User className="h-5 w-5 stroke-[2]" />
            </Link>

            {/* Wishlist Button with Badge */}
            <button
              type="button"
              onClick={openWishlist}
              className="p-2.5 text-ink hover:text-violet hover:bg-ink/5 rounded-full transition-colors relative focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet"
              aria-label={`Wishlist (${wishlistCount} items)`}
            >
              <Heart className="h-5 w-5 stroke-[2]" />
              {wishlistCount > 0 && (
                <span className="absolute top-1.5 right-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-lilac text-[10px] font-mono font-bold text-ink border border-ink">
                  {wishlistCount}
                </span>
              )}
            </button>

            {/* Cart Button with Bump Animation */}
            <button
              type="button"
              onClick={openCart}
              className={cn(
                "inline-flex items-center gap-2 px-3.5 py-2 rounded-sm bg-violet text-white font-mono text-xs font-bold uppercase transition-all shadow-stamp hover:shadow-stamp-hover active:translate-x-[2px] active:translate-y-[2px] active:shadow-stamp-active focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-violet",
                cartBump && "scale-105"
              )}
              aria-label={`Cart (${totalCartCount} items)`}
            >
              <ShoppingBag className="h-4 w-4 stroke-[2.5]" />
              <span className="hidden sm:inline">Cart</span>
              <span className="inline-flex h-4.5 px-1.5 items-center justify-center rounded-full bg-spot-lime text-ink text-[11px] font-bold">
                {totalCartCount}
              </span>
            </button>
          </div>
        </div >

        {/* Desktop Mega-Menu Hover Panel */}
        {
          activeCategory && (
            <MegaMenuPanel
              category={activeCategory}
              onClose={() => setActiveCategory(null)}
              onMouseEnter={() => {
                if (closeTimeoutRef.current) {
                  clearTimeout(closeTimeoutRef.current);
                  closeTimeoutRef.current = null;
                }
              }}
              onMouseLeave={handleMouseLeaveNav}
            />
          )
        }
      </header >

      {/* Mobile Fullscreen Navigation Menu */}
      {
        mobileMenuOpen && (
          <div className="fixed inset-0 z-50 bg-paper flex flex-col animate-in fade-in-0 duration-200">
            <div className="flex items-center justify-between px-6 py-5 border-b border-ink/20">
              <Logo />
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-2 rounded-sm border border-ink/20 text-ink hover:bg-ink/10"
                aria-label="Close navigation"
              >
                <X className="h-6 w-6 stroke-[2]" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-8 space-y-6">
              <p className="font-mono text-xs uppercase tracking-widest text-violet font-bold">
                Shop Categories
              </p>
              <nav className="flex flex-col space-y-4">
                {PRIMARY_NAV_ITEMS.map((item, idx) => (
                  <Link
                    key={item.id}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className="font-display font-extrabold text-2xl text-ink hover:text-violet transition-colors flex items-center justify-between border-b border-ink/10 pb-3"
                  >
                    <span className="flex items-center gap-3">
                      <NavItemIcon icon={item.icon} />
                      <span>{item.label}</span>
                    </span>
                    <span className="font-mono text-xs text-ink/40 font-normal">0{idx + 1}</span>
                  </Link>
                ))}
              </nav>

              <div className="pt-6 border-t border-ink/20 space-y-4">
                <Link
                  href="/account"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-3 text-sm font-sans font-semibold text-ink hover:text-violet"
                >
                  <User className="h-5 w-5" />
                  <span>My Account & Orders</span>
                </Link>
                <Link
                  href="/faq"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-3 text-sm font-sans font-semibold text-ink hover:text-violet"
                >
                  <span>Frequently Asked Questions</span>
                </Link>
              </div>
            </div>

            <div className="p-6 border-t border-ink/20 bg-paper-pure">
              <p className="font-mono text-xs text-ink/70">
                Need custom volume quote? Call +91 98765 43210
              </p>
            </div>
          </div>
        )
      }
    </>
  );
}

