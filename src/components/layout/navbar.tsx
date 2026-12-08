"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Heart,
  Menu,
  X,
  Moon,
  Sun,
  Globe,
  UserCheck,
} from "lucide-react";
import { useApp } from "@/components/providers/app-providers";
import { cn } from "@/lib/utils";

export function Navbar() {
  const { language, setLanguage, t, darkMode, toggleDarkMode } = useApp();
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  const navLinks = [
    { href: "/", label: t.nav.home },
    { href: "/about", label: t.nav.about },
    { href: "/causes", label: t.nav.causes },
    { href: "/impact", label: t.nav.impact },
    { href: "/transparency", label: t.nav.transparency },
    { href: "/volunteer", label: t.nav.volunteer },
    { href: "/contact", label: t.nav.contact },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-emerald-950/10 bg-white/85 backdrop-blur-lg dark:border-emerald-100/10 dark:bg-[#0b1411]/85">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-2.5 group">
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-800 text-amber-300 shadow-sm transition-transform group-hover:scale-105">
            <Heart className="h-5 w-5 fill-current" />
          </span>
          <div className="leading-tight">
            <span className="block text-base font-extrabold tracking-tight text-emerald-950 dark:text-emerald-50">
              {t.brand}
            </span>
            <span className="block text-[10px] font-medium uppercase tracking-widest text-emerald-700 dark:text-emerald-300">
              India • Verified Giving
            </span>
          </div>
        </Link>

        <nav
          aria-label="Primary Navigation"
          className="hidden items-center gap-1 lg:flex"
        >
          {navLinks.map((item) => {
            const active =
              item.href === "/"
                ? pathname === "/"
                : pathname?.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "rounded-xl px-3 py-2 text-sm font-medium transition-colors",
                  active
                    ? "bg-emerald-50 text-emerald-900 font-semibold dark:bg-emerald-900/40 dark:text-emerald-100"
                    : "text-gray-700 hover:bg-emerald-50/70 hover:text-emerald-900 dark:text-gray-300 dark:hover:bg-emerald-900/30"
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setLanguage(language === "en" ? "hi" : "en")}
            aria-label="Switch language"
            className="hidden sm:inline-flex items-center gap-1 rounded-xl border border-gray-200 px-2.5 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50 dark:border-emerald-800/50 dark:text-gray-200 dark:hover:bg-emerald-900/40"
          >
            <Globe className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-300" />
            {language === "en" ? "हिन्दी" : "EN"}
          </button>

          <button
            type="button"
            onClick={toggleDarkMode}
            aria-label="Toggle dark mode"
            className="hidden sm:inline-flex h-9 w-9 items-center justify-center rounded-xl border border-gray-200 text-gray-700 hover:bg-gray-50 dark:border-emerald-800/50 dark:text-gray-200 dark:hover:bg-emerald-900/40"
          >
            {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          <Link
            href="/donor"
            className="hidden sm:inline-flex items-center gap-1 rounded-xl px-3 py-2 text-xs font-semibold text-emerald-900 hover:bg-emerald-50 dark:text-emerald-200 dark:hover:bg-emerald-900/30"
          >
            <UserCheck className="h-4 w-4" />
            Donor Portal
          </Link>

          <Link
            href="/donate"
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-800 px-4 py-2 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-900 dark:bg-amber-500 dark:text-emerald-950 dark:hover:bg-amber-400"
          >
            {t.nav.donateNow}
          </Link>

          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-label={open ? "Close menu" : "Open menu"}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-gray-200 text-gray-700 lg:hidden dark:border-emerald-800/50 dark:text-gray-200"
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {open && (
        <div className="border-t border-emerald-950/10 bg-white px-4 py-4 lg:hidden dark:border-emerald-100/10 dark:bg-[#0b1411]">
          <nav className="flex flex-col gap-1">
            {navLinks.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className="rounded-xl px-3 py-2.5 text-sm font-medium text-gray-800 hover:bg-emerald-50 dark:text-gray-200 dark:hover:bg-emerald-900/40"
              >
                {item.label}
              </Link>
            ))}
            <div className="mt-2 flex items-center gap-2 border-t border-gray-100 pt-3 dark:border-emerald-900/40">
              <Link
                href="/donor"
                onClick={() => setOpen(false)}
                className="flex-1 rounded-xl border border-emerald-800/20 px-3 py-2 text-center text-xs font-semibold text-emerald-900 dark:text-emerald-200"
              >
                Donor Portal
              </Link>
              <Link
                href="/admin"
                onClick={() => setOpen(false)}
                className="flex-1 rounded-xl border border-gray-200 px-3 py-2 text-center text-xs font-semibold text-gray-700 dark:border-emerald-800/40 dark:text-gray-200"
              >
                Admin
              </Link>
              <button
                type="button"
                onClick={() => setLanguage(language === "en" ? "hi" : "en")}
                className="rounded-xl border border-gray-200 px-3 py-2 text-xs font-semibold dark:border-emerald-800/40"
              >
                {language === "en" ? "हिन्दी" : "EN"}
              </button>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
