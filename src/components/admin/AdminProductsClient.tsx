"use client";

import { useMemo, useState } from "react";
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  Eye,
  EyeOff,
  Upload,
  X,
  FolderPlus,
} from "lucide-react";
import Image from "next/image";
import { toast } from "sonner";
import { formatINR } from "@/lib/format";

const FALLBACK_IMG =
  "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=400&q=75";

export interface AdminCategoryItem {
  id: string;
  name: string;
  slug: string;
  subcategories: { id: string; name: string; slug: string }[];
}

export interface AdminBrandItem {
  id: string;
  name: string;
  slug: string;
}

export interface AdminProductVariant {
  id?: string;
  label: string;
  sku: string;
  sellingPrice: string;
  originalPrice: string;
  stockQuantity: number;
  attributes?: { size?: string; color?: string } | null;
}

export interface AdminProductRow {
  id: string;
  name: string;
  slug: string;
  sku: string;
  shortDescription: string | null;
  description: string;
  sellingPrice: string;
  originalPrice: string;
  stockQuantity: number;
  status: "DRAFT" | "PUBLISHED" | "ARCHIVED";
  isFeatured: boolean;
  isBestSeller: boolean;
  isNewArrival: boolean;
  category: { id: string; name: string; slug: string };
  subcategory: { id: string; name: string; slug: string } | null;
  brand: { id: string; name: string; slug: string };
  images: { id: string; url: string; isPrimary: boolean }[];
  variants: AdminProductVariant[];
  createdAt: string;
}

interface VariantDraft {
  id?: string;
  label: string;
  sku: string;
  sellingPriceRupees: number;
  originalPriceRupees: number;
  stockQuantity: number;
  size: string;
  color: string;
}

const PAGE_SIZE = 10;

export function AdminProductsClient({
  initialProducts,
  initialCategories,
  brands,
}: {
  initialProducts: AdminProductRow[];
  initialCategories: AdminCategoryItem[];
  brands: AdminBrandItem[];
}) {
  const [products, setProducts] = useState<AdminProductRow[]>(initialProducts);
  const [categories, setCategories] = useState<AdminCategoryItem[]>(initialCategories);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [sortBy, setSortBy] = useState<"newest" | "price_asc" | "price_desc" | "name">("newest");
  const [page, setPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<AdminProductRow | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AdminProductRow | null>(null);
  const [catModalOpen, setCatModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  // Product form state
  const [name, setName] = useState("");
  const [sku, setSku] = useState("");
  const [categoryId, setCategoryId] = useState(categories[0]?.id ?? "");
  const [subcategoryId, setSubcategoryId] = useState("");
  const [brandId, setBrandId] = useState(brands[0]?.id ?? "");
  const [shortDescription, setShortDescription] = useState("");
  const [description, setDescription] = useState("");
  const [sellingPriceRupees, setSellingPriceRupees] = useState("");
  const [originalPriceRupees, setOriginalPriceRupees] = useState("");
  const [stockQuantity, setStockQuantity] = useState("0");
  const [status, setStatus] = useState<"DRAFT" | "PUBLISHED" | "ARCHIVED">("PUBLISHED");
  const [imageUrls, setImageUrls] = useState<string[]>([]);
  const [newImageUrl, setNewImageUrl] = useState("");
  const [variants, setVariants] = useState<VariantDraft[]>([]);

  // Category modal state
  const [catType, setCatType] = useState<"category" | "subcategory">("category");
  const [catName, setCatName] = useState("");
  const [parentCatId, setParentCatId] = useState(categories[0]?.id ?? "");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    let list = products.filter((p) => {
      if (categoryFilter !== "ALL" && p.category.id !== categoryFilter) return false;
      if (statusFilter !== "ALL" && p.status !== statusFilter) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.brand.name.toLowerCase().includes(q) ||
        p.category.name.toLowerCase().includes(q)
      );
    });
    if (sortBy === "price_asc") {
      list = [...list].sort((a, b) => Number(BigInt(a.sellingPrice) - BigInt(b.sellingPrice)));
    } else if (sortBy === "price_desc") {
      list = [...list].sort((a, b) => Number(BigInt(b.sellingPrice) - BigInt(a.sellingPrice)));
    } else if (sortBy === "name") {
      list = [...list].sort((a, b) => a.name.localeCompare(b.name));
    }
    return list;
  }, [products, search, categoryFilter, statusFilter, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const activeCategory = categories.find((c) => c.id === categoryId);

  const openCreate = () => {
    setEditing(null);
    setName("");
    setSku(`MA-${Date.now().toString(36).toUpperCase().slice(-6)}`);
    setCategoryId(categories[0]?.id ?? "");
    setSubcategoryId("");
    setBrandId(brands[0]?.id ?? "");
    setShortDescription("");
    setDescription("");
    setSellingPriceRupees("");
    setOriginalPriceRupees("");
    setStockQuantity("10");
    setStatus("PUBLISHED");
    setImageUrls([]);
    setNewImageUrl("");
    setVariants([]);
    setModalOpen(true);
  };

  const openEdit = (p: AdminProductRow) => {
    setEditing(p);
    setName(p.name);
    setSku(p.sku);
    setCategoryId(p.category.id);
    setSubcategoryId(p.subcategory?.id ?? "");
    setBrandId(p.brand.id);
    setShortDescription(p.shortDescription ?? "");
    setDescription(p.description);
    setSellingPriceRupees(String(Math.round(Number(p.sellingPrice) / 100)));
    setOriginalPriceRupees(String(Math.round(Number(p.originalPrice) / 100)));
    setStockQuantity(String(p.stockQuantity));
    setStatus(p.status);
    setImageUrls(p.images.map((i) => i.url));
    setNewImageUrl("");
    setVariants(
      p.variants.map((v) => ({
        id: v.id,
        label: v.label,
        sku: v.sku,
        sellingPriceRupees: Math.round(Number(v.sellingPrice) / 100),
        originalPriceRupees: Math.round(Number(v.originalPrice) / 100),
        stockQuantity: v.stockQuantity,
        size: (v.attributes?.size as string) || "",
        color: (v.attributes?.color as string) || "",
      }))
    );
    setModalOpen(true);
  };

  const handleImageUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploading(true);
    try {
      for (const file of Array.from(files)) {
        const fd = new FormData();
        fd.append("file", file);
        fd.append("bucket", "product-images");
        const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Upload failed");
        const url = data.publicUrl || data.url;
        if (url) setImageUrls((prev) => [...prev, url]);
      }
      toast.success("Image(s) uploaded");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Image upload failed");
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        name,
        sku,
        categoryId,
        subcategoryId: subcategoryId || null,
        brandId,
        shortDescription,
        description: description || name,
        sellingPriceRupees: Number(sellingPriceRupees),
        originalPriceRupees: Number(originalPriceRupees) || Number(sellingPriceRupees),
        stockQuantity: Number(stockQuantity) || 0,
        status,
        imageUrls,
        variants,
      };

      const url = editing ? `/api/admin/products/${editing.id}` : "/api/admin/products";
      const method = editing ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save product");

      if (editing) {
        setProducts((prev) => prev.map((p) => (p.id === editing.id ? data.product : p)));
        toast.success("Product updated");
      } else {
        setProducts((prev) => [data.product, ...prev]);
        toast.success("Product created");
      }
      setModalOpen(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save product");
    } finally {
      setSaving(false);
    }
  };

  const toggleVisibility = async (p: AdminProductRow) => {
    const nextStatus = p.status === "PUBLISHED" ? "DRAFT" : "PUBLISHED";
    const prevStatus = p.status;
    setProducts((prev) =>
      prev.map((row) => (row.id === p.id ? { ...row, status: nextStatus } : row))
    );
    try {
      const res = await fetch(`/api/admin/products/${p.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to update visibility");
      setProducts((prev) => prev.map((row) => (row.id === p.id ? data.product : row)));
      toast.success(`Product set to ${nextStatus}`);
    } catch (err) {
      setProducts((prev) =>
        prev.map((row) => (row.id === p.id ? { ...row, status: prevStatus } : row))
      );
      toast.error(err instanceof Error ? err.message : "Update failed");
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      const res = await fetch(`/api/admin/products/${deleteTarget.id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed to delete product");
      setProducts((prev) => prev.filter((p) => p.id !== deleteTarget.id));
      toast.success(`Deleted ${deleteTarget.name}`);
      setDeleteTarget(null);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Delete failed");
    }
  };

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!catName.trim()) return;
    try {
      const res = await fetch("/api/admin/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: catType,
          name: catName.trim(),
          ...(catType === "subcategory" ? { categoryId: parentCatId } : {}),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to create");
      const refresh = await fetch("/api/admin/categories").then((r) => r.json());
      if (refresh.categories) setCategories(refresh.categories);
      setCatName("");
      toast.success(`${catType === "category" ? "Category" : "Subcategory"} created`);
      setCatModalOpen(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to create");
    }
  };

  return (
    <div>
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-[#e5ded2] mb-6">
        <div>
          <p className="text-[11px] uppercase tracking-[0.22em] text-[#c5a25d]">
            Catalog Management
          </p>
          <h1 className="font-serif text-[32px] font-semibold text-[#0e0e10]">
            Products ({filtered.length})
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setCatModalOpen(true)}
            className="inline-flex items-center gap-2 rounded-full border border-[#d6ccbc] bg-white px-4 py-2 text-[12px] font-medium hover:border-[#0e0e10]"
          >
            <FolderPlus className="h-4 w-4" />
            Categories
          </button>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-2 rounded-full bg-[#0e0e10] px-5 py-2 text-[12px] font-medium text-white hover:bg-[#2a2723]"
          >
            <Plus className="h-4 w-4" />
            Add Product
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mb-5">
        <div className="relative">
          <Search className="h-4 w-4 text-[#6b655c] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search name, SKU, brand…"
            className="w-full rounded-lg border border-[#d6ccbc] bg-white pl-9 pr-3 py-2 text-[13px] outline-none focus:border-[#c5a25d]"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => {
            setCategoryFilter(e.target.value);
            setPage(1);
          }}
          className="rounded-lg border border-[#d6ccbc] bg-white px-3 py-2 text-[13px] outline-none focus:border-[#c5a25d]"
        >
          <option value="ALL">All Categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          className="rounded-lg border border-[#d6ccbc] bg-white px-3 py-2 text-[13px] outline-none focus:border-[#c5a25d]"
        >
          <option value="ALL">All Statuses</option>
          <option value="PUBLISHED">Published</option>
          <option value="DRAFT">Draft</option>
          <option value="ARCHIVED">Archived</option>
        </select>
        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
          className="rounded-lg border border-[#d6ccbc] bg-white px-3 py-2 text-[13px] outline-none focus:border-[#c5a25d]"
        >
          <option value="newest">Sort: Newest</option>
          <option value="name">Sort: Name (A–Z)</option>
          <option value="price_asc">Sort: Price Low–High</option>
          <option value="price_desc">Sort: Price High–Low</option>
        </select>
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-xl border border-[#e5ded2] bg-white">
        <table className="w-full text-left text-[13px]">
          <thead className="bg-[#f4efe6] text-[11px] uppercase tracking-wider text-[#6b655c]">
            <tr>
              <th className="p-3.5">Product</th>
              <th className="p-3.5">Category</th>
              <th className="p-3.5">Price</th>
              <th className="p-3.5">Stock</th>
              <th className="p-3.5">Variants</th>
              <th className="p-3.5">Status</th>
              <th className="p-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#f4efe6]">
            {paginated.length === 0 ? (
              <tr>
                <td colSpan={7} className="p-10 text-center text-[#6b655c]">
                  No products match your filters.
                </td>
              </tr>
            ) : (
              paginated.map((p) => (
                <tr key={p.id} className="hover:bg-[#fbf9f5]">
                  <td className="p-3.5">
                    <div className="flex items-center gap-3">
                      <Image
                        src={p.images[0]?.url || FALLBACK_IMG}
                        alt={p.name}
                        width={44}
                        height={44}
                        sizes="44px"
                        className="h-11 w-11 rounded-md object-cover bg-[#f4efe6] shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="font-medium text-[#0e0e10] truncate max-w-[220px]">
                          {p.name}
                        </p>
                        <p className="text-[11px] text-[#6b655c] font-mono">
                          {p.sku} · {p.brand.name}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="p-3.5">
                    <span>{p.category.name}</span>
                    {p.subcategory && (
                      <span className="block text-[11px] text-[#6b655c]">
                        {p.subcategory.name}
                      </span>
                    )}
                  </td>
                  <td className="p-3.5">
                    <span className="font-semibold">{formatINR(BigInt(p.sellingPrice))}</span>
                    {BigInt(p.originalPrice) > BigInt(p.sellingPrice) && (
                      <span className="block text-[11px] text-[#6b655c] line-through">
                        {formatINR(BigInt(p.originalPrice))}
                      </span>
                    )}
                  </td>
                  <td className="p-3.5">{p.stockQuantity}</td>
                  <td className="p-3.5">{p.variants.length}</td>
                  <td className="p-3.5">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        p.status === "PUBLISHED"
                          ? "bg-[#e3f1e8] text-[#2d6a4f]"
                          : p.status === "DRAFT"
                            ? "bg-[#f4efe6] text-[#6b655c]"
                            : "bg-[#f5e1df] text-[#9b2c2c]"
                      }`}
                    >
                      {p.status}
                    </span>
                  </td>
                  <td className="p-3.5 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => toggleVisibility(p)}
                      title={p.status === "PUBLISHED" ? "Hide product" : "Publish product"}
                      className="p-1.5 rounded hover:bg-[#f4efe6] text-[#6b655c]"
                    >
                      {p.status === "PUBLISHED" ? (
                        <Eye className="h-4 w-4" />
                      ) : (
                        <EyeOff className="h-4 w-4" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => openEdit(p)}
                      title="Edit product"
                      className="p-1.5 rounded hover:bg-[#f4efe6] text-[#0e0e10] ml-1"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(p)}
                      title="Delete product"
                      className="p-1.5 rounded hover:bg-[#f5e1df] text-[#9b2c2c] ml-1"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="mt-4 flex items-center justify-between text-[13px]">
          <span className="text-[#6b655c]">
            Page {page} of {totalPages}
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
              className="rounded-lg border border-[#d6ccbc] bg-white px-3 py-1.5 disabled:opacity-40"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="rounded-lg border border-[#d6ccbc] bg-white px-3 py-1.5 disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      )}

      {/* Add / Edit Product Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 overflow-y-auto">
          <div className="w-full max-w-2xl rounded-2xl bg-white p-6 shadow-xl my-8 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-[#e5ded2] mb-5">
              <h2 className="font-serif text-[26px] font-semibold">
                {editing ? "Edit Product" : "Add Product"}
              </h2>
              <button type="button" onClick={() => setModalOpen(false)}>
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4 text-[13px]">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block">
                  <span className="text-[11px] uppercase tracking-wider text-[#6b655c]">Name *</span>
                  <input
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#d6ccbc] px-3 py-2"
                  />
                </label>
                <label className="block">
                  <span className="text-[11px] uppercase tracking-wider text-[#6b655c]">SKU *</span>
                  <input
                    required
                    value={sku}
                    onChange={(e) => setSku(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#d6ccbc] px-3 py-2 font-mono"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <label className="block">
                  <span className="text-[11px] uppercase tracking-wider text-[#6b655c]">Category *</span>
                  <select
                    required
                    value={categoryId}
                    onChange={(e) => {
                      setCategoryId(e.target.value);
                      setSubcategoryId("");
                    }}
                    className="mt-1 w-full rounded-lg border border-[#d6ccbc] px-3 py-2 bg-white"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block">
                  <span className="text-[11px] uppercase tracking-wider text-[#6b655c]">Subcategory</span>
                  <select
                    value={subcategoryId}
                    onChange={(e) => setSubcategoryId(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#d6ccbc] px-3 py-2 bg-white"
                  >
                    <option value="">None</option>
                    {(activeCategory?.subcategories ?? []).map((sc) => (
                      <option key={sc.id} value={sc.id}>
                        {sc.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block">
                  <span className="text-[11px] uppercase tracking-wider text-[#6b655c]">Brand *</span>
                  <select
                    required
                    value={brandId}
                    onChange={(e) => setBrandId(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#d6ccbc] px-3 py-2 bg-white"
                  >
                    {brands.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <label className="block">
                  <span className="text-[11px] uppercase tracking-wider text-[#6b655c]">Price (₹) *</span>
                  <input
                    required
                    type="number"
                    min="1"
                    value={sellingPriceRupees}
                    onChange={(e) => setSellingPriceRupees(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#d6ccbc] px-3 py-2"
                  />
                </label>
                <label className="block">
                  <span className="text-[11px] uppercase tracking-wider text-[#6b655c]">MRP (₹)</span>
                  <input
                    type="number"
                    min="1"
                    value={originalPriceRupees}
                    onChange={(e) => setOriginalPriceRupees(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#d6ccbc] px-3 py-2"
                  />
                </label>
                <label className="block">
                  <span className="text-[11px] uppercase tracking-wider text-[#6b655c]">Stock</span>
                  <input
                    type="number"
                    min="0"
                    value={stockQuantity}
                    onChange={(e) => setStockQuantity(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#d6ccbc] px-3 py-2"
                  />
                </label>
                <label className="block">
                  <span className="text-[11px] uppercase tracking-wider text-[#6b655c]">Status</span>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as typeof status)}
                    className="mt-1 w-full rounded-lg border border-[#d6ccbc] px-3 py-2 bg-white"
                  >
                    <option value="PUBLISHED">Published</option>
                    <option value="DRAFT">Draft</option>
                    <option value="ARCHIVED">Archived</option>
                  </select>
                </label>
              </div>

              <label className="block">
                <span className="text-[11px] uppercase tracking-wider text-[#6b655c]">Short Description</span>
                <input
                  value={shortDescription}
                  onChange={(e) => setShortDescription(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#d6ccbc] px-3 py-2"
                />
              </label>

              <label className="block">
                <span className="text-[11px] uppercase tracking-wider text-[#6b655c]">Description *</span>
                <textarea
                  rows={3}
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#d6ccbc] px-3 py-2"
                />
              </label>

              {/* Images */}
              <div className="border-t border-[#f4efe6] pt-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[11px] uppercase tracking-wider text-[#6b655c]">
                    Product Images ({imageUrls.length})
                  </span>
                  <label className="inline-flex items-center gap-1.5 cursor-pointer rounded-full border border-[#d6ccbc] px-3 py-1 text-[11px] font-medium hover:border-[#0e0e10]">
                    <Upload className="h-3.5 w-3.5" />
                    {uploading ? "Uploading…" : "Upload Files"}
                    <input
                      type="file"
                      multiple
                      accept="image/jpeg,image/png,image/webp"
                      className="hidden"
                      onChange={(e) => handleImageUpload(e.target.files)}
                    />
                  </label>
                </div>
                <div className="flex gap-2 mb-2">
                  <input
                    value={newImageUrl}
                    onChange={(e) => setNewImageUrl(e.target.value)}
                    placeholder="Or paste image URL (https://…)"
                    className="flex-1 rounded-lg border border-[#d6ccbc] px-3 py-1.5 text-[12px]"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!newImageUrl.trim()) return;
                      setImageUrls((prev) => [...prev, newImageUrl.trim()]);
                      setNewImageUrl("");
                    }}
                    className="rounded-lg bg-[#f4efe6] px-3 py-1.5 text-[12px] font-medium"
                  >
                    Add
                  </button>
                </div>
                {imageUrls.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {imageUrls.map((url, idx) => (
                      <div key={url + idx} className="relative h-16 w-16 rounded-lg overflow-hidden border border-[#e5ded2]">
                        <Image
                          src={url}
                          alt="Product preview"
                          width={64}
                          height={64}
                          unoptimized
                          className="h-full w-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => setImageUrls((prev) => prev.filter((_, i) => i !== idx))}
                          className="absolute top-0.5 right-0.5 bg-black/70 text-white rounded-full p-0.5"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Variants */}
              <div className="border-t border-[#f4efe6] pt-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[11px] uppercase tracking-wider text-[#6b655c]">
                    Variants (Size / Color / Volume)
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setVariants((prev) => [
                        ...prev,
                        {
                          label: "",
                          sku: `${sku || "VAR"}-${prev.length + 1}`,
                          sellingPriceRupees: Number(sellingPriceRupees) || 0,
                          originalPriceRupees: Number(originalPriceRupees) || Number(sellingPriceRupees) || 0,
                          stockQuantity: 5,
                          size: "",
                          color: "",
                        },
                      ])
                    }
                    className="text-[11px] font-medium underline"
                  >
                    + Add Variant
                  </button>
                </div>
                <div className="space-y-2">
                  {variants.map((v, idx) => (
                    <div key={idx} className="grid grid-cols-2 sm:grid-cols-6 gap-2 items-center bg-[#fbf9f5] p-2 rounded-lg">
                      <input
                        placeholder="Label (e.g. UK 9)"
                        value={v.label}
                        onChange={(e) =>
                          setVariants((prev) =>
                            prev.map((row, i) => (i === idx ? { ...row, label: e.target.value } : row))
                          )
                        }
                        className="rounded border border-[#d6ccbc] px-2 py-1 text-[12px]"
                      />
                      <input
                        placeholder="Size"
                        value={v.size}
                        onChange={(e) =>
                          setVariants((prev) =>
                            prev.map((row, i) => (i === idx ? { ...row, size: e.target.value } : row))
                          )
                        }
                        className="rounded border border-[#d6ccbc] px-2 py-1 text-[12px]"
                      />
                      <input
                        placeholder="Color"
                        value={v.color}
                        onChange={(e) =>
                          setVariants((prev) =>
                            prev.map((row, i) => (i === idx ? { ...row, color: e.target.value } : row))
                          )
                        }
                        className="rounded border border-[#d6ccbc] px-2 py-1 text-[12px]"
                      />
                      <input
                        type="number"
                        placeholder="Price ₹"
                        value={v.sellingPriceRupees}
                        onChange={(e) =>
                          setVariants((prev) =>
                            prev.map((row, i) =>
                              i === idx ? { ...row, sellingPriceRupees: Number(e.target.value) } : row
                            )
                          )
                        }
                        className="rounded border border-[#d6ccbc] px-2 py-1 text-[12px]"
                      />
                      <input
                        type="number"
                        placeholder="Stock"
                        value={v.stockQuantity}
                        onChange={(e) =>
                          setVariants((prev) =>
                            prev.map((row, i) =>
                              i === idx ? { ...row, stockQuantity: Number(e.target.value) } : row
                            )
                          )
                        }
                        className="rounded border border-[#d6ccbc] px-2 py-1 text-[12px]"
                      />
                      <button
                        type="button"
                        onClick={() => setVariants((prev) => prev.filter((_, i) => i !== idx))}
                        className="text-[#9b2c2c] text-[12px] hover:underline justify-self-end pr-1"
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-4 border-t border-[#e5ded2]">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-full border border-[#d6ccbc] px-5 py-2 text-[12px]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-full bg-[#0e0e10] px-6 py-2 text-[12px] font-medium text-white disabled:opacity-50"
                >
                  {saving ? "Saving…" : editing ? "Save Changes" : "Create Product"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6">
            <h3 className="font-serif text-[24px] font-semibold">Delete Product?</h3>
            <p className="mt-2 text-[13px] text-[#6b655c]">
              Are you sure you want to permanently delete <strong>{deleteTarget.name}</strong>? This action cannot be undone.
            </p>
            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="rounded-full border border-[#d6ccbc] px-5 py-2 text-[12px]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDelete}
                className="rounded-full bg-[#9b2c2c] px-5 py-2 text-[12px] font-medium text-white"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Category / Subcategory Modal */}
      {catModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-serif text-[24px] font-semibold">Create Category</h3>
              <button type="button" onClick={() => setCatModalOpen(false)}>
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleCreateCategory} className="space-y-3 text-[13px]">
              <select
                value={catType}
                onChange={(e) => setCatType(e.target.value as typeof catType)}
                className="w-full rounded-lg border border-[#d6ccbc] px-3 py-2 bg-white"
              >
                <option value="category">New Category</option>
                <option value="subcategory">New Subcategory</option>
              </select>
              {catType === "subcategory" && (
                <select
                  value={parentCatId}
                  onChange={(e) => setParentCatId(e.target.value)}
                  className="w-full rounded-lg border border-[#d6ccbc] px-3 py-2 bg-white"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              )}
              <input
                required
                placeholder="Name"
                value={catName}
                onChange={(e) => setCatName(e.target.value)}
                className="w-full rounded-lg border border-[#d6ccbc] px-3 py-2"
              />
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCatModalOpen(false)}
                  className="rounded-full border border-[#d6ccbc] px-4 py-1.5 text-[12px]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-full bg-[#0e0e10] px-5 py-1.5 text-[12px] font-medium text-white"
                >
                  Create
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
