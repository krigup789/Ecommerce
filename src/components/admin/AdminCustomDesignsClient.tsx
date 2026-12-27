"use client";

import { useMemo, useState } from "react";
import {
  Calendar,
  ExternalLink,
  Image as ImageIcon,
  Mail,
  Palette,
  Phone,
  Search,
  X,
} from "lucide-react";
import { toast } from "sonner";

export type AdminCustomDesignItem = {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  sneakerModel: string;
  shoeSize: string;
  designTheme: string;
  budget: string;
  requirements: string | null;
  referenceImgKey: string | null;
  referenceSignedUrl: string | null;
  status: string;
  createdAt: string;
};

const STATUS_OPTIONS = [
  { value: "NEW", label: "New" },
  { value: "DESIGN_IN_PROGRESS", label: "In Progress" },
  { value: "COMPLETED", label: "Completed" },
  { value: "REJECTED", label: "Rejected" },
] as const;

function getStatusLabel(status: string): string {
  switch (status) {
    case "NEW":
      return "New";
    case "DESIGN_IN_PROGRESS":
      return "In Progress";
    case "UNDER_REVIEW":
      return "Under Review";
    case "CONTACTED":
      return "Contacted";
    case "COMPLETED":
      return "Completed";
    case "REJECTED":
      return "Rejected";
    default:
      return status;
  }
}

function getStatusBadgeClass(status: string): string {
  switch (status) {
    case "NEW":
      return "bg-[#c5a25d] text-white";
    case "DESIGN_IN_PROGRESS":
    case "UNDER_REVIEW":
    case "CONTACTED":
      return "bg-[#eae2d3] text-[#0e0e10]";
    case "COMPLETED":
      return "bg-[#eae2d3] text-[#0e0e10]";
    case "REJECTED":
      return "bg-[#e5a8a0] text-white";
    default:
      return "bg-[#eae2d3] text-[#0e0e10]";
  }
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function AdminCustomDesignsClient({
  initialRequests,
}: {
  initialRequests: AdminCustomDesignItem[];
}) {
  const [requests, setRequests] =
    useState<AdminCustomDesignItem[]>(initialRequests);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const selectedRequest = useMemo(
    () => requests.find((r) => r.id === selectedId) ?? null,
    [requests, selectedId]
  );

  const filteredRequests = useMemo(() => {
    const q = search.trim().toLowerCase();
    return requests.filter((r) => {
      const matchesStatus =
        statusFilter === "ALL" || r.status === statusFilter;
      const matchesSearch =
        !q ||
        r.fullName.toLowerCase().includes(q) ||
        r.email.toLowerCase().includes(q);
      return matchesStatus && matchesSearch;
    });
  }, [requests, search, statusFilter]);

  const handleStatusChange = async (id: string, nextStatus: string) => {
    setUpdatingId(id);
    try {
      const res = await fetch(`/api/admin/custom-designs/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error ?? "Failed to update status");
      }

      setRequests((prev) =>
        prev.map((item) =>
          item.id === id ? { ...item, status: data.status } : item
        )
      );
      toast.success(`Status updated to ${getStatusLabel(data.status)}`);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Could not update status"
      );
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="max-w-7xl">
      <div className="pb-6 border-b-2 border-[#0e0e10] mb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-[#c5a25d]">
            Bespoke Footwear Studio
          </p>
          <h1 className="font-serif text-[34px] font-bold uppercase tracking-[-0.02em] text-[#0e0e10] mt-1">
            Custom Design Requests
          </h1>
          <p className="text-[13px] text-[#6b655c] mt-1">
            {requests.length} total submissions · sorted newest first.
          </p>
        </div>
      </div>

      {/* Search & Status Filter */}
      <div className="mb-6 flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="h-4 w-4 text-[#6b655c] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by customer name or email..."
            className="w-full border border-[#0e0e10]/25 bg-white py-2.5 pl-10 pr-4 text-[13px] text-[#0e0e10] outline-none focus:border-[#c5a25d]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { value: "ALL", label: "All" },
            ...STATUS_OPTIONS,
          ].map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setStatusFilter(opt.value)}
              className={`px-3.5 py-2 text-[11px] font-bold uppercase tracking-[0.12em] border transition cursor-pointer ${
                statusFilter === opt.value
                  ? "bg-[#0e0e10] text-white border-[#0e0e10]"
                  : "bg-white text-[#0e0e10] border-[#e5ded2] hover:border-[#0e0e10]"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto border border-[#0e0e10]/15 bg-white">
        <table className="w-full text-left border-collapse min-w-[920px]">
          <thead>
            <tr className="bg-[#f4efe6] border-b border-[#e5ded2] text-[10px] font-bold uppercase tracking-[0.16em] text-[#0e0e10]">
              <th className="py-3.5 px-4">Customer</th>
              <th className="py-3.5 px-4">Contact</th>
              <th className="py-3.5 px-4">Sneaker / Size</th>
              <th className="py-3.5 px-4">Theme</th>
              <th className="py-3.5 px-4">Budget</th>
              <th className="py-3.5 px-4">Submitted</th>
              <th className="py-3.5 px-4">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#f4efe6] text-[13px]">
            {filteredRequests.map((r) => (
              <tr
                key={r.id}
                onClick={() => setSelectedId(r.id)}
                className="hover:bg-[#fbf9f5] transition cursor-pointer"
              >
                <td className="py-3.5 px-4 font-semibold text-[#0e0e10]">
                  <div className="flex items-center gap-2">
                    <span>{r.fullName}</span>
                    {r.referenceImgKey && (
                      <ImageIcon
                        className="h-3.5 w-3.5 text-[#c5a25d] shrink-0"
                        aria-label="Has reference image"
                      />
                    )}
                  </div>
                </td>
                <td className="py-3.5 px-4 text-[#6b655c]">
                  <div className="truncate max-w-[200px]">{r.email}</div>
                  <div className="text-[11px]">{r.phone}</div>
                </td>
                <td className="py-3.5 px-4 text-[#0e0e10]">
                  <div className="font-medium">{r.sneakerModel}</div>
                  <div className="text-[11px] text-[#6b655c]">
                    Size: {r.shoeSize}
                  </div>
                </td>
                <td className="py-3.5 px-4 text-[#0e0e10]">{r.designTheme}</td>
                <td className="py-3.5 px-4 font-semibold text-[#0e0e10]">
                  {r.budget}
                </td>
                <td className="py-3.5 px-4 text-[#6b655c] whitespace-nowrap">
                  {formatDate(r.createdAt)}
                </td>
                <td
                  className="py-3.5 px-4"
                  onClick={(e) => e.stopPropagation()}
                >
                  <select
                    value={r.status}
                    disabled={updatingId === r.id}
                    onChange={(e) =>
                      void handleStatusChange(r.id, e.target.value)
                    }
                    aria-label={`Status for ${r.fullName}`}
                    className={`px-2.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.08em] outline-none cursor-pointer disabled:opacity-60 ${getStatusBadgeClass(
                      r.status
                    )}`}
                  >
                    {!STATUS_OPTIONS.some((o) => o.value === r.status) && (
                      <option value={r.status} className="bg-white text-[#0e0e10]">
                        {getStatusLabel(r.status)}
                      </option>
                    )}
                    {STATUS_OPTIONS.map((opt) => (
                      <option
                        key={opt.value}
                        value={opt.value}
                        className="bg-white text-[#0e0e10]"
                      >
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </td>
              </tr>
            ))}

            {filteredRequests.length === 0 && (
              <tr>
                <td
                  colSpan={7}
                  className="py-14 px-4 text-center text-[#6b655c]"
                >
                  <Palette className="h-8 w-8 mx-auto text-[#c5a25d]/40 mb-2" />
                  <p className="font-semibold text-[#0e0e10]">
                    No custom design requests found
                  </p>
                  <p className="text-[12px] mt-1">
                    {search || statusFilter !== "ALL"
                      ? "Try clearing your search or status filter."
                      : "New customer submissions will appear here automatically."}
                  </p>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Request Details Modal */}
      {selectedRequest && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-[2px]"
          onClick={() => setSelectedId(null)}
        >
          <div
            className="w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-white border-2 border-[#0e0e10] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between bg-[#0e0e10] text-white px-6 py-4">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#eae2d3]">
                  Request Details
                </p>
                <h2 className="font-serif text-[20px] font-bold uppercase">
                  {selectedRequest.fullName}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedId(null)}
                aria-label="Close details"
                className="p-1 text-white/70 hover:text-white cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-6 space-y-6">
              {/* Status bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 bg-[#f4efe6] p-4 border border-[#e5ded2]">
                <div className="flex items-center gap-2 text-[12px] text-[#6b655c]">
                  <Calendar className="h-4 w-4 text-[#c5a25d]" />
                  <span>Submitted {formatDate(selectedRequest.createdAt)}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#0e0e10]">
                    Status:
                  </span>
                  <select
                    value={selectedRequest.status}
                    disabled={updatingId === selectedRequest.id}
                    onChange={(e) =>
                      void handleStatusChange(
                        selectedRequest.id,
                        e.target.value
                      )
                    }
                    className={`px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.1em] outline-none cursor-pointer disabled:opacity-60 ${getStatusBadgeClass(
                      selectedRequest.status
                    )}`}
                  >
                    {!STATUS_OPTIONS.some(
                      (o) => o.value === selectedRequest.status
                    ) && (
                      <option
                        value={selectedRequest.status}
                        className="bg-white text-[#0e0e10]"
                      >
                        {getStatusLabel(selectedRequest.status)}
                      </option>
                    )}
                    {STATUS_OPTIONS.map((opt) => (
                      <option
                        key={opt.value}
                        value={opt.value}
                        className="bg-white text-[#0e0e10]"
                      >
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Customer Info */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-[13px]">
                <div className="border border-[#e5ded2] p-3.5">
                  <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#6b655c] mb-1">
                    Email
                  </p>
                  <p className="flex items-center gap-2 font-medium text-[#0e0e10] break-all">
                    <Mail className="h-3.5 w-3.5 text-[#c5a25d] shrink-0" />
                    {selectedRequest.email}
                  </p>
                </div>
                <div className="border border-[#e5ded2] p-3.5">
                  <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#6b655c] mb-1">
                    Phone
                  </p>
                  <p className="flex items-center gap-2 font-medium text-[#0e0e10]">
                    <Phone className="h-3.5 w-3.5 text-[#c5a25d] shrink-0" />
                    {selectedRequest.phone}
                  </p>
                </div>
                <div className="border border-[#e5ded2] p-3.5">
                  <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#6b655c] mb-1">
                    Sneaker Model
                  </p>
                  <p className="font-semibold text-[#0e0e10]">
                    {selectedRequest.sneakerModel}
                  </p>
                </div>
                <div className="border border-[#e5ded2] p-3.5">
                  <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#6b655c] mb-1">
                    Shoe Size
                  </p>
                  <p className="font-semibold text-[#0e0e10]">
                    {selectedRequest.shoeSize}
                  </p>
                </div>
                <div className="border border-[#e5ded2] p-3.5">
                  <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#6b655c] mb-1">
                    Design Theme
                  </p>
                  <p className="font-semibold text-[#0e0e10]">
                    {selectedRequest.designTheme}
                  </p>
                </div>
                <div className="border border-[#e5ded2] p-3.5">
                  <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#6b655c] mb-1">
                    Budget
                  </p>
                  <p className="font-semibold text-[#0e0e10]">
                    {selectedRequest.budget}
                  </p>
                </div>
              </div>

              {/* Requirements */}
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#6b655c] mb-2">
                  Design Requirements
                </p>
                <div className="border border-[#e5ded2] bg-[#fbf9f5] p-4 text-[13px] text-[#0e0e10] whitespace-pre-wrap leading-relaxed">
                  {selectedRequest.requirements ||
                    "No additional requirements provided."}
                </div>
              </div>

              {/* Reference Image Preview */}
              {selectedRequest.referenceSignedUrl && (
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#6b655c]">
                      Uploaded Reference Image
                    </p>
                    <a
                      href={selectedRequest.referenceSignedUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-[#c5a25d] hover:underline"
                    >
                      Open Full Size
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                  <div className="border border-[#e5ded2] bg-[#f4efe6] p-2">
                    <img
                      src={selectedRequest.referenceSignedUrl}
                      alt={`Reference for ${selectedRequest.fullName}`}
                      className="w-full max-h-[360px] object-contain"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
