"use client";

import React, { useState, useEffect, useCallback } from "react";
import { Bell, Mail, MessageSquare, Send, RefreshCw, Clock } from "lucide-react";
import { toast } from "sonner";

interface AdminNotifyCustomerCardProps {
  customerId?: string;
  customerEmail: string;
  customerName?: string;
  customerPhone?: string;
  orderNumber?: string;
}

interface MessageLogItem {
  id: string;
  template: string;
  subject: string;
  body: string;
  channels: string[];
  status: string;
  createdAt: string;
}

const TEMPLATES: Array<{ id: string; label: string; subject: (order?: string) => string; body: (name: string, order?: string) => string }> = [
  {
    id: "order_confirmed",
    label: "Order Confirmed",
    subject: (o) => (o ? `Order #${o} Confirmed` : "Order Confirmed — Purple Friday"),
    body: (n, o) => `Hello ${n}, your Purple Friday order${o ? ` #${o}` : ""} is confirmed and queued for pre-press review.`,
  },
  {
    id: "proof_ready",
    label: "Proof Ready",
    subject: (o) => (o ? `Design Proof Ready for Order #${o}` : "Your Design Proof is Ready"),
    body: (n, o) => `Hello ${n}, your technical print proof${o ? ` for Order #${o}` : ""} is ready. Please review and approve it in your account.`,
  },
  {
    id: "payment_reminder",
    label: "Payment Reminder",
    subject: (o) => (o ? `Payment Reminder for Order #${o}` : "Payment Reminder — Purple Friday"),
    body: (n, o) => `Hello ${n}, this is a gentle reminder to complete payment${o ? ` for Order #${o}` : ""} so production can begin.`,
  },
  {
    id: "shipped",
    label: "Order Shipped",
    subject: (o) => (o ? `Order #${o} Has Shipped` : "Your Order Has Shipped"),
    body: (n, o) => `Hello ${n}, great news! Your order${o ? ` #${o}` : ""} has been dispatched. Track live progress in your Purple Friday account.`,
  },
  {
    id: "delay_apology",
    label: "Delay Apology",
    subject: (o) => (o ? `Update Regarding Order #${o}` : "Production Update — Purple Friday"),
    body: (n, o) => `Hello ${n}, we sincerely apologize for a slight delay${o ? ` on Order #${o}` : ""}. Our team is prioritizing your order.`,
  },
  {
    id: "custom",
    label: "Custom Message",
    subject: (o) => (o ? `Update on Order #${o}` : "Message from Purple Friday"),
    body: () => "",
  },
];

function formatWaNumber(raw?: string): string {
  const digits = (raw || "").replace(/\D/g, "");
  if (!digits) return "";
  if (digits.length === 10) return `91${digits}`;
  return digits;
}

export function AdminNotifyCustomerCard({
  customerId,
  customerEmail,
  customerName,
  customerPhone,
  orderNumber,
}: AdminNotifyCustomerCardProps) {
  const [template, setTemplate] = useState("custom");
  const [title, setTitle] = useState(
    orderNumber ? `Update on Order #${orderNumber}` : "Message from Purple Friday"
  );
  const [body, setBody] = useState("");
  const [sendEmail, setSendEmail] = useState(false);
  const [resendConfigured, setResendConfigured] = useState(false);
  const [sending, setSending] = useState(false);
  const [messages, setMessages] = useState<MessageLogItem[]>([]);

  const loadHistory = useCallback(async () => {
    try {
      const qs = new URLSearchParams();
      if (customerId) qs.set("customerId", customerId);
      if (customerEmail) qs.set("email", customerEmail);
      if (orderNumber) qs.set("orderNumber", orderNumber);
      const res = await fetch(`/api/admin/customers/notify?${qs.toString()}`, { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setMessages(data.messages || []);
        const configured = Boolean(data.resendConfigured);
        setResendConfigured(configured);
        if (configured && customerEmail) {
          setSendEmail(true);
        }
      }
    } catch {
      // Ignore
    }
  }, [customerId, customerEmail, orderNumber]);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const handleTemplateChange = (tplId: string) => {
    setTemplate(tplId);
    const tpl = TEMPLATES.find((t) => t.id === tplId);
    if (tpl) {
      setTitle(tpl.subject(orderNumber));
      const text = tpl.body(customerName || "there", orderNumber);
      if (text) setBody(text);
    }
  };

  const waDigits = formatWaNumber(customerPhone);
  const prefillWaText =
    body.trim() ||
    (orderNumber
      ? `Hello ${customerName || "there"}, regarding your Purple Friday Order #${orderNumber}: `
      : `Hello ${customerName || "there"}, reaching out from Purple Friday regarding your account.`);
  const waHref = waDigits ? `https://wa.me/${waDigits}?text=${encodeURIComponent(prefillWaText)}` : "";

  const handleOpenWhatsApp = async () => {
    if (!waHref) return;
    window.open(waHref, "_blank", "noopener,noreferrer");
    try {
      await fetch("/api/admin/customers/notify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: customerEmail || undefined,
          customerId,
          orderNumber,
          template,
          title: title.trim() || "WhatsApp Outreach",
          body: prefillWaText.slice(0, 1000),
          whatsappOpened: true,
        }),
      });
      loadHistory();
    } catch {
      // Non-blocking
    }
  };

  const handleSendNotification = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !body.trim()) {
      toast.error("Please enter both subject and message body.");
      return;
    }

    setSending(true);
    try {
      const res = await fetch("/api/admin/customers/notify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: customerEmail || undefined,
          customerId,
          orderNumber,
          template,
          title: title.trim(),
          body: body.trim(),
          sendEmail: Boolean(sendEmail && resendConfigured && customerEmail),
          link: orderNumber ? `/account/orders/${orderNumber}` : "/account",
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to send message.");
      }
      toast.success("Message sent to customer!");
      setBody("");
      loadHistory();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to send message.");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="p-5 rounded-2xl bg-white dark:bg-white/5 border border-zinc-200 dark:border-white/10 shadow-sm space-y-4">
      <div className="flex items-center justify-between pb-2 border-b border-zinc-100 dark:border-white/5">
        <h3 className="text-sm font-bold text-[#15101F] dark:text-[#F5F0E8] flex items-center gap-2">
          <Bell className="w-4 h-4 text-[#6A2CFF]" />
          <span>Send Message to Customer</span>
        </h3>
      </div>

      {/* Template Picker */}
      <div>
        <label className="text-[11px] font-mono uppercase text-zinc-500 block mb-1">
          Template
        </label>
        <select
          value={template}
          onChange={(e) => handleTemplateChange(e.target.value)}
          className="w-full px-3 py-2 text-xs rounded-xl border border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-white/5 text-[#15101F] dark:text-[#F5F0E8]"
        >
          {TEMPLATES.map((t) => (
            <option key={t.id} value={t.id}>
              {t.label}
            </option>
          ))}
        </select>
      </div>

      <form onSubmit={handleSendNotification} className="space-y-2.5">
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Subject"
          maxLength={120}
          className="w-full px-3 py-2 text-xs rounded-xl border border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-white/5 text-[#15101F] dark:text-[#F5F0E8] focus:outline-none focus:ring-2 focus:ring-[#6A2CFF]/30"
        />
        <textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="Write plain text message (max 1000 chars)..."
          rows={3}
          maxLength={1000}
          className="w-full p-2.5 text-xs rounded-xl border border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-white/5 text-[#15101F] dark:text-[#F5F0E8] focus:outline-none focus:ring-2 focus:ring-[#6A2CFF]/30 resize-none"
        />

        {/* Channels */}
        <div className="space-y-1.5 pt-1 text-xs">
          <label className="flex items-center gap-2 text-zinc-700 dark:text-zinc-300">
            <input type="checkbox" checked disabled className="accent-[#6A2CFF]" />
            <span>In-app notification (always on)</span>
          </label>
          <label className="flex items-center gap-2 text-zinc-700 dark:text-zinc-300">
            <input
              type="checkbox"
              checked={sendEmail && resendConfigured && Boolean(customerEmail)}
              disabled={!resendConfigured || !customerEmail}
              onChange={(e) => setSendEmail(e.target.checked)}
              className="accent-[#6A2CFF]"
            />
            <span>
              Email{" "}
              {!customerEmail
                ? "(disabled: no email)"
                : !resendConfigured
                  ? "(disabled: Resend not configured)"
                  : "(enabled)"}
            </span>
          </label>
        </div>

        <div className="flex flex-wrap gap-2 pt-1">
          <button
            type="submit"
            disabled={sending}
            className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[#6A2CFF] hover:bg-[#5822db] disabled:opacity-50 text-xs font-bold text-white transition-all shadow-sm"
          >
            {sending ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
            <span>{sending ? "Sending..." : "Send Message"}</span>
          </button>

          {waHref && (
            <button
              type="button"
              onClick={handleOpenWhatsApp}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-xs font-bold text-white transition-colors"
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>Open WhatsApp</span>
            </button>
          )}

          {customerEmail && (
            <a
              href={`mailto:${customerEmail}?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(body)}`}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-zinc-100 dark:bg-white/10 hover:bg-zinc-200 text-xs font-semibold text-zinc-800 dark:text-zinc-200"
            >
              <Mail className="w-3.5 h-3.5 text-[#6A2CFF]" />
              <span>Mailto</span>
            </a>
          )}
        </div>
      </form>

      {/* Messages Sent History */}
      <div className="pt-3 border-t border-zinc-100 dark:border-white/5 space-y-2">
        <span className="text-[11px] font-mono font-bold uppercase text-zinc-500 flex items-center gap-1.5">
          <Clock className="w-3 h-3" /> Messages Sent ({messages.length})
        </span>
        {messages.length === 0 ? (
          <p className="text-[11px] text-zinc-400">No messages sent yet.</p>
        ) : (
          <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
            {messages.map((m) => (
              <div key={m.id} className="p-2.5 rounded-xl bg-zinc-50 dark:bg-white/5 border border-zinc-200/70 dark:border-white/10 text-[11px] space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono font-bold text-[#6A2CFF] uppercase">
                    {m.channels.join(" + ")} {m.status === "WHATSAPP_OPENED" ? "• WhatsApp opened" : ""}
                  </span>
                  <span className="font-mono text-[10px] text-zinc-400">
                    {new Date(m.createdAt).toLocaleString("en-IN", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })}
                  </span>
                </div>
                <p className="text-zinc-700 dark:text-zinc-300 whitespace-pre-wrap break-words">{m.body}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
