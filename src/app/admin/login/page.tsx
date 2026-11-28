"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Logo } from "@/components/layout/Logo";
import { ShieldCheck, Lock, Mail, Eye, EyeOff, AlertCircle, ArrowRight } from "lucide-react";

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/admin/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Invalid email or password.");
        setLoading(false);
        return;
      }

      // Direct login: Redirect directly to admin panel
      router.push(data.homeScreen || "/admin");
      router.refresh();
    } catch {
      setError("Unable to connect to authentication service. Please retry.");
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#15101F] flex items-center justify-center p-4 sm:p-6 text-white selection:bg-[#6A2CFF] selection:text-white">
      {/* Background ambient mesh */}
      <div className="fixed inset-0 pointer-events-none opacity-40">
        <div className="absolute top-1/4 left-1/3 w-96 h-96 bg-[#6A2CFF]/20 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 right-1/3 w-80 h-80 bg-[#CDB8FF]/10 rounded-full blur-3xl" />
      </div>

      <div className="relative w-full max-w-md">
        {/* Header branding */}
            <div className="text-center mb-8 flex flex-col items-center">
              <Logo href="/admin" variant="admin" size="xl" showSubtitle subtitle="CONTROL ROOM" className="mb-3" />
              <h1 className="font-sans font-bold text-xl sm:text-2xl tracking-tight text-[#FAF7F2] mt-2">
                Admin Atelier Sign In
              </h1>
              <p className="mt-2 text-xs font-sans uppercase tracking-wider text-[#DDD4E6]/70 font-medium">
                India Atelier Control Room
              </p>
            </div>

            {/* Card Surface */}
            <div className="bg-[#1C1628] border border-white/10 rounded-3xl p-6 sm:p-8 shadow-2xl backdrop-blur-md">
              <form onSubmit={handleLogin} className="space-y-5">
                <div>
                  <label htmlFor="email" className="block text-xs font-mono uppercase tracking-wider text-[#DDD4E6] mb-2">
                    Staff Email
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#9F8CB8]" />
                    <input
                      id="email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="staff@purplefriday.in"
                      className="w-full bg-[#15101F] border border-white/15 rounded-xl pl-10 pr-4 py-3 text-sm text-white placeholder-white/30 focus:outline-none focus:border-[#6A2CFF] focus:ring-2 focus:ring-[#6A2CFF]/30 transition-all font-sans"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="password" className="block text-xs font-mono uppercase tracking-wider text-[#DDD4E6] mb-2">
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#9F8CB8]" />
                    <input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••••••"
                      className="w-full bg-[#15101F] border border-white/15 rounded-xl pl-10 pr-10 py-3 text-sm text-white placeholder-white/30 focus:outline-none focus:border-[#6A2CFF] focus:ring-2 focus:ring-[#6A2CFF]/30 transition-all font-sans"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-white/40 hover:text-white p-1"
                      aria-label={showPassword ? "Hide password" : "Show password"}
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {error && (
                  <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-200 text-xs leading-relaxed">
                    <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                    <span>{error}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3.5 px-4 bg-[#6A2CFF] hover:bg-[#5820DC] text-white font-sans text-xs uppercase tracking-wider font-semibold rounded-xl flex items-center justify-center gap-2 shadow-lg shadow-[#6A2CFF]/20 active:translate-y-0.5 transition-all disabled:opacity-50"
                >
                  <span>{loading ? "Authenticating..." : "Sign In to Admin"}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>

              <div className="mt-6 pt-6 border-t border-white/10 text-center">
                <span className="text-[11px] font-mono text-[#DDD4E6]/60">
                  Session expires in 8 hours • 30-min idle timeout
                </span>
              </div>
            </div>
        </div>
      </div>
      );
}
