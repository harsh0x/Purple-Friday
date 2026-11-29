"use client";

import React, { useState } from "react";
import { Bell, Mail, MessageSquare, Send, RefreshCw } from "lucide-react";
import { toast } from "sonner";

interface AdminNotifyCustomerCardProps {
  customerEmail: string;
  customerName?: string;
  customerPhone?: string;
  orderNumber?: string;
}

function formatWaNumber(raw?: string): string {
  const digits = (raw || "").replace(/\D/g, "");
  if (!digits) return "";
  if (digits.length === 10) return `91${digits}`;
  return digits;
}

export function AdminNotifyCustomerCard({
  customerEmail,
  customerName,
  customerPhone,
  orderNumber,
}: AdminNotifyCustomerCardProps) {
  const [title, setTitle] = useState(
    orderNumber ? `Update on Order #${orderNumber}` : "Message from Purple Friday"
  );
  const [body, setBody] = useState("");
  const [sending, setSending] = useState(false);

  const waDigits = formatWaNumber(customerPhone);
  const prefillText = orderNumber
    ? `Hello ${customerName || "there"}, regarding your Purple Friday Order #${orderNumber}: `
    : `Hello ${customerName || "there"}, reaching out from Purple Friday regarding your account.`;
  const waHref = waDigits ? `https://wa.me/${waDigits}?text=${encodeURIComponent(prefillText)}` : "";
  const mailHref = `mailto:${customerEmail}?subject=${encodeURIComponent(
    orderNumber ? `Purple Friday — Order #${orderNumber}` : "Purple Friday Support Update"
  )}&body=${encodeURIComponent(prefillText)}`;

  const handleSendNotification = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !body.trim()) {
      toast.error("Please enter both notification title and message.");
      return;
    }

    setSending(true);
    try {
      const res = await fetch("/api/admin/customers/notify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: customerEmail,
          title: title.trim(),
          body: body.trim(),
          link: orderNumber ? `/account/orders/${orderNumber}` : "/account",
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to send notification.");
      }
      toast.success("In-app notification sent to user's Notifications tab!");
      setBody("");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to send notification.");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="p-5 rounded-2xl bg-white dark:bg-white/5 border border-zinc-200 dark:border-white/10 shadow-sm space-y-4">
      <div className="flex items-center justify-between pb-2 border-b border-zinc-100 dark:border-white/5">
        <h3 className="text-sm font-bold text-[#15101F] dark:text-[#F5F0E8] flex items-center gap-2">
          <Bell className="w-4 h-4 text-[#6A2CFF]" />
          <span>Customer Outreach &amp; Alerts</span>
        </h3>
      </div>

      {/* Quick Email & WhatsApp Actions */}
      <div className="flex flex-wrap gap-2">
        {customerEmail && (
          <a
            href={mailHref}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-100 dark:bg-white/10 hover:bg-zinc-200 dark:hover:bg-white/20 text-xs font-semibold text-[#15101F] dark:text-white transition-colors"
          >
            <Mail className="w-3.5 h-3.5 text-[#6A2CFF]" />
            <span>Send Email</span>
          </a>
        )}
        {waHref && (
          <a
            href={waHref}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-xs font-semibold text-white transition-colors"
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span>Open WhatsApp</span>
          </a>
        )}
      </div>

      {/* In-App Notification Composer */}
      <form onSubmit={handleSendNotification} className="space-y-2.5 pt-2 border-t border-zinc-100 dark:border-white/5">
        <span className="text-[11px] font-mono uppercase tracking-wider text-[#8A829E] block">
          Send In-App Notification
        </span>
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Notification title..."
          className="w-full px-3 py-2 text-xs rounded-xl border border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-black/30 text-[#15101F] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#6A2CFF]/30"
        />
        <textarea
          rows={3}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="Write message for user's Notifications tab..."
          className="w-full px-3 py-2 text-xs rounded-xl border border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-black/30 text-[#15101F] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#6A2CFF]/30"
        />
        <button
          type="submit"
          disabled={sending || !customerEmail}
          className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[#6A2CFF] hover:bg-[#5822db] text-white text-xs font-semibold transition-all disabled:opacity-50"
        >
          {sending ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
          <span>{sending ? "Sending..." : "Send to User Notifications"}</span>
        </button>
      </form>
    </div>
  );
}
