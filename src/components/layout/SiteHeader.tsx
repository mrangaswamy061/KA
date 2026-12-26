"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Menu, X, Mountain, ChevronDown, ExternalLink, MessageCircle } from "lucide-react";
import type { WebsiteSettings } from "@/types/database";
import { DECATHLON_SHOP_URL } from "@/components/sections/DecathlonGearBanner";
import { InstagramIcon, resolveInstagramUrl } from "@/components/ui/InstagramCta";
import { buildWhatsAppEnquiryUrl } from "@/lib/whatsapp/links";

const TREK_SUB_ITEMS = [
  { label: "All Treks", href: "/treks" },
  { label: "Trips", href: "/trips" },
  { label: "Camping", href: "/camping" },
  { label: "For Kids", href: "/kids" },
];

const NAV_ITEMS = [
  { label: "Trek Leaders", href: "/trek-leaders" },
  { label: "Collaborations", href: "/collaborations" },
  { label: "Volunteers Program", href: "/volunteers" },
];

const emptySubscribe = () => () => {};

export function SiteHeader({ settings }: { settings: WebsiteSettings }) {
  const rawPathname = usePathname();
  const isHydrated = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
  // Only expose active route highlights/drawers after hydration so Vercel ISR null pathnames never mismatch React hydration (#418).
  const pathname = isHydrated ? rawPathname : null;
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpenPath, setMobileOpenPath] = useState<string | null>(null);
  const [treksOpenPath, setTreksOpenPath] = useState<string | null>(null);
  const [mobileTreksOpenPath, setMobileTreksOpenPath] = useState<string | null>(null);
  const treksMenuRef = useRef<HTMLDivElement>(null);
  const hoverOpenedAtRef = useRef<number>(0);

  const activeRouteKey = rawPathname || "/";

  const mobileOpen = mobileOpenPath === activeRouteKey;
  const treksOpen = treksOpenPath === activeRouteKey;
  const mobileTreksOpen = mobileTreksOpenPath === activeRouteKey;

  const setMobileTreksOpen = (next: boolean | ((prev: boolean) => boolean)) => {
    setMobileTreksOpenPath((prevPath) => {
      const prev = prevPath === activeRouteKey;
      const resolved = typeof next === "function" ? next(prev) : next;
      return resolved ? activeRouteKey : null;
    });
  };

  const setMobileOpen = (next: boolean | ((prev: boolean) => boolean)) => {
    setMobileOpenPath((prevPath) => {
      const prev = prevPath === activeRouteKey;
      const resolved = typeof next === "function" ? next(prev) : next;
      return resolved ? activeRouteKey : null;
    });
  };

  const setTreksOpen = (next: boolean | ((prev: boolean) => boolean)) => {
    setTreksOpenPath((prevPath) => {
      const prev = prevPath === activeRouteKey;
      const resolved = typeof next === "function" ? next(prev) : next;
      return resolved ? activeRouteKey : null;
    });
  };

  const handleHomeClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    setMobileOpenPath(null);
    setTreksOpenPath(null);
    setMobileTreksOpenPath(null);
    if (rawPathname === "/") {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleTreksMouseEnter = () => {
    if (!treksOpen) {
      hoverOpenedAtRef.current = Date.now();
      setTreksOpen(true);
    }
  };

  const handleTreksMouseLeave = () => {
    hoverOpenedAtRef.current = 0;
    setTreksOpen(false);
  };

  const handleTreksToggleClick = () => {
    // If hover opened the menu right before this click (e.g. moving pointer onto the chevron),
    // keep it open instead of immediately toggling it shut.
    if (treksOpen && Date.now() - hoverOpenedAtRef.current < 350) {
      hoverOpenedAtRef.current = 0;
      return;
    }
    hoverOpenedAtRef.current = 0;
    setTreksOpen((prev) => !prev);
  };

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 36);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    function handleOutside(event: MouseEvent) {
      if (
        treksMenuRef.current &&
        !treksMenuRef.current.contains(event.target as Node)
      ) {
        setTreksOpenPath(null);
      }
    }
    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setTreksOpenPath(null);
        setMobileOpenPath(null);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  useEffect(() => {
    if (!mobileOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [mobileOpen]);

  // Hide public header on admin routes (matched through proxy.ts)
  if (rawPathname?.startsWith("/admin")) {
    return null;
  }

  const atTopClosed = !scrolled && !mobileOpen;
  const isTreksSectionActive = TREK_SUB_ITEMS.some(
    (sub) => pathname === sub.href || pathname?.startsWith(`${sub.href}/`)
  );
  const whatsappUrl = buildWhatsAppEnquiryUrl({
    whatsappNumber: settings.whatsapp_number,
  });
  const instagramUrl = resolveInstagramUrl(settings.instagram_url);

  const navLinkClass = (active: boolean) =>
    `hdr-nav-link text-[13px] xl:text-sm font-medium relative py-1 whitespace-nowrap ${
      active
        ? "text-[#0f291e] font-semibold"
        : "text-[#1A241F]/80 hover:text-[#0f291e]"
    }`;

  const activeUnderline = (
    <span
      aria-hidden="true"
      className="hdr-underline absolute bottom-0 left-0 right-0 h-0.5 rounded-full bg-[#b8431d]"
    />
  );

  return (
    <header
      data-at-top={atTopClosed ? "true" : "false"}
      className="kaggadu-site-header fixed top-0 inset-x-0 z-50 bg-[#FFFFFF]/95 backdrop-blur-lg text-[#1A241F] border-b border-black/5 shadow-[0_2px_16px_-4px_rgba(23,23,23,0.06)]"
    >
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 sm:h-20 items-center justify-between gap-2.5 lg:gap-3 xl:gap-4">
          {/* Logo */}
          <Link
            href="/"
            onClick={handleHomeClick}
            className="flex items-center gap-2 sm:gap-2.5 shrink-0 group min-w-0"
            aria-label={`${settings.site_name} Home`}
          >
            {settings.logo_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={settings.logo_url}
                alt={settings.site_name}
                className="h-9 w-9 sm:h-11 sm:w-11 rounded-full object-cover bg-[#FFFFFF] border border-[#CBD5CE] shadow-sm shrink-0 transition-transform duration-300 group-hover:scale-105 group-hover:ring-2 group-hover:ring-[#b8431d]/70"
              />
            ) : (
              <span className="hdr-logo-fallback flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full border border-black/10 bg-[#0f291e] text-[#FFFFFF] transition-all duration-300 shrink-0 group-hover:scale-105 group-hover:ring-2 group-hover:ring-[#b8431d]/70">
                <Mountain className="h-5 w-5" aria-hidden="true" />
              </span>
            )}
            <div className="flex flex-col leading-tight min-w-0">
              <span className="hdr-brand-title font-editorial text-[15px] lg:text-base xl:text-lg font-semibold tracking-tight truncate">
                {settings.site_name}
              </span>
              <span className="hdr-tagline text-[9px] sm:text-[10px] uppercase tracking-[0.12em] xl:tracking-[0.2em] text-[#0f291e] truncate">
                {settings.tagline}
              </span>
            </div>
          </Link>

          {/* Desktop Nav (1024px+ horizontal bar with compact spacing) */}
          <nav
            aria-label="Main navigation"
            className="hidden lg:flex items-center gap-3 xl:gap-5"
          >
            <Link
              href="/"
              onClick={handleHomeClick}
              data-active={pathname === "/" ? "true" : undefined}
              className={navLinkClass(pathname === "/")}
            >
              Home
              {pathname === "/" && activeUnderline}
            </Link>

            {/* Treks Dropdown containing Trips, Camping, For Kids */}
            <div
              ref={treksMenuRef}
              className="relative"
              onMouseEnter={handleTreksMouseEnter}
              onMouseLeave={handleTreksMouseLeave}
            >
              <div className="flex items-center gap-1">
                <Link
                  href="/treks"
                  data-active={isTreksSectionActive ? "true" : undefined}
                  onClick={() => setTreksOpen(false)}
                  className={navLinkClass(isTreksSectionActive)}
                >
                  Treks
                  {isTreksSectionActive && activeUnderline}
                </Link>
                <button
                  type="button"
                  onClick={handleTreksToggleClick}
                  aria-expanded={treksOpen}
                  aria-haspopup="true"
                  aria-label="Toggle Treks sub-menu"
                  className="hdr-nav-link p-1 rounded transition-colors text-[#1A241F]/80 hover:text-[#0f291e]"
                >
                  <ChevronDown
                    className={`h-3.5 w-3.5 transition-transform ${
                      treksOpen ? "rotate-180" : ""
                    }`}
                    aria-hidden="true"
                  />
                </button>
              </div>

              {treksOpen && (
                <div className="absolute left-0 top-full pt-2 w-48 z-50">
                  <div className="rounded-lg border border-[#CBD5CE] bg-[#FFFFFF] py-1.5 shadow-lg text-[#1A241F]">
                    {TREK_SUB_ITEMS.map((sub) => {
                      const subActive =
                        pathname === sub.href ||
                        pathname?.startsWith(`${sub.href}/`);
                      return (
                        <Link
                          key={sub.href}
                          href={sub.href}
                          onClick={() => setTreksOpen(false)}
                          className={`block px-4 py-2 text-sm font-medium transition-colors ${
                            subActive
                              ? "bg-[#0f291e] text-[#FFFFFF]"
                              : "hover:bg-[#FAF9F6] hover:text-[#0f291e]"
                          }`}
                        >
                          {sub.label}
                        </Link>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {NAV_ITEMS.map((item) => {
              const active = Boolean(
                pathname &&
                  (pathname === item.href || pathname.startsWith(`${item.href}/`))
              );
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  data-active={active ? "true" : undefined}
                  className={navLinkClass(active)}
                >
                  {item.label}
                  {active && activeUnderline}
                </Link>
              );
            })}

            <a
              href={DECATHLON_SHOP_URL}
              target="_blank"
              rel="noopener noreferrer sponsored"
              className={`${navLinkClass(false)} inline-flex items-center gap-1`}
            >
              <span>Shop Gear</span>
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </nav>

          {/* Right CTAs */}
          <div className="hidden lg:flex items-center gap-3 xl:gap-4 shrink-0">
            <Link
              href="/contact"
              data-active={pathname === "/contact" ? "true" : undefined}
              className={navLinkClass(pathname === "/contact")}
            >
              Contact Us
              {pathname === "/contact" && activeUnderline}
            </Link>
            <Link
              href="/events"
              className="hdr-cta inline-flex items-center justify-center rounded-full px-3.5 xl:px-5 py-2 xl:py-2.5 text-xs xl:text-sm font-semibold transition-colors bg-[#b8431d] text-[#FFFFFF] hover:bg-[#963414] shadow-sm whitespace-nowrap"
            >
              Book an Adventure
            </Link>
          </div>

          {/* Mobile & Tablet Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="hdr-menu-btn lg:hidden inline-flex items-center justify-center rounded-md p-2 min-h-[44px] min-w-[44px] transition-colors duration-200 focus-visible:outline-2"
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav-drawer"
            aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
          >
            {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>
      </div>

      {/* Mobile & Tablet Drawer */}
      {mobileOpen && (
        <div
          id="mobile-nav-drawer"
          className="lg:hidden h-[calc(100dvh-4rem)] sm:h-[calc(100dvh-5rem)] overflow-y-auto bg-[#FAF9F6] text-[#1A241F] border-t border-black/5 px-4 py-5 pb-24 flex flex-col justify-between gap-6 shadow-xl"
        >
          <nav aria-label="Mobile navigation" className="flex flex-col space-y-1.5">
            <Link
              href="/"
              onClick={handleHomeClick}
              className={`min-h-[44px] flex items-center rounded-xl px-3.5 py-2.5 text-base font-medium transition-colors ${
                pathname === "/"
                  ? "bg-[#0f291e] text-[#FFFFFF]"
                  : "text-[#1A241F] hover:bg-[#FFFFFF]"
              }`}
            >
              Home
            </Link>

            <div className="space-y-1">
              <div className="flex items-center justify-between rounded-xl hover:bg-[#FFFFFF]">
                <Link
                  href="/treks"
                  onClick={() => setMobileOpen(false)}
                  className={`flex-1 min-h-[44px] flex items-center rounded-xl px-3.5 py-2.5 text-base font-medium transition-colors ${
                    isTreksSectionActive
                      ? "text-[#0f291e] font-semibold"
                      : "text-[#1A241F]"
                  }`}
                >
                  Adventures &amp; Treks
                </Link>
                <button
                  type="button"
                  onClick={() => setMobileTreksOpen((prev) => !prev)}
                  aria-expanded={mobileTreksOpen}
                  aria-label="Toggle Treks sub-menu"
                  className="px-3 py-2.5 min-h-[44px] min-w-[44px] inline-flex items-center justify-center text-[#1A241F]"
                >
                  <ChevronDown
                    className={`h-4 w-4 transition-transform ${
                      mobileTreksOpen ? "rotate-180" : ""
                    }`}
                    aria-hidden="true"
                  />
                </button>
              </div>
              {mobileTreksOpen && (
                <div className="pl-4 space-y-1 border-l-2 border-[#0f291e]/25 ml-3.5">
                  {TREK_SUB_ITEMS.map((sub) => {
                    const subActive =
                      pathname === sub.href ||
                      pathname?.startsWith(`${sub.href}/`);
                    return (
                      <Link
                        key={sub.href}
                        href={sub.href}
                        onClick={() => setMobileOpen(false)}
                        className={`min-h-[44px] flex items-center rounded-xl px-3.5 py-2 text-sm font-medium transition-colors ${
                          subActive
                            ? "bg-[#0f291e] text-[#FFFFFF]"
                            : "text-[#1A241F]/85 hover:bg-[#FFFFFF]"
                        }`}
                      >
                        {sub.label}
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>

            {NAV_ITEMS.map((item) => {
              const active = Boolean(
                pathname &&
                  (pathname === item.href || pathname.startsWith(`${item.href}/`))
              );
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`min-h-[44px] flex items-center rounded-xl px-3.5 py-2.5 text-base font-medium transition-colors ${
                    active
                      ? "bg-[#0f291e] text-[#FFFFFF]"
                      : "text-[#1A241F] hover:bg-[#FFFFFF]"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
            <Link
              href="/events"
              onClick={() => setMobileOpen(false)}
              className="min-h-[44px] flex items-center rounded-xl px-3.5 py-2.5 text-base font-medium text-[#1A241F] hover:bg-[#FFFFFF]"
            >
              Upcoming Events
            </Link>
            <a
              href={DECATHLON_SHOP_URL}
              target="_blank"
              rel="noopener noreferrer sponsored"
              onClick={() => setMobileOpen(false)}
              className="min-h-[44px] rounded-xl px-3.5 py-2.5 text-base font-semibold text-[#0f291e] bg-[#0f291e]/10 hover:bg-[#1A241F]/15 flex items-center justify-between gap-2"
            >
              <span>Shop Gear (Decathlon)</span>
              <ExternalLink className="h-4 w-4 shrink-0" aria-hidden="true" />
            </a>
            <Link
              href="/contact"
              onClick={() => setMobileOpen(false)}
              className="min-h-[44px] flex items-center rounded-xl px-3.5 py-2.5 text-base font-medium text-[#1A241F] hover:bg-[#FFFFFF]"
            >
              Contact Us
            </Link>
          </nav>
          <div className="pt-4 border-t border-black/10 space-y-2.5">
            <Link
              href="/events"
              onClick={() => setMobileOpen(false)}
              className="min-h-[46px] flex items-center justify-center w-full text-center rounded-xl bg-[#b8431d] px-4 py-3 text-sm font-semibold text-[#FFFFFF] hover:bg-[#963414] shadow-sm"
            >
              Book an Adventure
            </Link>
            <div className={`grid gap-2 ${whatsappUrl ? "grid-cols-2" : "grid-cols-1"}`}>
              {whatsappUrl && (
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setMobileOpen(false)}
                  className="min-h-[44px] flex items-center justify-center gap-1.5 rounded-xl border border-[#0f291e]/30 bg-[#FFFFFF] px-3 py-2.5 text-xs sm:text-sm font-semibold text-[#0f291e] hover:bg-[#1A241F] hover:text-[#FFFFFF] transition-colors"
                >
                  <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>WhatsApp</span>
                </a>
              )}
              <a
                href={instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setMobileOpen(false)}
                aria-label="Follow Kaggadu Adventures on Instagram"
                className="min-h-[44px] flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#831843] to-[#b8431d] px-3 py-2.5 text-xs sm:text-sm font-semibold text-[#FFFFFF] hover:brightness-110 transition-all shadow-xs"
              >
                <InstagramIcon className="h-4 w-4 shrink-0" />
                <span>Instagram</span>
              </a>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
