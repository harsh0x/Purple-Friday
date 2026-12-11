"use client";

import React from "react";
import { usePathname } from "next/navigation";

function WhatsAppIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5Z" />
      <path d="M9.5 9.5c.2-.5.6-.5.8-.5h.5c.2 0 .4.1.5.4l.7 1.6c.1.2.1.4-.1.6l-.4.5c-.1.1-.2.3-.1.5.4.8 1.2 1.6 2 2 .2.1.4 0 .5-.1l.5-.4c.2-.2.4-.2.6-.1l1.6.7c.3.1.4.3.4.5v.5c0 .2 0 .6-.5.8-.6.3-1.7.4-3.3-.3-1.8-.8-3.6-2.6-4.4-4.4-.7-1.6-.6-2.7-.3-3.3Z" />
    </svg>
  );
}

/**
 * Minimal floating WhatsApp CTA matching the Purple Friday theme.
 */
export function FloatingWhatsApp({
  whatsappNumber,
}: {
  whatsappNumber?: string;
}) {
  const pathname = usePathname();

  if (pathname?.startsWith("/admin")) {
    return null;
  }

  const digits = (whatsappNumber || "919876543210").replace(/[^0-9]/g, "");
  const href = `https://wa.me/${digits}?text=${encodeURIComponent(
    "Hi Purple Friday Team, I would like help with custom merchandise."
  )}`;

  return (
    <div className="fixed bottom-20 sm:bottom-5 right-4 sm:right-5 z-40">
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chat on WhatsApp"
        data-testid="floating-whatsapp"
        className="flex items-center gap-2 px-4 py-2.5 bg-ink text-white rounded-full border-2 border-violet shadow-[4px_4px_0_0_#6A2CFF] hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-[2px_2px_0_0_#6A2CFF] active:scale-95 transition-all"
      >
        <WhatsAppIcon className="w-4 h-4 text-spot-lime shrink-0" />
        <span className="font-display font-bold text-xs sm:text-sm tracking-tight text-white select-none">
          WhatsApp
        </span>
      </a>
    </div>
  );
}
