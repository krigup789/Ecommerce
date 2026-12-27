
"use client";

import { MessageCircle } from "lucide-react";
import Link from "next/link";

export default function WhatsAppChat() {
  // Replace with your WhatsApp number including country code
  // Example: 919876543210
  const phoneNumber = "917017828955";

  const message =
    "Hello Maison Aurele! I would like to know more about your products and services.";

  const whatsappUrl = `https://wa.me/${phoneNumber}?text=${encodeURIComponent(
    message
  )}`;

  return (
    <Link
      href={whatsappUrl}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with Maison Aurele on WhatsApp"
      title="Chat with us"
      className="fixed bottom-6 right-6 z-[9999] flex h-14 w-14 items-center justify-center rounded-full bg-[#25D366] text-white shadow-lg transition-all duration-300 hover:scale-110 hover:bg-[#20BA5A] hover:shadow-xl sm:bottom-8 sm:right-8"
    >
      <MessageCircle size={29} strokeWidth={2.2} />

      <span className="absolute right-[68px] whitespace-nowrap rounded-lg bg-[#171717] px-3 py-2 text-xs font-medium text-white opacity-0 shadow-md transition-opacity duration-300 group-hover:opacity-100">
        Chat with us
      </span>

      <span className="absolute right-0 top-0 h-3.5 w-3.5 rounded-full border-2 border-white bg-green-400" />
    </Link>
  );
}
