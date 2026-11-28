"use client";

import React, { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ADMIN_NAVIGATION } from "@/lib/admin/navigation";
import { useAdminTheme } from "./AdminThemeContext";
import { Logo } from "@/components/layout/Logo";
import { X, ArrowUpRight } from "lucide-react";

interface AdminSidebarProps {
  userRole?: string | null;
  isOpenMobile?: boolean;
  onCloseMobile?: () => void;
}

export function AdminSidebar({
  isOpenMobile = false,
  onCloseMobile,
}: AdminSidebarProps) {
  const pathname = usePathname();
  const { theme, transparentSidebar } = useAdminTheme();
  const isDark = theme === "dark";
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Lock body scroll when mobile drawer is open to prevent background bleed-through
  useEffect(() => {
    if (isOpenMobile) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpenMobile]);

  const sidebarContent = (
    <div className="flex flex-col h-full justify-between">
      {/* Brand & Store Header */}
      <div className="flex flex-col flex-1 min-h-0 space-y-4">
        <div className="flex items-center justify-between shrink-0 pt-1 pb-0.5">
          <Logo href="/admin" variant="admin" size="md" showSubtitle subtitle="ADMIN" />
          {onCloseMobile && (
            <button
              onClick={onCloseMobile}
              className={`md:hidden p-1.5 rounded-xl transition-colors ${isDark
                  ? "text-white/50 hover:text-white hover:bg-white/10"
                  : "text-slate-400 hover:text-slate-900 hover:bg-slate-100"
                }`}
              aria-label="Close sidebar"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

          <div
            className={`text-xs font-sans font-medium pb-3 border-b flex items-center justify-between shrink-0 ${isDark ? "text-[#9E98B3] border-white/10" : "text-slate-500 border-slate-200/80"
              }`}
          >
            <span>Admin Portal</span>
            <span className={isDark ? "text-[#D9F99D] font-semibold" : "text-violet font-semibold"}>
              Store Management
            </span>
          </div>

          {/* Grouped Navigation: The single scrolling container in sidebar */}
          <nav className="flex-1 min-h-0 space-y-5 overflow-y-auto pr-1.5 admin-sidebar-scroll">
            {ADMIN_NAVIGATION.map((section) => {
              return (
                <div key={section.id} className="space-y-1.5">
                    <div
                      className={`px-3 text-[11px] font-sans uppercase tracking-wider font-bold ${isDark ? "text-[#9E98B3]" : "text-slate-400"
                        }`}
                    >
                      {section.label}
                    </div>
                    <div className="space-y-0.5">
                          {
                            section.items.map((item) => {
                              const Icon = item.icon;
                              const isActive =
                                item.href === "/admin"
                                  ? pathname === "/admin"
                                  : pathname.startsWith(item.href);

                    return (
                                      <Link
                                        key={item.id}
                                        href={item.href}
                                        onClick={onCloseMobile}
                                        className={`flex items-center justify-between px-3.5 py-2 rounded-2xl text-[13px] font-sans transition-all duration-200 ${isActive
                                            ? isDark
                                              ? "bg-[#7C3AED] text-white font-semibold shadow-md shadow-[#7C3AED]/30 translate-x-1"
                                              : "bg-white text-violet font-semibold shadow-sm border border-slate-200/80 translate-x-1"
                                            : isDark
                                              ? "text-[#F4F3F8]/80 hover:text-white hover:bg-white/5 font-medium"
                                              : "text-slate-600 hover:text-slate-900 hover:bg-white/60 font-medium"
                                          }`}
                                      >
                                        <div className="flex items-center gap-3">
                                          <Icon
                                            className={`w-4 h-4 transition-colors shrink-0 ${isActive
                                                ? isDark
                                                  ? "text-white"
                                                  : "text-violet"
                                                : isDark
                                                  ? "text-[#CDB8FF]"
                                                  : "text-slate-400 group-hover:text-violet"
                                              }`}
                          />
                                          <span className="truncate">{item.label}</span>
                                        </div>
                                        {item.badgeCount !== undefined && item.badgeCount > 0 && (
                                          <span
                                            className={`px-2 py-0.5 rounded-full text-[11px] font-sans font-bold ${isActive
                                                ? isDark
                                                  ? "bg-white text-[#7C3AED]"
                                                  : "bg-violet text-white"
                                                : isDark
                                                  ? "bg-[#7C3AED] text-white"
                                                  : "bg-violet/10 text-violet"
                                              }`}
                                          >
                                            {item.badgeCount}
                                          </span>
                                        )}
                                      </Link>
                                    );
                            })
                          }
                </div>
                  </div>
                  );
          })}
                </nav>
      </div>

        {/* Pinned Bottom Block */}
          <div
            className={`pt-4 border-t space-y-3 shrink-0 ${isDark ? "border-white/10" : "border-slate-200/80"
              }`}
          >
            <Link
              href="/"
              target="_blank"
              className={`flex items-center justify-between px-3.5 py-2 rounded-xl text-xs font-sans font-medium transition-colors ${isDark
                  ? "text-[#CDB8FF] hover:text-[#D9F99D] hover:bg-white/5"
                  : "text-violet hover:text-violet-hover hover:bg-white/60"
                }`}
            >
              <span>View Public Store</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
        );

        const mobileDrawer =
        isOpenMobile && mounted
        ? createPortal(
              < div
            className={`fixed inset-0 z-[9999] md:hidden backdrop-blur-md animate-in fade-in duration-200 ${isDark ? "bg-[#0B0813]/80" : "bg-slate-900/30"
              }`}
        onClick={onCloseMobile}
        role="dialog"
        aria-modal="true"
        aria-label="Navigation sidebar"
          >
        <div
          className={`fixed inset-y-0 left-0 z-[10000] w-72 max-w-[85vw] h-[100dvh] p-6 shadow-2xl overflow-hidden animate-in slide-in-from-left duration-200 ${isDark ? "text-white" : "text-slate-800"
            } ${transparentSidebar ? "admin-sidebar-liquid-glass" : "admin-sidebar-solid"}`}
          onClick={(e) => e.stopPropagation()}
        >
          {sidebarContent}
        </div>
      </div>,
      document.body
      )
      : null;

        return (
        <>
          {/* Desktop Floating Rounded Sidebar - 100dvh with single scrolling nav */}
          <aside
            className={`hidden md:flex flex-col w-64 lg:w-72 shrink-0 m-4 p-5 rounded-3xl transition-all duration-300 sticky top-4 h-[calc(100vh-2rem)] max-h-[calc(100dvh-2rem)] overflow-hidden z-30 ${isDark ? "text-white" : "text-slate-800"
              } ${transparentSidebar ? "admin-sidebar-liquid-glass" : "admin-sidebar-solid"}`}
          >
            {sidebarContent}
          </aside>

        {/* Mobile / Tablet Drawer Portal */}
        {mobileDrawer}
      </>
      );
}
