"use client";

import React, { useState } from "react";
import { AdminSidebar } from "./AdminSidebar";
import { AdminTopBar } from "./AdminTopBar";
import { AdminThemeProvider, useAdminTheme } from "./AdminThemeContext";

interface AdminShellClientProps {
  userName?: string | null;
  userRole?: string | null;
  children: React.ReactNode;
}

function AdminShellInner({
  userName,
  userRole,
  children,
}: AdminShellClientProps) {
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const { theme } = useAdminTheme();
  const isDark = theme === "dark";

  return (
    <div
      data-admin-root="true"
      data-theme={theme}
      className={`relative min-h-screen flex flex-col md:flex-row antialiased transition-colors duration-200 overflow-x-hidden ${
        isDark ? "bg-[#0B0813] text-[#F4F3F8]" : "bg-[#F0F4F8] text-slate-900"
      }`}
    >
      {/* Ambient background color depth behind the admin shell for liquid glass refraction & blur */}
      <div
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
        aria-hidden="true"
      >
        {isDark ? (
          <>
            {/* Ambient violet radial orb behind sidebar area */}
            <div className="absolute -top-24 -left-20 w-[420px] h-[420px] rounded-full bg-gradient-to-br from-[#7C3AED]/25 via-[#6A2CFF]/15 to-transparent blur-[80px]" />
            {/* Ambient indigo/electric glow lower on left */}
            <div className="absolute top-1/2 -left-24 -translate-y-1/2 w-[380px] h-[380px] rounded-full bg-gradient-to-tr from-[#6366F1]/18 via-[#8B5CF6]/12 to-transparent blur-[90px]" />
            {/* Ambient subtle lime rim highlight orb near bottom left */}
            <div className="absolute -bottom-24 left-16 w-[320px] h-[320px] rounded-full bg-gradient-to-t from-[#D9F99D]/8 via-[#7C3AED]/10 to-transparent blur-[70px]" />
            {/* Subtle top-right ambient depth */}
            <div className="absolute -top-32 right-1/4 w-[500px] h-[350px] rounded-full bg-[#7C3AED]/8 blur-[100px]" />
          </>
        ) : (
          <>
            {/* Ambient soft lavender radial orb behind sidebar area */}
            <div className="absolute -top-24 -left-20 w-[460px] h-[460px] rounded-full bg-gradient-to-br from-violet-300/25 via-purple-200/20 to-transparent blur-[90px]" />
            {/* Ambient soft sky blue / indigo glow lower on left */}
            <div className="absolute top-1/2 -left-24 -translate-y-1/2 w-[400px] h-[400px] rounded-full bg-gradient-to-tr from-sky-200/25 via-indigo-200/20 to-transparent blur-[100px]" />
            {/* Ambient soft mint/violet rim near bottom */}
            <div className="absolute -bottom-24 left-16 w-[360px] h-[360px] rounded-full bg-gradient-to-t from-emerald-100/30 via-violet-200/20 to-transparent blur-[80px]" />
            {/* Subtle top-right ambient depth */}
            <div className="absolute -top-32 right-1/4 w-[550px] h-[380px] rounded-full bg-purple-200/25 blur-[110px]" />
          </>
        )}
      </div>

      {/* Floating rounded liquid glass sidebar */}
      <div className="relative z-40 md:z-20 shrink-0">
        <AdminSidebar
          userRole={userRole}
          isOpenMobile={mobileDrawerOpen}
          onCloseMobile={() => setMobileDrawerOpen(false)}
        />
      </div>

      {/* Main Workspace */}
      <div className="relative z-10 flex-1 flex flex-col min-w-0 min-h-screen overflow-x-hidden">
        {/* Floating rounded frosted ink top bar */}
        <AdminTopBar
          userName={userName}
          userRole={userRole}
          onOpenMobileMenu={() => setMobileDrawerOpen(true)}
        />

        {/* Content surface: Adapts to Light Frosted Glass or Dark Obsidian Glass */}
        <main
          className={`flex-1 m-2 sm:m-4 p-4 sm:p-8 rounded-3xl border shadow-xl overflow-y-auto min-h-[calc(100vh-120px)] transition-colors duration-200 ${
            isDark
              ? "bg-[#13111C]/75 backdrop-blur-2xl border-white/10 text-[#F4F3F8] shadow-2xl"
              : "bg-white/70 backdrop-blur-2xl border-white/80 text-slate-900 shadow-[0_8px_32px_rgba(148,163,184,0.12)]"
          }`}
        >
          {children}
        </main>
      </div>
    </div>
  );
}

        export function AdminShellClient(props: AdminShellClientProps) {
  return (
        <AdminThemeProvider>
          <AdminShellInner {...props} />
        </AdminThemeProvider>
        );
}
