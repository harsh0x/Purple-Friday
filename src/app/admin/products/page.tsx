"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  Package,
  Plus,
  Search,
  CheckCircle2,
  Copy,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
  Trash2,
  Clock,
  Archive,
  Layers,
} from "lucide-react";
import { toast } from "sonner";
import { ProductData } from "@/server/products/product-service";
import { formatINR } from "@/lib/utils";
import { useAdminTheme } from "@/components/admin/AdminThemeContext";

export default function AdminProductsPage() {
  const { theme } = useAdminTheme();
  const isDark = theme === "dark";
  const [products, setProducts] = useState<ProductData[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  // Filters & Sorting
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [audience, setAudience] = useState("ALL");
  const [status, setStatus] = useState("ALL");
  const [sort, setSort] = useState("updatedAt_desc");

  // Selection for bulk actions
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkProcessing, setBulkProcessing] = useState(false);

  // Load products
  const loadProducts = useCallback(async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      params.set("page", page.toString());
      params.set("limit", "15");
      if (search) params.set("search", search);
      if (category !== "all") params.set("category", category);
      if (audience !== "ALL") params.set("audience", audience);
      if (status !== "ALL") params.set("status", status);
      if (sort) params.set("sort", sort);
      params.set("includeArchived", "true");

      const res = await fetch(`/api/admin/products?${params.toString()}`);
      const data = await res.json();
      if (data.products) {
        setProducts(data.products);
        setTotal(data.total || 0);
        setTotalPages(data.totalPages || 1);
      }
    } catch {
      toast.error("Failed to load products");
    } finally {
      setLoading(false);
    }
  }, [page, search, category, audience, status, sort]);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  // Handle single item deletion or archive
  const handleArchiveOrDelete = async (id: string, name: string) => {
    if (!confirm(`Are you sure you want to archive or delete "${name}"?`)) return;

    try {
      const res = await fetch(`/api/admin/products?id=${id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (data.success) {
        toast.success(data.message || "Product updated successfully");
        loadProducts();
      } else {
        toast.error(data.error || "Failed to remove product");
      }
    } catch {
      toast.error("Network error while removing product");
    }
  };

  // Handle product duplication
  const handleDuplicate = async (id: string, name: string) => {
    try {
      toast.loading(`Duplicating "${name}"...`, { id: "dup-toast" });
      const res = await fetch("/api/admin/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "duplicate", id }),
      });
      const data = await res.json();
      if (data.success) {
        toast.success(`Created draft copy: "${data.product.name}"`, { id: "dup-toast" });
        loadProducts();
      } else {
        toast.error(data.error || "Failed to duplicate product", { id: "dup-toast" });
      }
    } catch {
      toast.error("Network error while duplicating product", { id: "dup-toast" });
    }
  };

  // Selection Helpers
  const toggleSelectAll = () => {
    if (selectedIds.length === products.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(products.map((p) => p.id));
    }
  };

  const toggleSelectOne = (id: string) => {
    if (selectedIds.includes(id)) {
      setSelectedIds(selectedIds.filter((item) => item !== id));
    } else {
      setSelectedIds([...selectedIds, id]);
    }
  };

  // Bulk Status Update (Active or Archived)
  const handleBulkStatus = async (newStatus: "ACTIVE" | "ARCHIVED") => {
    if (selectedIds.length === 0) return;
    try {
      setBulkProcessing(true);
      const res = await fetch("/api/admin/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "bulk_status",
          ids: selectedIds,
          status: newStatus,
        }),
      });
      const data = await res.json();
      if (data.success) {
        toast.success(`Updated ${data.updatedCount} products to ${newStatus}`);
        setSelectedIds([]);
        loadProducts();
      } else {
        toast.error(data.error || "Failed bulk update");
      }
    } catch {
      toast.error("Network error during bulk update");
    } finally {
      setBulkProcessing(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div
        className={`flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b ${
          isDark ? "border-white/[0.08]" : "border-black/[0.06]"
        }`}
      >
        <div>
          <div className="flex items-center gap-2">
            <span
              className={`p-2 rounded-xl ${
                isDark ? "bg-[#7C3AED]/20 text-[#CDB8FF]" : "bg-violet/10 text-violet"
              }`}
            >
              <Package className="w-5 h-5" />
            </span>
            <h1
              className={`font-display font-bold text-2xl tracking-tight ${
                isDark ? "text-white" : "text-[#15101F]"
              }`}
            >
              Catalogue & Products
            </h1>
          </div>
          <p
            className={`text-xs font-mono mt-1 ${
              isDark ? "text-white/60" : "text-[#15101F]/60"
            }`}
          >
            Single authoritative source of truth for products, pricing slabs, colours, and images
          </p>
        </div>

        <div className="flex items-center gap-2.5 self-start sm:self-auto">
          <Link
            href="/admin/categories"
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 border text-xs font-mono rounded-xl transition-colors ${
              isDark
                ? "border-white/10 text-white/80 hover:bg-white/10"
                : "border-black/15 text-[#15101F]/80 hover:bg-black/5"
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            Categories
          </Link>
          <Link
            href="/admin/products/new"
            className="inline-flex items-center gap-2 px-4 py-2 bg-violet text-white text-xs font-mono font-medium rounded-xl hover:bg-violet-hover transition-colors shadow-sm"
          >
            <Plus className="w-4 h-4" />
            Add New Product
          </Link>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div
        className={`admin-glass-tile p-4 rounded-3xl flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between ${
          isDark ? "text-white" : "text-[#15101F]"
        }`}
      >
        <div className="relative flex-1">
          <Search
            className={`w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 ${
              isDark ? "text-white/40" : "text-[#15101F]/40"
            }`}
          />
          <input
            type="text"
            placeholder="Search by name, slug, or category..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className={`w-full pl-9 pr-4 py-2 border rounded-xl text-xs font-mono transition-all focus:outline-none ${
              isDark
                ? "bg-white/[0.05] border-white/10 text-white placeholder:text-white/40 focus:border-[#7C3AED]"
                : "bg-black/[0.03] border-black/10 text-[#15101F] placeholder:text-[#15101F]/40 focus:border-violet"
            }`}
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Category Filter */}
          <select
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              setPage(1);
            }}
            className={`px-3 py-2 border rounded-xl text-xs font-mono focus:outline-none ${
              isDark
                ? "bg-[#191426] border-white/10 text-white focus:border-[#7C3AED]"
                : "bg-white border-black/10 text-[#15101F] focus:border-violet"
            }`}
          >
            <option value="all">All Categories</option>
            <option value="magnetic-badges">Magnetic Badges</option>
            <option value="t-shirts">T-Shirts</option>
            <option value="polo-shirts">Polo Shirts</option>
            <option value="hoodies">Hoodies</option>
            <option value="caps">Caps</option>
            <option value="corporate-gifts">Corporate Gifts</option>
          </select>

          {/* Status Filter */}
          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            className={`px-3 py-2 border rounded-xl text-xs font-mono focus:outline-none ${
              isDark
                ? "bg-[#191426] border-white/10 text-white focus:border-[#7C3AED]"
                : "bg-white border-black/10 text-[#15101F] focus:border-violet"
            }`}
          >
            <option value="ALL">All Statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="DRAFT">Draft</option>
            <option value="ARCHIVED">Archived</option>
          </select>

          {/* Audience Filter */}
          <select
            value={audience}
            onChange={(e) => {
              setAudience(e.target.value);
              setPage(1);
            }}
            className={`px-3 py-2 border rounded-xl text-xs font-mono focus:outline-none ${
              isDark
                ? "bg-[#191426] border-white/10 text-white focus:border-[#7C3AED]"
                : "bg-white border-black/10 text-[#15101F] focus:border-violet"
            }`}
          >
            <option value="ALL">All Audiences</option>
            <option value="TEAM">Team / Internal</option>
            <option value="GIFTING">Corporate Gifting</option>
            <option value="BOTH">Universal (Both)</option>
          </select>

          {/* Sort Filter */}
          <select
            value={sort}
            onChange={(e) => {
              setSort(e.target.value);
              setPage(1);
            }}
            className={`px-3 py-2 border rounded-xl text-xs font-mono focus:outline-none ${
              isDark
                ? "bg-[#191426] border-white/10 text-white focus:border-[#7C3AED]"
                : "bg-white border-black/10 text-[#15101F] focus:border-violet"
            }`}
          >
            <option value="updatedAt_desc">Newest First</option>
            <option value="name_asc">Name (A-Z)</option>
            <option value="name_desc">Name (Z-A)</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="stock_asc">Stock: Low to High</option>
          </select>
        </div>
      </div>

      {/* Bulk Actions Banner (appears when items selected) */}
      {selectedIds.length > 0 && (
        <div
          className={`border p-3 rounded-2xl flex items-center justify-between text-xs font-mono ${
            isDark
              ? "bg-[#7C3AED]/15 border-[#7C3AED]/30 text-white"
              : "bg-violet/10 border-violet/20 text-[#15101F]"
          }`}
        >
          <div className="flex items-center gap-2 font-medium">
            <span>{selectedIds.length} product(s) selected</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => handleBulkStatus("ACTIVE")}
              disabled={bulkProcessing}
              className="px-3 py-1.5 bg-emerald-600 text-white rounded-xl hover:bg-emerald-700 disabled:opacity-50 transition-colors"
            >
              Bulk Activate
            </button>
            <button
              onClick={() => handleBulkStatus("ARCHIVED")}
              disabled={bulkProcessing}
              className="px-3 py-1.5 bg-slate-700 text-white rounded-xl hover:bg-slate-800 disabled:opacity-50 transition-colors"
            >
              Bulk Archive
            </button>
            <button
              onClick={() => setSelectedIds([])}
              className={`px-2 py-1 transition-colors ${
                isDark ? "text-white/60 hover:text-white" : "text-[#15101F]/60 hover:text-[#15101F]"
              }`}
            >
              Deselect All
            </button>
          </div>
        </div>
      )}

      {/* Product List Table */}
      <div
        className={`admin-glass-tile rounded-3xl overflow-hidden ${
          isDark ? "text-white" : "text-[#15101F]"
        }`}
      >
        {loading ? (
          <div
            className={`p-12 text-center text-xs font-mono ${
              isDark ? "text-white/40" : "text-[#15101F]/40"
            }`}
          >
            Loading products...
          </div>
        ) : products.length === 0 ? (
          <div className="p-12 text-center">
            <Package
              className={`w-8 h-8 mx-auto mb-2 ${
                isDark ? "text-white/30" : "text-[#15101F]/30"
              }`}
            />
            <p className={`text-sm font-medium ${isDark ? "text-white" : "text-[#15101F]"}`}>
              No products found
            </p>
            <p
              className={`text-xs font-mono mt-1 ${
                isDark ? "text-white/50" : "text-[#15101F]/50"
              }`}
            >
              Try adjusting your search terms or filters
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr
                  className={`border-b text-[11px] font-mono uppercase tracking-wider ${
                    isDark
                      ? "border-white/[0.08] bg-white/[0.03] text-white/60"
                      : "border-black/[0.06] bg-black/[0.02] text-[#15101F]/65"
                  }`}
                >
                  <th className="py-3.5 px-4 w-10 text-center">
                    <input
                      type="checkbox"
                      checked={selectedIds.length === products.length && products.length > 0}
                      onChange={toggleSelectAll}
                      className="rounded border-violet text-violet focus:ring-violet"
                    />
                  </th>
                  <th className="py-3.5 px-4 w-14">Image</th>
                  <th className="py-3.5 px-4">Product Name & Slug</th>
                  <th className="py-3.5 px-4">Category</th>
                  <th className="py-3.5 px-4 text-center">Status</th>
                  <th className="py-3.5 px-4 text-right">Price From</th>
                  <th className="py-3.5 px-4 text-center">Stock</th>
                  <th className="py-3.5 px-4 text-right hidden lg:table-cell">Updated</th>
                  <th className="py-3.5 px-4 w-44 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="text-xs">
                {products.map((p) => {
                  const lowestPrice =
                    p.priceTiers && p.priceTiers.length > 0
                      ? Math.min(...p.priceTiers.map((t) => t.unitPrice))
                      : p.basePrice;

                  const isSelected = selectedIds.includes(p.id);

                  return (
                    <tr
                      key={p.id}
                      className={`transition-colors ${
                        isDark
                          ? "border-b border-white/[0.04] hover:bg-white/[0.03]"
                          : "border-b border-black/[0.04] hover:bg-black/[0.02]"
                      } ${isSelected ? (isDark ? "bg-[#7C3AED]/10" : "bg-violet/5") : ""}`}
                    >
                      {/* Checkbox */}
                      <td className="py-3.5 px-4 text-center">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleSelectOne(p.id)}
                          className="rounded border-violet text-violet focus:ring-violet"
                        />
                      </td>

                      {/* Image Thumbnail */}
                      <td className="py-3.5 px-4">
                        <div
                          className={`w-10 h-10 rounded-xl border overflow-hidden flex items-center justify-center ${
                            isDark
                              ? "bg-white/[0.04] border-white/10"
                              : "bg-black/[0.03] border-black/[0.08]"
                          }`}
                        >
                          {p.images && p.images[0] ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={p.images[0].url}
                              alt={p.name}
                              className="w-full h-full object-cover"
                              onError={(e) => {
                                (e.target as HTMLElement).style.display = "none";
                              }}
                            />
                          ) : (
                            <Package
                              className={`w-4 h-4 ${
                                isDark ? "text-white/30" : "text-[#15101F]/30"
                              }`}
                            />
                          )}
                        </div>
                      </td>

                      {/* Name & Slug */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-1.5">
                          <Link
                            href={`/admin/products/${p.slug}`}
                            className={`font-medium transition-colors text-sm ${
                              isDark
                                ? "text-white hover:text-[#CDB8FF]"
                                : "text-[#15101F] hover:text-violet"
                            }`}
                          >
                            {p.name}
                          </Link>
                          {p.isBestSeller && (
                            <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-amber-500/15 text-amber-500 dark:text-amber-300 border border-amber-500/25">
                              Best Seller
                            </span>
                          )}
                        </div>
                        <div
                          className={`font-mono text-[11px] ${
                            isDark ? "text-white/50" : "text-[#15101F]/50"
                          }`}
                        >
                          /{p.slug}
                        </div>
                      </td>

                      {/* Category */}
                      <td className="py-3.5 px-4">
                        <span
                          className={`font-mono text-[11px] capitalize px-2 py-0.5 rounded-lg border ${
                            isDark
                              ? "text-white/80 bg-white/[0.06] border-white/10"
                              : "text-[#15101F]/80 bg-black/[0.04] border-black/[0.08]"
                          }`}
                        >
                          {p.categorySlug.replace(/-/g, " ")}
                        </span>
                      </td>

                      {/* Status Badge */}
                      <td className="py-3.5 px-4 text-center">
                        {p.status === "ACTIVE" && !p.archived ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-mono bg-emerald-500/15 text-emerald-500 dark:text-emerald-400 border border-emerald-500/25">
                            <CheckCircle2 className="w-3 h-3" />
                            Active
                          </span>
                        ) : p.status === "DRAFT" ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-mono bg-amber-500/15 text-amber-500 dark:text-amber-300 border border-amber-500/25">
                            <Clock className="w-3 h-3" />
                            Draft
                          </span>
                        ) : (
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-mono border ${
                              isDark
                                ? "bg-white/10 text-white/60 border-white/10"
                                : "bg-black/5 text-[#15101F]/60 border-black/10"
                            }`}
                          >
                            <Archive className="w-3 h-3" />
                            Archived
                          </span>
                        )}
                      </td>

                      {/* Price From */}
                      <td
                        className={`py-3.5 px-4 text-right font-mono font-medium ${
                          isDark ? "text-white" : "text-[#15101F]"
                        }`}
                      >
                        {formatINR(lowestPrice)}
                      </td>

                      {/* Stock */}
                      <td className="py-3.5 px-4 text-center">
                        {p.stock === null ? (
                          <span
                            className={`text-[11px] font-mono px-2 py-0.5 rounded-lg border ${
                              isDark
                                ? "text-white/70 bg-white/[0.06] border-white/10"
                                : "text-[#15101F]/70 bg-black/[0.04] border-black/[0.08]"
                            }`}
                          >
                            Unlimited
                          </span>
                        ) : p.stock === 0 ? (
                          <span className="text-[11px] font-mono text-rose-500 bg-rose-500/10 px-2 py-0.5 rounded-lg border border-rose-500/20 font-bold">
                            Out of stock
                          </span>
                        ) : (
                          <span
                            className={`text-[11px] font-mono font-bold ${
                              isDark ? "text-white" : "text-[#15101F]"
                            }`}
                          >
                            {p.stock}
                          </span>
                        )}
                      </td>

                      {/* Updated Date */}
                      <td
                        className={`py-3.5 px-4 text-right font-mono text-[11px] hidden lg:table-cell ${
                          isDark ? "text-white/50" : "text-[#15101F]/50"
                        }`}
                      >
                        {new Date(p.updatedAt).toLocaleDateString("en-IN", {
                          day: "numeric",
                          month: "short",
                        })}
                      </td>

                      {/* Row Actions */}
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <Link
                            href={`/admin/products/${p.slug}`}
                            title="Edit Product"
                            className={`p-1.5 rounded-xl border transition-colors text-xs font-mono ${
                              isDark
                                ? "border-white/10 text-white/70 hover:text-white hover:bg-white/10"
                                : "border-black/10 text-[#15101F]/70 hover:text-violet hover:bg-black/5"
                            }`}
                          >
                            Edit
                          </Link>
                          <button
                            onClick={() => handleDuplicate(p.id, p.name)}
                            title="Duplicate Product"
                            className={`p-1.5 rounded-xl border transition-colors ${
                              isDark
                                ? "border-white/10 text-white/70 hover:text-white hover:bg-white/10"
                                : "border-black/10 text-[#15101F]/70 hover:text-[#15101F] hover:bg-black/5"
                            }`}
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                          <Link
                            href={`/product/${p.slug}`}
                            target="_blank"
                            title="View on Store"
                            className={`p-1.5 rounded-xl border transition-colors ${
                              isDark
                                ? "border-white/10 text-white/70 hover:text-white hover:bg-white/10"
                                : "border-black/10 text-[#15101F]/70 hover:text-[#15101F] hover:bg-black/5"
                            }`}
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </Link>
                          <button
                            onClick={() => handleArchiveOrDelete(p.id, p.name)}
                            title={p.archived ? "Restore / Delete" : "Archive Product"}
                            className="p-1.5 rounded-xl border border-rose-500/20 text-rose-500 hover:bg-rose-500/10 transition-colors"
                          >
                            {p.archived ? (
                              <Trash2 className="w-3.5 h-3.5" />
                            ) : (
                              <Archive className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Server Pagination Controls */}
        <div
          className={`p-4 border-t flex items-center justify-between text-xs font-mono ${
            isDark
              ? "border-white/[0.08] bg-white/[0.02] text-white/60"
              : "border-black/[0.06] bg-black/[0.01] text-[#15101F]/65"
          }`}
        >
          <div>
            Showing {(page - 1) * 15 + 1} to {Math.min(page * 15, total)} of {total} products
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1}
              className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border transition-colors disabled:opacity-30 ${
                isDark
                  ? "border-white/10 bg-white/[0.04] text-white hover:bg-white/10"
                  : "border-black/15 bg-white text-[#15101F] hover:bg-black/5"
              }`}
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              Prev
            </button>
            <span className={`font-bold ${isDark ? "text-white" : "text-[#15101F]"}`}>
              Page {page} of {totalPages}
            </span>
            <button
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page >= totalPages}
              className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border transition-colors disabled:opacity-30 ${
                isDark
                  ? "border-white/10 bg-white/[0.04] text-white hover:bg-white/10"
                  : "border-black/15 bg-white text-[#15101F] hover:bg-black/5"
              }`}
            >
              Next
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
                                        </div>
                                        );
}
