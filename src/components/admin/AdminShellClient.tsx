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
        isDark ? "bg-[#0A0713] text-[#F4F3F8]" : "bg-[#F3F5FA] text-[#15101F]"
      }`}
    >
      {/* Ambient background color depth behind the admin shell for liquid glass refraction & blur */}
      <div
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
        aria-hidden="true"
      >
        {isDark ? (
          <>
            {/* Dark Mode: Vibrant atmospheric purple, indigo, lime & coral depth */}
            <div className="absolute -top-24 -left-20 w-[460px] h-[460px] rounded-full bg-gradient-to-br from-[#7C3AED]/28 via-[#6A2CFF]/18 to-transparent blur-[90px]" />
            <div className="absolute top-1/2 -left-24 -translate-y-1/2 w-[420px] h-[420px] rounded-full bg-gradient-to-tr from-[#6366F1]/22 via-[#8B5CF6]/14 to-transparent blur-[100px]" />
            <div className="absolute -bottom-24 left-16 w-[340px] h-[340px] rounded-full bg-gradient-to-t from-[#D9F99D]/10 via-[#7C3AED]/12 to-transparent blur-[80px]" />
            <div className="absolute -top-28 right-1/4 w-[520px] h-[380px] rounded-full bg-[#7C3AED]/14 blur-[110px]" />
            <div className="absolute top-1/3 -right-20 w-[380px] h-[380px] rounded-full bg-gradient-to-bl from-[#FF5E3A]/10 via-[#7C3AED]/8 to-transparent blur-[120px]" />
          </>
        ) : (
          <>
            {/* Light Mode: Elegant soft pastel depth with subtle luminous violet & sky glows */}
            <div className="absolute -top-24 -left-20 w-[460px] h-[460px] rounded-full bg-gradient-to-br from-[#7C3AED]/10 via-[#60A5FA]/10 to-transparent blur-[100px]" />
            <div className="absolute top-1/2 -left-24 -translate-y-1/2 w-[420px] h-[420px] rounded-full bg-gradient-to-tr from-[#818CF8]/10 via-[#C084FC]/8 to-transparent blur-[110px]" />
            <div className="absolute -bottom-24 left-16 w-[340px] h-[340px] rounded-full bg-gradient-to-t from-[#6A2CFF]/8 via-transparent to-transparent blur-[90px]" />
            <div className="absolute -top-28 right-1/4 w-[520px] h-[380px] rounded-full bg-[#60A5FA]/8 blur-[110px]" />
            <div className="absolute top-1/3 -right-20 w-[380px] h-[380px] rounded-full bg-gradient-to-bl from-[#F43F5E]/6 via-[#7C3AED]/6 to-transparent blur-[120px]" />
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
        {/* Floating rounded frosted top bar */}
        <AdminTopBar
          userName={userName}
          userRole={userRole}
          onOpenMobileMenu={() => setMobileDrawerOpen(true)}
        />

        {/* Content surface: Frosted liquid glass card */}
        <main
          className={`flex-1 m-2 sm:m-4 p-4 sm:p-8 rounded-3xl border shadow-xl overflow-y-auto min-h-[calc(100vh-120px)] transition-all duration-200 ${
            isDark
              ? "bg-[#100C1B]/60 backdrop-blur-2xl border-white/[0.08] text-[#F4F3F8] shadow-black/40 ring-1 ring-inset ring-white/[0.03]"
              : "bg-white/75 backdrop-blur-2xl border-black/[0.06] text-[#15101F] shadow-[0_8px_30px_rgb(0,0,0,0.04)] ring-1 ring-inset ring-white/80"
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
