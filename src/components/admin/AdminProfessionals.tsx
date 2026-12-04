import { useState, useEffect, useCallback } from "react"
import { useNavigate } from "react-router-dom"
import {
  fetchProfessionalsApi,
  updateProfessionalStatusApi,
  resolveProfessionalAssetUrl,
  type ProfessionalProfileApiItem,
  type ProfessionalStatusValue,
} from "../../api/professionalApi"
import {
  fetchCategoriesApi,
  type CategoryApiItem,
} from "../../api/categoryApi"

type StatusFilter = "all" | ProfessionalStatusValue
type SortField =
  | "created_at"
  | "professional_title"
  | "years_of_experience"
  | "updated_at"

const ADMIN_ALLOWED_STATUSES: {
  value: "pending" | "approved" | "rejected" | "suspended"
  label: string
}[] = [
  { value: "pending", label: "Pending" },
  { value: "approved", label: "Approved" },
  { value: "rejected", label: "Rejected" },
  { value: "suspended", label: "Suspended" },
]

function getProfessionalStatusDisplay(status: ProfessionalStatusValue): {
  label: string
  badgeClass: string
  dotClass: string
} {
  switch (status) {
    case "active":
      return {
        label: "Active",
        badgeClass:
          "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300",
        dotClass: "bg-emerald-500",
      }
    case "approved":
      return {
        label: "Approved",
        badgeClass:
          "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300",
        dotClass: "bg-emerald-500",
      }
    case "suspended":
      return {
        label: "Suspended",
        badgeClass:
          "bg-orange-100 text-orange-700 dark:bg-orange-950/40 dark:text-orange-300",
        dotClass: "bg-orange-500",
      }
    case "rejected":
      return {
        label: "Rejected",
        badgeClass:
          "bg-red-100 text-red-700 dark:bg-red-950/40 dark:text-red-300",
        dotClass: "bg-red-500",
      }
    case "pending":
    default:
      return {
        label: "Pending",
        badgeClass:
          "bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300",
        dotClass: "bg-amber-500",
      }
  }
}

export default function AdminProfessionals() {
  const navigate = useNavigate()

  const [professionals, setProfessionals] = useState<
    ProfessionalProfileApiItem[]
  >([])
  const [categories, setCategories] = useState<CategoryApiItem[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)

  // Filters, Sorting & Pagination
  const [search, setSearch] = useState("")
  const [debouncedSearch, setDebouncedSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all")
  const [categoryFilter, setCategoryFilter] = useState<string>("all")
  const [sortBy, setSortBy] = useState<SortField>("created_at")
  const [sortOrder, setSortOrder] = useState<"ASC" | "DESC">("DESC")
  const [page, setPage] = useState(1)
  const limit = 15
  const [totalProfessionals, setTotalProfessionals] = useState(0)
  const [totalPages, setTotalPages] = useState(1)

  // Global Summary Metrics
  const [stats, setStats] = useState({
    total: 0,
    activeOrApproved: 0,
    pendingOrOther: 0,
  })

  // Status Update Modal State
  const [statusTarget, setStatusTarget] = useState<{
    profile: ProfessionalProfileApiItem
    nextStatus: "pending" | "approved" | "rejected" | "suspended"
  } | null>(null)
  const [actionLoading, setActionLoading] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search)
      setPage(1)
    }, 350)
    return () => clearTimeout(timer)
  }, [search])

  useEffect(() => {
    if (!successMessage) return
    const timer = setTimeout(() => setSuccessMessage(null), 4000)
    return () => clearTimeout(timer)
  }, [successMessage])

  useEffect(() => {
    fetchCategoriesApi({ type: "professional", limit: 100 })
      .then((res) => {
        if (res.success && Array.isArray(res.data)) {
          setCategories(res.data)
        }
      })
      .catch(() => {})
  }, [])

  const loadMetrics = useCallback(async () => {
    try {
      const [allRes, activeRes, approvedRes] = await Promise.all([
        fetchProfessionalsApi({ limit: 1, page: 1 }),
        fetchProfessionalsApi({ status: "active", limit: 1, page: 1 }),
        fetchProfessionalsApi({ status: "approved", limit: 1, page: 1 }),
      ])
      const total = allRes.meta.total
      const activeOrApproved = activeRes.meta.total + approvedRes.meta.total
      setStats({
        total,
        activeOrApproved,
        pendingOrOther: Math.max(0, total - activeOrApproved),
      })
    } catch {
      // Non-fatal
    }
  }, [])

  const loadProfessionals = useCallback(
    async (isBackgroundRefresh = false) => {
      if (isBackgroundRefresh) setRefreshing(true)
      else setLoading(true)
      setError(null)

      try {
        const res = await fetchProfessionalsApi({
          page,
          limit,
          search: debouncedSearch.trim() || undefined,
          status: statusFilter !== "all" ? statusFilter : undefined,
          category_id: categoryFilter !== "all" ? categoryFilter : undefined,
          sort_by: sortBy,
          sort_order: sortOrder,
        })
        setProfessionals(res.data)
        setTotalProfessionals(res.meta.total)
        setTotalPages(res.meta.totalPages)
      } catch (err: unknown) {
        setError(
          err instanceof Error
            ? err.message
            : "Failed to load registered professionals.",
        )
      } finally {
        setLoading(false)
        setRefreshing(false)
      }
    },
    [page, limit, debouncedSearch, statusFilter, categoryFilter, sortBy, sortOrder],
  )

  useEffect(() => {
    void loadProfessionals()
  }, [loadProfessionals])

  useEffect(() => {
    void loadMetrics()
  }, [loadMetrics])

  const handleConfirmStatusChange = async () => {
    if (!statusTarget) return
    setActionLoading(true)
    setActionError(null)

    try {
      const res = await updateProfessionalStatusApi(
        statusTarget.profile.id,
        statusTarget.nextStatus,
      )
      if (res.success && res.data) {
        setSuccessMessage(
          `${
            res.data.user?.full_name || res.data.professional_title
          }'s status updated to ${statusTarget.nextStatus.toUpperCase()}.`,
        )
        setStatusTarget(null)
        await Promise.all([loadProfessionals(true), loadMetrics()])
      } else {
        setActionError(res.message || "Failed to update professional status.")
      }
    } catch (err: unknown) {
      setActionError(
        err instanceof Error
          ? err.message
          : "Failed to update professional status.",
      )
    } finally {
      setActionLoading(false)
    }
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl text-[var(--text-primary)]">
            Professional Management
          </h1>
          <p className="text-sm text-[var(--text-tertiary)] mt-1">
            Review registered individual professionals, inspect profiles, and
            manage verification statuses.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            void loadProfessionals(true)
            void loadMetrics()
          }}
          disabled={refreshing}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[var(--border-default)] bg-[var(--surface)] text-sm font-semibold text-[var(--text-primary)] hover:bg-[var(--surface-alt)] transition-colors cursor-pointer disabled:opacity-50"
        >
          {refreshing ? "Refreshing..." : "Refresh"}
        </button>
      </div>

      {/* Summary Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-[var(--surface)] rounded-2xl border border-[var(--border-light)] p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-tertiary)]">
            Total Professionals
          </p>
          <p className="font-serif text-3xl font-bold text-[var(--text-primary)] mt-1">
            {stats.total}
          </p>
        </div>
        <div className="bg-[var(--surface)] rounded-2xl border border-[var(--border-light)] p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-emerald-600">
            Active / Approved
          </p>
          <p className="font-serif text-3xl font-bold text-emerald-600 mt-1">
            {stats.activeOrApproved}
          </p>
        </div>
        <div className="bg-[var(--surface)] rounded-2xl border border-[var(--border-light)] p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-amber-600">
            Pending / Restricted
          </p>
          <p className="font-serif text-3xl font-bold text-amber-600 mt-1">
            {stats.pendingOrOther}
          </p>
        </div>
      </div>

      {successMessage && (
        <div className="bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/50 rounded-2xl px-5 py-3.5 text-sm text-emerald-700 dark:text-emerald-300 flex items-center justify-between">
          <span>{successMessage}</span>
          <button
            type="button"
            onClick={() => setSuccessMessage(null)}
            className="text-emerald-600 hover:text-emerald-800 cursor-pointer ml-4"
          >
            ✕
          </button>
        </div>
      )}

      {error && (
        <div className="bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/50 rounded-2xl p-4 flex items-center justify-between gap-4">
          <p className="text-sm text-red-700 dark:text-red-300">{error}</p>
          <button
            type="button"
            onClick={() => void loadProfessionals()}
            className="text-xs font-semibold text-red-700 underline cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      {/* Filters Bar */}
      <div className="bg-[var(--surface)] rounded-2xl border border-[var(--border-light)] p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search name, title, location..."
          className="px-4 py-2.5 rounded-xl border border-[var(--border-default)] bg-[var(--surface)] text-sm text-[var(--text-primary)]"
        />

        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value as StatusFilter)
            setPage(1)
          }}
          className="px-4 py-2.5 rounded-xl border border-[var(--border-default)] bg-[var(--surface)] text-sm text-[var(--text-primary)]"
        >
          <option value="all">All Statuses</option>
          <option value="active">Active</option>
          <option value="approved">Approved</option>
          <option value="pending">Pending</option>
          <option value="rejected">Rejected</option>
          <option value="suspended">Suspended</option>
        </select>

        <select
          value={categoryFilter}
          onChange={(e) => {
            setCategoryFilter(e.target.value)
            setPage(1)
          }}
          className="px-4 py-2.5 rounded-xl border border-[var(--border-default)] bg-[var(--surface)] text-sm text-[var(--text-primary)]"
        >
          <option value="all">All Professional Categories</option>
          {categories.map((cat) => (
            <option key={cat.id} value={cat.id}>
              {cat.name}
            </option>
          ))}
        </select>

        <div className="flex gap-2">
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortField)}
            className="flex-1 px-3 py-2.5 rounded-xl border border-[var(--border-default)] bg-[var(--surface)] text-sm text-[var(--text-primary)]"
          >
            <option value="created_at">Newest</option>
            <option value="professional_title">Title</option>
            <option value="years_of_experience">Experience</option>
            <option value="updated_at">Last Updated</option>
          </select>
          <button
            type="button"
            onClick={() =>
              setSortOrder((prev) => (prev === "DESC" ? "ASC" : "DESC"))
            }
            className="px-3 py-2.5 rounded-xl border border-[var(--border-default)] bg-[var(--surface)] text-xs font-semibold text-[var(--text-primary)] cursor-pointer"
          >
            {sortOrder}
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="bg-[var(--surface)] rounded-2xl border border-[var(--border-light)] overflow-hidden">
        {loading ? (
          <div className="py-16 text-center text-[var(--text-tertiary)] flex flex-col items-center justify-center gap-3">
            <div className="w-8 h-8 border-2 border-[var(--brand)]/30 border-t-[var(--brand)] rounded-full animate-spin" />
            <p className="text-sm">Loading professionals...</p>
          </div>
        ) : professionals.length === 0 ? (
          <div className="py-16 text-center px-6">
            <p className="text-base font-semibold text-[var(--text-primary)]">
              No professional profiles found
            </p>
            <p className="text-sm text-[var(--text-tertiary)] mt-1">
              Try adjusting your search or filter criteria.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[var(--border-light)] bg-[var(--surface-alt)] text-[11px] font-bold uppercase tracking-wider text-[var(--text-tertiary)]">
                  <th className="py-3.5 px-4">Professional</th>
                  <th className="py-3.5 px-4">Category</th>
                  <th className="py-3.5 px-4">Experience &amp; Location</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4">Registered</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-light)] text-sm">
                {professionals.map((item) => {
                  const badge = getProfessionalStatusDisplay(item.status)
                  const avatarUrl =
                    resolveProfessionalAssetUrl(item.profile_image_url) ||
                    resolveProfessionalAssetUrl(item.user?.profileImage)
                  const fullName =
                    item.user?.full_name || item.user?.name || "Member"

                  return (
                    <tr
                      key={item.id}
                      className="hover:bg-[var(--surface-alt)]/60 transition-colors"
                    >
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3 min-w-[200px]">
                          {avatarUrl ? (
                            <img
                              src={avatarUrl}
                              alt={fullName}
                              className="w-10 h-10 rounded-xl object-cover border border-[var(--border-light)] shrink-0"
                            />
                          ) : (
                            <div className="w-10 h-10 rounded-xl bg-[var(--brand)]/10 text-[var(--brand)] flex items-center justify-center font-bold text-sm shrink-0">
                              {fullName.charAt(0).toUpperCase()}
                            </div>
                          )}
                          <div className="min-w-0">
                            <p className="font-semibold text-[var(--text-primary)] truncate">
                              {fullName}
                              {item.is_featured && (
                                <span className="ml-1.5 text-amber-500 text-xs">
                                  ★
                                </span>
                              )}
                            </p>
                            <p className="text-xs font-medium text-[var(--brand)] truncate">
                              {item.professional_title}
                            </p>
                            <p className="text-xs text-[var(--text-tertiary)] truncate">
                              {item.email || item.user?.email || "—"}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-4 text-xs text-[var(--text-secondary)]">
                        {item.category?.name || "—"}
                      </td>

                      <td className="py-3.5 px-4 text-xs text-[var(--text-secondary)]">
                        <p>
                          {item.years_of_experience !== null &&
                          item.years_of_experience !== undefined
                            ? `${item.years_of_experience} yr${
                                item.years_of_experience === 1 ? "" : "s"
                              }`
                            : "—"}
                        </p>
                        <p className="text-[var(--text-tertiary)]">
                          {item.location || "—"}
                        </p>
                      </td>

                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${badge.badgeClass}`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${badge.dotClass}`}
                          />
                          {badge.label}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 text-xs text-[var(--text-tertiary)]">
                        {item.created_at
                          ? new Date(item.created_at).toLocaleDateString()
                          : "—"}
                      </td>

                      <td className="py-3.5 px-4 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              navigate(`/admin/professionals/${item.id}`)
                            }
                            className="px-3 py-1.5 rounded-lg border border-[var(--border-default)] text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--surface-alt)] cursor-pointer"
                          >
                            View
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setActionError(null)
                              setStatusTarget({
                                profile: item,
                                nextStatus:
                                  item.status === "approved"
                                    ? "suspended"
                                    : "approved",
                              })
                            }}
                            className="px-3 py-1.5 rounded-lg bg-[var(--brand)] text-white text-xs font-semibold hover:bg-[var(--brand-light)] cursor-pointer"
                          >
                            Update Status
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="px-4 py-3.5 border-t border-[var(--border-light)] flex items-center justify-between text-xs text-[var(--text-secondary)]">
            <span>
              Showing page {page} of {totalPages} ({totalProfessionals} total)
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="px-3 py-1.5 rounded-lg border border-[var(--border-default)] disabled:opacity-40 cursor-pointer"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="px-3 py-1.5 rounded-lg border border-[var(--border-default)] disabled:opacity-40 cursor-pointer"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Status Update Modal */}
      {statusTarget && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-[var(--surface)] rounded-2xl border border-[var(--border-light)] max-w-md w-full p-6 space-y-4 shadow-xl">
            <h2 className="font-serif text-xl text-[var(--text-primary)]">
              Update Verification Status
            </h2>
            <p className="text-sm text-[var(--text-secondary)]">
              Select the new verification status for{" "}
              <span className="font-semibold text-[var(--text-primary)]">
                {statusTarget.profile.user?.full_name ||
                  statusTarget.profile.professional_title}
              </span>
              .
            </p>

            {actionError && (
              <p className="text-xs text-red-600 bg-red-50 dark:bg-red-950/30 p-3 rounded-xl">
                {actionError}
              </p>
            )}

            <div className="grid grid-cols-2 gap-2">
              {ADMIN_ALLOWED_STATUSES.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() =>
                    setStatusTarget((prev) =>
                      prev ? { ...prev, nextStatus: opt.value } : null,
                    )
                  }
                  className={`px-3 py-2.5 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                    statusTarget.nextStatus === opt.value
                      ? "border-[var(--brand)] bg-[var(--brand)]/10 text-[var(--brand)]"
                      : "border-[var(--border-default)] text-[var(--text-secondary)] hover:bg-[var(--surface-alt)]"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={actionLoading}
                onClick={() => setStatusTarget(null)}
                className="px-4 py-2 rounded-xl border border-[var(--border-default)] text-sm font-semibold text-[var(--text-secondary)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={actionLoading}
                onClick={() => void handleConfirmStatusChange()}
                className="px-5 py-2 rounded-xl bg-[var(--brand)] text-white text-sm font-semibold hover:bg-[var(--brand-light)] cursor-pointer disabled:opacity-50"
              >
                {actionLoading ? "Updating..." : "Confirm Update"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
