"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Menu, X, Mountain, ChevronDown } from "lucide-react";
import type { WebsiteSettings } from "@/types/database";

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

  const mobileOpen = pathname !== null && mobileOpenPath === pathname;
  const treksOpen = pathname !== null && treksOpenPath === pathname;
  const mobileTreksOpen = pathname !== null && mobileTreksOpenPath === pathname;

  const setMobileTreksOpen = (next: boolean | ((prev: boolean) => boolean)) => {
    if (!pathname) return;
    setMobileTreksOpenPath((prevPath) => {
      const prev = prevPath === pathname;
      const resolved = typeof next === "function" ? next(prev) : next;
      return resolved ? pathname : null;
    });
  };

  const setMobileOpen = (next: boolean | ((prev: boolean) => boolean)) => {
    if (!pathname) return;
    setMobileOpenPath((prevPath) => {
      const prev = prevPath === pathname;
      const resolved = typeof next === "function" ? next(prev) : next;
      return resolved ? pathname : null;
    });
  };

  const setTreksOpen = (next: boolean | ((prev: boolean) => boolean)) => {
    if (!pathname) return;
    setTreksOpenPath((prevPath) => {
      const prev = prevPath === pathname;
      const resolved = typeof next === "function" ? next(prev) : next;
      return resolved ? pathname : null;
    });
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
      if (event.key === "Escape") setTreksOpenPath(null);
    }
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  // Hide public header on admin routes (matched through proxy.ts)
  if (rawPathname?.startsWith("/admin")) {
    return null;
  }

  const atTopClosed = !scrolled && !mobileOpen;
  const isTreksSectionActive = TREK_SUB_ITEMS.some(
    (sub) => pathname === sub.href || pathname?.startsWith(`${sub.href}/`)
  );

  const navLinkClass = (active: boolean) =>
    `hdr-nav-link text-sm font-medium transition-colors relative py-1 ${
      active
        ? "text-[#1B2E2B] font-semibold"
        : "text-[#1E2421]/80 hover:text-[#3E6B48]"
    }`;

  const activeUnderline = (
    <span
      aria-hidden="true"
      className="hdr-underline absolute bottom-0 left-0 right-0 h-0.5 rounded-full bg-[#D96B27]"
    />
  );

  return (
    <header
      data-at-top={atTopClosed ? "true" : "false"}
      className="kaggadu-site-header fixed top-0 inset-x-0 z-50 transition-colors duration-300 bg-[#FFFFFF]/95 backdrop-blur-md text-[#1E2421] border-b border-[#CBD5CE]/80"
    >
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
        <div className="flex h-20 items-center justify-between gap-4">
          {/* Logo */}
          <Link
            href="/"
            className="flex items-center gap-2.5 shrink-0 group"
            aria-label={`${settings.site_name} Home`}
          >
            {settings.logo_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={settings.logo_url}
                alt={settings.site_name}
                className="h-11 w-11 rounded-full object-cover bg-[#FFFFFF] border border-[#CBD5CE] shadow-sm"
              />
            ) : (
              <span className="hdr-logo-fallback flex h-10 w-10 items-center justify-center rounded-full border border-[#CBD5CE] bg-[#1B2E2B] text-[#FFFFFF] transition-colors">
                <Mountain className="h-5 w-5" aria-hidden="true" />
              </span>
            )}
            <div className="flex flex-col leading-tight">
              <span className="font-editorial text-lg font-semibold tracking-tight">
                {settings.site_name}
              </span>
              <span className="hdr-tagline text-[10px] uppercase tracking-[0.2em] text-[#3E6B48]">
                {settings.tagline}
              </span>
            </div>
          </Link>

          {/* Desktop Nav */}
          <nav
            aria-label="Main navigation"
            className="hidden lg:flex items-center gap-6"
          >
            <Link
              href="/"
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
                  className="hdr-nav-link p-1 rounded transition-colors text-[#1E2421]/80 hover:text-[#3E6B48]"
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
                  <div className="rounded-lg border border-[#CBD5CE] bg-[#FFFFFF] py-1.5 shadow-lg text-[#1E2421]">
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
                              ? "bg-[#1B2E2B] text-[#FFFFFF]"
                              : "hover:bg-[#F4F5F2] hover:text-[#3E6B48]"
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
          </nav>

          {/* Right CTAs */}
          <div className="hidden lg:flex items-center gap-4 shrink-0">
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
              className="hdr-cta inline-flex items-center justify-center rounded-md px-4 py-2.5 text-sm font-semibold transition-colors bg-[#D96B27] text-[#FFFFFF] hover:bg-[#BF591B] shadow-xs"
            >
              Book an Adventure
            </Link>
          </div>

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="lg:hidden inline-flex items-center justify-center rounded-md p-2 min-h-[44px] min-w-[44px] focus-visible:outline-2"
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav-drawer"
            aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
          >
            {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div
          id="mobile-nav-drawer"
          className="lg:hidden max-h-[calc(100dvh-5rem)] overflow-y-auto bg-[#FFFFFF] text-[#1E2421] border-t border-[#CBD5CE] px-4 py-6 space-y-4 shadow-lg"
        >
          <nav aria-label="Mobile navigation" className="flex flex-col space-y-2">
            <Link
              href="/"
              onClick={() => setMobileOpen(false)}
              className={`rounded-md px-3 py-2.5 text-base font-medium transition-colors ${
                pathname === "/"
                  ? "bg-[#1B2E2B] text-[#FFFFFF]"
                  : "text-[#1E2421] hover:bg-[#F4F5F2]"
              }`}
            >
              Home
            </Link>

            <div className="space-y-1">
              <div className="flex items-center justify-between rounded-md hover:bg-[#F4F5F2]">
                <Link
                  href="/treks"
                  onClick={() => setMobileOpen(false)}
                  className={`flex-1 rounded-md px-3 py-2.5 text-base font-medium transition-colors ${
                    isTreksSectionActive
                      ? "text-[#3E6B48] font-semibold"
                      : "text-[#1E2421]"
                  }`}
                >
                  Treks
                </Link>
                <button
                  type="button"
                  onClick={() => setMobileTreksOpen((prev) => !prev)}
                  aria-expanded={mobileTreksOpen}
                  aria-label="Toggle Treks sub-menu"
                  className="px-3 py-2.5 min-h-[44px] min-w-[44px] inline-flex items-center justify-center text-[#1E2421]"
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
                <div className="pl-4 space-y-1 border-l border-[#CBD5CE] ml-3">
                  {TREK_SUB_ITEMS.map((sub) => {
                    const subActive =
                      pathname === sub.href ||
                      pathname?.startsWith(`${sub.href}/`);
                    return (
                      <Link
                        key={sub.href}
                        href={sub.href}
                        onClick={() => setMobileOpen(false)}
                        className={`block rounded-md px-3 py-2.5 text-sm font-medium transition-colors ${
                          subActive
                            ? "bg-[#1B2E2B] text-[#FFFFFF]"
                            : "text-[#1E2421]/85 hover:bg-[#F4F5F2]"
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
                  className={`rounded-md px-3 py-2.5 text-base font-medium transition-colors ${
                    active
                      ? "bg-[#1B2E2B] text-[#FFFFFF]"
                      : "text-[#1E2421] hover:bg-[#F4F5F2]"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
            <Link
              href="/events"
              onClick={() => setMobileOpen(false)}
              className="rounded-md px-3 py-2.5 text-base font-medium text-[#1E2421] hover:bg-[#F4F5F2]"
            >
              Upcoming Events
            </Link>
            <Link
              href="/contact"
              onClick={() => setMobileOpen(false)}
              className="rounded-md px-3 py-2.5 text-base font-medium text-[#1E2421] hover:bg-[#F4F5F2]"
            >
              Contact Us
            </Link>
          </nav>
          <div className="pt-2 border-t border-[#CBD5CE]">
            <Link
              href="/events"
              onClick={() => setMobileOpen(false)}
              className="block w-full text-center rounded-md bg-[#D96B27] px-4 py-3 text-sm font-semibold text-[#FFFFFF] hover:bg-[#BF591B]"
            >
              Book an Adventure
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
