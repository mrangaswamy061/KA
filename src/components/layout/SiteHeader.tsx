"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import {
  Menu,
  X,
  Mountain,
  ChevronDown,
  ExternalLink,
  MessageCircle,
} from "lucide-react";
import type { WebsiteSettings } from "@/types/database";
import { DECATHLON_SHOP_URL } from "@/components/sections/DecathlonGearBanner";
import { InstagramIcon, resolveInstagramUrl } from "@/components/ui/InstagramCta";
import { buildWhatsAppEnquiryUrl } from "@/lib/whatsapp/links";

const TREK_SUB_ITEMS = [
  { label: "Treks", desc: "Peaks & misty ridges", href: "/treks" },
  { label: "Trips", desc: "Coastal & weekend escapes", href: "/trips" },
  { label: "Camping", desc: "Forest stays & stargazing", href: "/camping" },
  { label: "For Kids", desc: "Guided youth camps", href: "/kids" },
];

const NAV_ITEMS = [
  { label: "Events", href: "/events" },
  { label: "Leaders", href: "/trek-leaders" },
  { label: "Volunteers", href: "/volunteers" },
  { label: "Collaborations", href: "/collaborations" },
];

const emptySubscribe = () => () => {};

export function SiteHeader({ settings }: { settings: WebsiteSettings }) {
  const rawPathname = usePathname();
  const isHydrated = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
  // Defer active highlights until hydration so ISR null pathnames never mismatch React hydration (#418).
  const pathname = isHydrated ? rawPathname : null;
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpenPath, setMobileOpenPath] = useState<string | null>(null);
  const [treksOpenPath, setTreksOpenPath] = useState<string | null>(null);
  const treksMenuRef = useRef<HTMLDivElement>(null);
  const hoverOpenedAtRef = useRef<number>(0);

  const activeRouteKey = rawPathname || "/";
  const mobileOpen = mobileOpenPath === activeRouteKey;
  const treksOpen = treksOpenPath === activeRouteKey;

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
    if (treksOpen && Date.now() - hoverOpenedAtRef.current < 350) {
      hoverOpenedAtRef.current = 0;
      return;
    }
    hoverOpenedAtRef.current = 0;
    setTreksOpen((prev) => !prev);
  };

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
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

  if (rawPathname?.startsWith("/admin")) {
    return null;
  }

  const isTreksSectionActive = TREK_SUB_ITEMS.some(
    (sub) => pathname === sub.href || pathname?.startsWith(`${sub.href}/`)
  );
  const whatsappUrl = buildWhatsAppEnquiryUrl({
    whatsappNumber: settings.whatsapp_number,
  });
  const instagramUrl = resolveInstagramUrl(settings.instagram_url);

  const navPillClass = (active: boolean) =>
    `inline-flex items-center gap-1 rounded-full px-3.5 py-2 text-[13px] font-medium transition-colors whitespace-nowrap ${
      active
        ? "bg-[#0B2219] text-[#FFFFFF]"
        : "text-[#181E1B]/80 hover:bg-[#F2F4F3] hover:text-[#0B2219]"
    }`;

  return (
    <header
      className={`kaggadu-site-header fixed top-0 inset-x-0 z-50 transition-all duration-200 border-b ${
        scrolled || mobileOpen
          ? "bg-[#FFFFFF]/96 backdrop-blur-xl border-black/[0.08] shadow-[0_4px_20px_-8px_rgba(11,34,25,0.12)]"
          : "bg-[#FFFFFF]/92 backdrop-blur-md border-black/[0.05]"
      }`}
    >
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
        <div className="flex h-[60px] sm:h-[72px] items-center justify-between gap-3">
          {/* Brand Logo */}
          <Link
            href="/"
            onClick={handleHomeClick}
            className="flex items-center gap-2.5 shrink-0 group min-w-0"
            aria-label={`${settings.site_name} Home`}
          >
            {settings.logo_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={settings.logo_url}
                alt={settings.site_name}
                className="h-9 w-9 sm:h-10 sm:w-10 rounded-full object-cover bg-[#FFFFFF] border border-black/10 shrink-0 transition-transform duration-200 group-hover:scale-105"
              />
            ) : (
              <span className="flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full bg-[#0B2219] text-[#FFFFFF] shrink-0">
                <Mountain className="h-5 w-5" aria-hidden="true" />
              </span>
            )}
            <div className="flex flex-col leading-none min-w-0">
              <span className="font-editorial text-[15px] sm:text-[17px] font-bold tracking-tight text-[#0B2219] truncate">
                {settings.site_name}
              </span>
              <span className="mt-0.5 text-[9px] sm:text-[10px] font-semibold uppercase tracking-[0.14em] text-[#E04F16] truncate">
                {settings.tagline}
              </span>
            </div>
          </Link>

          {/* Desktop Center Nav */}
          <nav
            aria-label="Main navigation"
            className="hidden lg:flex items-center gap-1"
          >
            <Link
              href="/"
              onClick={handleHomeClick}
              className={navPillClass(pathname === "/")}
            >
              Home
            </Link>

            {/* Explore Dropdown */}
            <div
              ref={treksMenuRef}
              className="relative"
              onMouseEnter={handleTreksMouseEnter}
              onMouseLeave={handleTreksMouseLeave}
            >
              <div className="flex items-center">
                <button
                  type="button"
                  onClick={handleTreksToggleClick}
                  aria-expanded={treksOpen}
                  aria-haspopup="true"
                  className={navPillClass(isTreksSectionActive)}
                >
                  <span>Explore</span>
                  <ChevronDown
                    className={`h-3.5 w-3.5 transition-transform ${
                      treksOpen ? "rotate-180" : ""
                    }`}
                    aria-hidden="true"
                  />
                </button>
              </div>

              {treksOpen && (
                <div className="absolute left-0 top-full pt-2.5 w-64 z-50">
                  <div className="rounded-2xl border border-black/[0.08] bg-[#FFFFFF] p-1.5 shadow-[0_20px_50px_-15px_rgba(11,34,25,0.22)]">
                    {TREK_SUB_ITEMS.map((sub) => {
                      const subActive =
                        pathname === sub.href ||
                        pathname?.startsWith(`${sub.href}/`);
                      return (
                        <Link
                          key={sub.href}
                          href={sub.href}
                          onClick={() => setTreksOpen(false)}
                          className={`block rounded-xl px-3.5 py-2.5 transition-colors ${
                            subActive
                              ? "bg-[#0B2219] text-[#FFFFFF]"
                              : "text-[#181E1B] hover:bg-[#F6F7F6]"
                          }`}
                        >
                          <p className="text-sm font-semibold leading-tight">
                            {sub.label}
                          </p>
                          <p
                            className={`text-xs leading-tight mt-0.5 ${
                              subActive ? "text-white/75" : "text-[#55615B]"
                            }`}
                          >
                            {sub.desc}
                          </p>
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
                  className={navPillClass(active)}
                >
                  {item.label}
                </Link>
              );
            })}

            <a
              href={DECATHLON_SHOP_URL}
              target="_blank"
              rel="noopener noreferrer sponsored"
              className={`${navPillClass(false)}`}
            >
              <span>Gear</span>
              <ExternalLink className="h-3 w-3 opacity-70" aria-hidden="true" />
            </a>
          </nav>

          {/* Right CTAs */}
          <div className="hidden lg:flex items-center gap-2 shrink-0">
            <Link
              href="/contact"
              className={navPillClass(pathname === "/contact")}
            >
              Contact
            </Link>
            <Link
              href="/events"
              className="inline-flex h-10 items-center justify-center rounded-full bg-[#E04F16] px-5 text-[13px] font-semibold text-[#FFFFFF] hover:bg-[#C6400C] active:scale-[0.98] transition-all shadow-[0_6px_16px_-6px_rgba(224,79,22,0.55)] whitespace-nowrap"
            >
              Book Now
            </Link>
          </div>

          {/* Mobile Action Icons + Drawer Toggle */}
          <div className="flex lg:hidden items-center gap-1.5">
            <Link
              href="/events"
              className="inline-flex h-9 items-center justify-center rounded-full bg-[#E04F16] px-3.5 text-xs font-semibold text-[#FFFFFF] hover:bg-[#C6400C] transition-colors whitespace-nowrap"
            >
              Book
            </Link>
            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-black/10 bg-[#F6F7F6] text-[#0B2219] transition-colors"
              aria-expanded={mobileOpen}
              aria-controls="mobile-nav-drawer"
              aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Modern Mobile Drawer */}
      {mobileOpen && (
        <div
          id="mobile-nav-drawer"
          className="lg:hidden h-[calc(100dvh-60px)] sm:h-[calc(100dvh-72px)] overflow-y-auto bg-[#FFFFFF] text-[#181E1B] border-t border-black/[0.06] px-4 py-5 pb-28 flex flex-col justify-between gap-6"
        >
          <div className="space-y-5">
            {/* Quick Category Grid */}
            <div className="space-y-2.5">
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#55615B] px-1">
                Explore Adventures
              </p>
              <div className="grid grid-cols-2 gap-2">
                {TREK_SUB_ITEMS.map((sub) => {
                  const subActive =
                    pathname === sub.href ||
                    pathname?.startsWith(`${sub.href}/`);
                  return (
                    <Link
                      key={sub.href}
                      href={sub.href}
                      onClick={() => setMobileOpen(false)}
                      className={`rounded-xl border px-3.5 py-3 transition-colors ${
                        subActive
                          ? "bg-[#0B2219] border-[#0B2219] text-[#FFFFFF]"
                          : "bg-[#F6F7F6] border-black/[0.06] text-[#0B2219] hover:border-[#0B2219]/20"
                      }`}
                    >
                      <p className="text-sm font-bold leading-tight">{sub.label}</p>
                      <p
                        className={`text-[11px] mt-0.5 leading-tight ${
                          subActive ? "text-white/75" : "text-[#55615B]"
                        }`}
                      >
                        {sub.desc}
                      </p>
                    </Link>
                  );
                })}
              </div>
            </div>

            <nav aria-label="Mobile navigation" className="space-y-1">
              {[
                { label: "Home", href: "/" },
                ...NAV_ITEMS,
                { label: "Contact Us", href: "/contact" },
              ].map((item) => {
                const active = Boolean(
                  pathname &&
                    (item.href === "/"
                      ? pathname === "/"
                      : pathname === item.href || pathname.startsWith(`${item.href}/`))
                );
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={
                      item.href === "/"
                        ? handleHomeClick
                        : () => setMobileOpen(false)
                    }
                    className={`min-h-[46px] flex items-center justify-between rounded-xl px-3.5 py-2.5 text-[15px] font-semibold transition-colors ${
                      active
                        ? "bg-[#ECF4F0] text-[#0B2219]"
                        : "text-[#181E1B] hover:bg-[#F6F7F6]"
                    }`}
                  >
                    <span>{item.label}</span>
                    {active && (
                      <span className="h-2 w-2 rounded-full bg-[#E04F16]" aria-hidden="true" />
                    )}
                  </Link>
                );
              })}

              <a
                href={DECATHLON_SHOP_URL}
                target="_blank"
                rel="noopener noreferrer sponsored"
                onClick={() => setMobileOpen(false)}
                className="min-h-[46px] rounded-xl px-3.5 py-2.5 text-[15px] font-semibold text-[#00529B] bg-[#F2F7FC] hover:bg-[#E7F1FA] flex items-center justify-between gap-2 mt-2"
              >
                <span>Shop Trekking Gear (Decathlon)</span>
                <ExternalLink className="h-4 w-4 shrink-0" aria-hidden="true" />
              </a>
            </nav>
          </div>

          <div className="pt-4 border-t border-black/[0.08] space-y-2.5">
            <Link
              href="/events"
              onClick={() => setMobileOpen(false)}
              className="min-h-[48px] flex items-center justify-center w-full rounded-full bg-[#E04F16] px-4 py-3 text-sm font-semibold text-[#FFFFFF] hover:bg-[#C6400C] shadow-sm"
            >
              Browse Upcoming Dates
            </Link>
            <div className={`grid gap-2 ${whatsappUrl ? "grid-cols-2" : "grid-cols-1"}`}>
              {whatsappUrl && (
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setMobileOpen(false)}
                  className="min-h-[44px] flex items-center justify-center gap-1.5 rounded-full border border-black/10 bg-[#F6F7F6] px-3 py-2.5 text-xs font-semibold text-[#0B2219]"
                >
                  <MessageCircle className="h-4 w-4 shrink-0 text-[#0B2219]" aria-hidden="true" />
                  <span>WhatsApp</span>
                </a>
              )}
              <a
                href={instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setMobileOpen(false)}
                aria-label="Follow Kaggadu Adventures on Instagram"
                className="min-h-[44px] flex items-center justify-center gap-1.5 rounded-full bg-gradient-to-r from-[#831843] to-[#E04F16] px-3 py-2.5 text-xs font-semibold text-[#FFFFFF]"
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
