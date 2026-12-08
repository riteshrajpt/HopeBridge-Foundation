"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { Language, translations } from "@/lib/i18n/translations";
import Script from "next/script";

export interface UtmAttribution {
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
  utm_content?: string;
  utm_term?: string;
  fbclid?: string;
  gclid?: string;
  landing_path?: string;
  referrer?: string;
}

interface AppContextValue {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (typeof translations)["en"] | (typeof translations)["hi"];
  darkMode: boolean;
  toggleDarkMode: () => void;
  analyticsConsent: boolean | null;
  setAnalyticsConsent: (granted: boolean) => void;
  attribution: UtmAttribution;
  trackBrowserEvent: (
    eventName: "ViewContent" | "InitiateCheckout" | "Donate",
    params?: { value?: number; currency?: string; contentName?: string; eventId?: string }
  ) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProviders({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<Language>("en");
  const [darkMode, setDarkMode] = useState(false);
  const [analyticsConsent, setAnalyticsConsentState] = useState<boolean | null>(
    null
  );
  const [attribution, setAttribution] = useState<UtmAttribution>({});

  useEffect(() => {
    const savedLang = window.localStorage.getItem("hb_lang");
    if (savedLang === "en" || savedLang === "hi") {
      setLanguageState(savedLang);
    }

    const savedTheme = window.localStorage.getItem("hb_theme");
    if (savedTheme === "dark") {
      setDarkMode(true);
      document.documentElement.classList.add("dark");
    }

    const savedConsent = window.localStorage.getItem("hb_analytics_consent");
    if (savedConsent === "granted") setAnalyticsConsentState(true);
    if (savedConsent === "denied") setAnalyticsConsentState(false);

    // Capture UTM & Instagram / Google click attribution cleanly without PII
    const params = new URLSearchParams(window.location.search);
    const captured: UtmAttribution = {
      utm_source: params.get("utm_source") || undefined,
      utm_medium: params.get("utm_medium") || undefined,
      utm_campaign: params.get("utm_campaign") || undefined,
      utm_content: params.get("utm_content") || undefined,
      utm_term: params.get("utm_term") || undefined,
      fbclid: params.get("fbclid") || undefined,
      gclid: params.get("gclid") || undefined,
      landing_path: window.location.pathname,
      referrer: document.referrer || undefined,
    };

    const hasNewUtm = Object.values(captured).some(Boolean);
    if (
      captured.utm_source ||
      captured.utm_campaign ||
      captured.fbclid ||
      captured.gclid
    ) {
      window.sessionStorage.setItem("hb_attribution", JSON.stringify(captured));
      setAttribution(captured);
    } else if (hasNewUtm) {
      const existing = window.sessionStorage.getItem("hb_attribution");
      if (existing) {
        try {
          setAttribution(JSON.parse(existing));
        } catch {
          setAttribution(captured);
        }
      } else {
        setAttribution(captured);
      }
    }
  }, []);

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
    window.localStorage.setItem("hb_lang", lang);
  };

  const toggleDarkMode = () => {
    setDarkMode((prev) => {
      const next = !prev;
      document.documentElement.classList.toggle("dark", next);
      window.localStorage.setItem("hb_theme", next ? "dark" : "light");
      return next;
    });
  };

  const setAnalyticsConsent = (granted: boolean) => {
    setAnalyticsConsentState(granted);
    window.localStorage.setItem(
      "hb_analytics_consent",
      granted ? "granted" : "denied"
    );
  };

  const trackBrowserEvent: AppContextValue["trackBrowserEvent"] = (
    eventName,
    params
  ) => {
    if (!analyticsConsent) return;
    const win = window as unknown as {
      fbq?: (...args: unknown[]) => void;
      gtag?: (...args: unknown[]) => void;
    };

    if (typeof win.fbq === "function") {
      win.fbq(
        "track",
        eventName,
        {
          value: params?.value,
          currency: params?.currency || "INR",
          content_name: params?.contentName,
        },
        params?.eventId ? { eventID: params.eventId } : undefined
      );
    }

    if (typeof win.gtag === "function") {
      win.gtag("event", eventName, {
        value: params?.value,
        currency: params?.currency || "INR",
        item_name: params?.contentName,
      });
    }
  };

  const ga4Id = process.env.NEXT_PUBLIC_GA4_ID;
  const metaPixelId = process.env.NEXT_PUBLIC_META_PIXEL_ID;

  return (
    <AppContext.Provider
      value={{
        language,
        setLanguage,
        t: translations[language],
        darkMode,
        toggleDarkMode,
        analyticsConsent,
        setAnalyticsConsent,
        attribution,
        trackBrowserEvent,
      }}
    >
      {analyticsConsent && ga4Id && (
        <>
          <Script
            src={`https://www.googletagmanager.com/gtag/js?id=${ga4Id}`}
            strategy="afterInteractive"
          />
          <Script id="ga4-init" strategy="afterInteractive">
            {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${ga4Id}',{anonymize_ip:true});`}
          </Script>
        </>
      )}

      {analyticsConsent && metaPixelId && (
        <Script id="meta-pixel-init" strategy="afterInteractive">
          {`!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','${metaPixelId}');fbq('track','PageView');`}
        </Script>
      )}

      {children}

      {analyticsConsent === null && (
        <div
          role="dialog"
          aria-label="Cookie and analytics consent"
          className="fixed bottom-20 left-4 right-4 z-50 mx-auto max-w-2xl rounded-2xl border border-emerald-900/15 bg-white/95 p-4 shadow-xl backdrop-blur-md md:bottom-5 dark:border-emerald-100/15 dark:bg-[#111f1a]/95"
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs leading-relaxed text-gray-600 dark:text-gray-300">
              We use essential cookies for secure Razorpay checkout &amp; session safety.
              Optional analytics cookies help measure campaign outreach without sharing sensitive donor data.{" "}
              <a href="/legal/cookies" className="font-semibold text-emerald-800 underline dark:text-emerald-300">
                Cookie Policy
              </a>
            </p>
            <div className="flex shrink-0 gap-2">
              <button
                type="button"
                onClick={() => setAnalyticsConsent(false)}
                className="rounded-lg border border-gray-300 px-3 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-200"
              >
                Essential Only
              </button>
              <button
                type="button"
                onClick={() => setAnalyticsConsent(true)}
                className="rounded-lg bg-emerald-800 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-900"
              >
                Accept All
              </button>
            </div>
          </div>
        </div>
      )}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside AppProviders");
  return ctx;
}
