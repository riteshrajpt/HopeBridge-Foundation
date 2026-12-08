"use client";

import Link from "next/link";
import { MessageCircle, HeartHandshake } from "lucide-react";

export function FloatingActions() {
  const whatsappNumber = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER;
  const whatsappHref = whatsappNumber
    ? `https://wa.me/${whatsappNumber.replace(/\D/g, "")}?text=${encodeURIComponent(
        "Hello HopeBridge Foundation, I would like to inquire about a verified campaign."
      )}`
    : "/contact";

  return (
    <>
      <Link
        href={whatsappHref}
        target={whatsappNumber ? "_blank" : undefined}
        rel={whatsappNumber ? "noopener noreferrer" : undefined}
        aria-label="Contact via WhatsApp or Inquiry Form"
        className="fixed bottom-20 right-4 z-40 flex h-12 items-center gap-2 rounded-full bg-emerald-700 px-4 text-sm font-semibold text-white shadow-lg transition hover:scale-105 hover:bg-emerald-800 md:bottom-6"
      >
        <MessageCircle className="h-5 w-5" />
        <span className="hidden sm:inline">WhatsApp / Help</span>
      </Link>

      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-emerald-950/10 bg-white/95 p-3 backdrop-blur-md md:hidden dark:border-emerald-100/10 dark:bg-[#0b1411]/95">
        <Link
          href="/donate"
          className="flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-800 py-3 text-sm font-bold text-white shadow-md active:scale-[0.99]"
        >
          <HeartHandshake className="h-4 w-4 text-amber-300" />
          Donate Now (UPI / Card / NetBanking)
        </Link>
      </div>
    </>
  );
}
