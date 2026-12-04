import { useState, useEffect, useCallback } from "react"
import { useParams, useNavigate } from "react-router-dom"
import {
  fetchProfessionalByIdApi,
  updateProfessionalStatusApi,
  updateProfessionalFeaturedApi,
  resolveProfessionalAssetUrl,
  type ProfessionalProfileApiItem,
  type ProfessionalStatusValue,
} from "../../api/professionalApi"
import { PlatformIcon } from "../../components/CompanyProfile"

const STATUS_ACTIONS: {
  value: "pending" | "approved" | "rejected" | "suspended"
  label: string
  activeClass: string
}[] = [
  {
    value: "approved",
    label: "Approve",
    activeClass: "bg-emerald-600 text-white border-emerald-600",
  },
  {
    value: "pending",
    label: "Set Pending",
    activeClass: "bg-amber-600 text-white border-amber-600",
  },
  {
    value: "rejected",
    label: "Reject",
    activeClass: "bg-red-600 text-white border-red-600",
  },
  {
    value: "suspended",
    label: "Suspend",
    activeClass: "bg-orange-600 text-white border-orange-600",
  },
]

function getStatusBadgeMeta(status: ProfessionalStatusValue): {
  label: string
  headerClass: string
} {
  switch (status) {
    case "active":
      return {
        label: "Active",
        headerClass:
          "bg-emerald-500/20 text-emerald-300 border border-emerald-400/30",
      }
    case "approved":
      return {
        label: "Approved",
        headerClass:
          "bg-emerald-500/20 text-emerald-300 border border-emerald-400/30",
      }
    case "suspended":
      return {
        label: "Suspended",
        headerClass:
          "bg-orange-500/20 text-orange-300 border border-orange-400/30",
      }
    case "rejected":
      return {
        label: "Rejected",
        headerClass: "bg-red-500/20 text-red-300 border border-red-400/30",
      }
    case "pending":
    default:
      return {
        label: "Pending",
        headerClass:
          "bg-amber-500/20 text-amber-300 border border-amber-400/30",
      }
  }
}

export default function AdminProfessionalDetailsPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()

  const [profile, setProfile] = useState<ProfessionalProfileApiItem | null>(
    null,
  )
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)
  const [updatingStatus, setUpdatingStatus] = useState(false)
  const [updatingFeatured, setUpdatingFeatured] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)

  useEffect(() => {
    if (!successMessage) return
    const timer = setTimeout(() => setSuccessMessage(null), 4000)
    return () => clearTimeout(timer)
  }, [successMessage])

  const loadProfile = useCallback(async () => {
    if (!id) return
    setLoading(true)
    setError(null)
    try {
      const data = await fetchProfessionalByIdApi(id)
      if (data) {
        setProfile(data)
      } else {
        setProfile(null)
        setError(`Could not find a professional profile with ID "${id}".`)
      }
    } catch (err: unknown) {
      setProfile(null)
      setError(
        err instanceof Error
          ? err.message
          : "Failed to load professional profile.",
      )
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => {
    void loadProfile()
  }, [loadProfile])

  const handleStatusChange = async (
    nextStatus: "pending" | "approved" | "rejected" | "suspended",
  ) => {
    if (!profile || profile.status === nextStatus) return
    setUpdatingStatus(true)
    setActionError(null)

    try {
      const res = await updateProfessionalStatusApi(profile.id, nextStatus)
      if (res.success && res.data) {
        setProfile(res.data)
        setSuccessMessage(
          `Verification status updated to ${nextStatus.toUpperCase()}.`,
        )
      } else {
        setActionError(res.message || "Failed to update verification status.")
      }
    } catch (err: unknown) {
      setActionError(
        err instanceof Error
          ? err.message
          : "Failed to update verification status.",
      )
    } finally {
      setUpdatingStatus(false)
    }
  }

  const handleToggleFeatured = async () => {
    if (!profile) return
    setUpdatingFeatured(true)
    setActionError(null)

    try {
      const nextFeatured = !profile.is_featured
      const res = await updateProfessionalFeaturedApi(profile.id, nextFeatured)
      if (res.success && res.data) {
        setProfile(res.data)
        setSuccessMessage(
          nextFeatured
            ? "Professional marked as featured."
            : "Professional removed from featured.",
        )
      } else {
        setActionError(res.message || "Failed to update featured status.")
      }
    } catch (err: unknown) {
      setActionError(
        err instanceof Error
          ? err.message
          : "Failed to update featured status.",
      )
    } finally {
      setUpdatingFeatured(false)
    }
  }

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto py-24 text-center animate-fade-in">
        <div className="w-12 h-12 border-2 border-[var(--brand)]/30 border-t-[var(--brand)] rounded-full animate-spin mx-auto mb-4" />
        <p className="text-sm font-medium text-[var(--text-tertiary)]">
          Loading professional profile...
        </p>
      </div>
    )
  }

  if (error || !profile) {
    return (
      <div className="max-w-2xl mx-auto bg-[var(--surface)] rounded-2xl border border-[var(--border-light)] p-8 text-center animate-fade-in">
        <h1 className="font-serif text-2xl text-[var(--text-primary)] mb-2">
          Professional Profile Not Found
        </h1>
        <p className="text-sm text-[var(--text-tertiary)] mb-6">
          {error || `Could not find a professional profile with ID "${id}".`}
        </p>
        <div className="flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => navigate("/admin/professionals")}
            className="inline-flex items-center gap-2 text-sm font-semibold text-white bg-[var(--brand)] px-5 py-2.5 rounded-xl hover:bg-[var(--brand-light)] transition-colors cursor-pointer"
          >
            ← Back to Professional Management
          </button>
          <button
            type="button"
            onClick={() => void loadProfile()}
            className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--text-secondary)] border border-[var(--border-default)] px-5 py-2.5 rounded-xl hover:bg-[var(--surface-alt)] transition-colors cursor-pointer"
          >
            Retry
          </button>
        </div>
      </div>
    )
  }

  const badge = getStatusBadgeMeta(profile.status)
  const avatarUrl =
    resolveProfessionalAssetUrl(profile.profile_image_url) ||
    resolveProfessionalAssetUrl(profile.user?.profileImage)
  const licenseUrl = resolveProfessionalAssetUrl(profile.license_document_url)
  const fullName = profile.user?.full_name || profile.user?.name || "Member"

  return (
    <div className="max-w-5xl mx-auto space-y-6 animate-fade-in">
      <div className="flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => navigate("/admin/professionals")}
          className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--brand)] hover:text-[var(--brand-light)] cursor-pointer"
        >
          ← Back to Professional Management
        </button>
      </div>

      {successMessage && (
        <div className="bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/50 rounded-2xl px-5 py-3.5 text-sm text-emerald-700 dark:text-emerald-300">
          {successMessage}
        </div>
      )}

      {actionError && (
        <div className="bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/50 rounded-2xl px-5 py-3.5 text-sm text-red-700 dark:text-red-300">
          {actionError}
        </div>
      )}

      {/* Header Card */}
      <div className="bg-[var(--surface)] rounded-2xl border border-[var(--border-light)] overflow-hidden">
        <div className="bg-gradient-to-r from-[var(--brand-dark)] via-[#162746] to-[var(--brand)] p-6 sm:p-8 text-white">
          <div className="flex flex-col sm:flex-row sm:items-center gap-5">
            {avatarUrl ? (
              <img
                src={avatarUrl}
                alt={fullName}
                className="w-20 h-20 rounded-2xl object-cover ring-2 ring-white/20 shrink-0"
              />
            ) : (
              <div className="w-20 h-20 rounded-2xl bg-white/15 flex items-center justify-center text-2xl font-bold shrink-0">
                {fullName.charAt(0).toUpperCase()}
              </div>
            )}

            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="font-serif text-2xl sm:text-3xl font-bold text-white">
                  {fullName}
                </h1>
                <span
                  className={`px-3 py-1 rounded-full text-xs font-semibold ${badge.headerClass}`}
                >
                  {badge.label}
                </span>
                {profile.is_featured && (
                  <span className="px-3 py-1 rounded-full text-xs font-semibold bg-amber-400/20 text-amber-200 border border-amber-300/30">
                    ★ Featured
                  </span>
                )}
              </div>
              <p className="text-base font-medium text-[var(--accent)] mt-1">
                {profile.professional_title}
              </p>
              <p className="text-xs text-slate-300 mt-1">
                Account Email: {profile.user?.email || "—"}
              </p>
            </div>
          </div>
        </div>

        {/* Admin Verification Controls */}
        <div className="p-6 sm:p-8 border-b border-[var(--border-light)] bg-[var(--surface-alt)]/40 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-bold uppercase tracking-wider text-[var(--text-primary)]">
              Verification Status Management
            </h2>
            <p className="text-xs text-[var(--text-tertiary)] mt-0.5">
              Update this professional&apos;s verification status or featured
              visibility.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {STATUS_ACTIONS.map((action) => {
              const isCurrent = profile.status === action.value
              return (
                <button
                  key={action.value}
                  type="button"
                  disabled={updatingStatus || isCurrent}
                  onClick={() => void handleStatusChange(action.value)}
                  className={`px-4 py-2 rounded-xl border text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50 ${
                    isCurrent
                      ? action.activeClass
                      : "border-[var(--border-default)] bg-[var(--surface)] text-[var(--text-primary)] hover:bg-[var(--surface-alt)]"
                  }`}
                >
                  {action.label}
                </button>
              )
            })}
            <button
              type="button"
              disabled={updatingFeatured}
              onClick={() => void handleToggleFeatured()}
              className="px-4 py-2 rounded-xl border border-amber-400 bg-amber-50 dark:bg-amber-950/30 text-amber-700 dark:text-amber-300 text-xs font-semibold hover:brightness-95 cursor-pointer disabled:opacity-50"
            >
              {profile.is_featured ? "Unfeature" : "Mark Featured"}
            </button>
          </div>
        </div>

        {/* Profile Details */}
        <div className="p-6 sm:p-8 space-y-6">
          {profile.description && (
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-tertiary)] mb-2">
                Expertise &amp; Services
              </h3>
              <p className="text-sm text-[var(--text-secondary)] leading-relaxed whitespace-pre-line">
                {profile.description}
              </p>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-2 border-t border-[var(--border-light)]">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-tertiary)]">
                Category
              </p>
              <p className="text-sm text-[var(--text-primary)] mt-1">
                {profile.category?.name || "—"}
              </p>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-tertiary)]">
                Years of Experience
              </p>
              <p className="text-sm text-[var(--text-primary)] mt-1">
                {profile.years_of_experience !== null &&
                profile.years_of_experience !== undefined
                  ? `${profile.years_of_experience} years`
                  : "—"}
              </p>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-tertiary)]">
                Professional Email
              </p>
              <p className="text-sm text-[var(--text-primary)] mt-1">
                {profile.email || "—"}
              </p>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-tertiary)]">
                Phone Number
              </p>
              <p className="text-sm text-[var(--text-primary)] mt-1">
                {profile.phone_number || "—"}
              </p>
            </div>
            {profile.website && profile.website.trim() && (
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-tertiary)]">
                  Website
                </p>
                <a
                  href={
                    profile.website.startsWith("http")
                      ? profile.website
                      : `https://${profile.website}`
                  }
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm text-[var(--brand)] hover:underline mt-1 inline-block truncate max-w-full"
                >
                  {profile.website}
                </a>
              </div>
            )}
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-tertiary)]">
                Location
              </p>
              <p className="text-sm text-[var(--text-primary)] mt-1">
                {profile.location || "—"}
              </p>
            </div>
            <div className="sm:col-span-2 lg:col-span-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-tertiary)]">
                Address
              </p>
              <p className="text-sm text-[var(--text-primary)] mt-1">
                {profile.address || "—"}
              </p>
            </div>
          </div>

          {Array.isArray(profile.educational_background) &&
            profile.educational_background.length > 0 && (
              <div className="pt-4 border-t border-[var(--border-light)]">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-tertiary)] mb-3">
                  Educational Background &amp; Certifications
                </h3>
                <div className="flex flex-wrap gap-2">
                  {profile.educational_background.map((item, idx) => (
                    <span
                      key={`${item}-${idx}`}
                      className="px-3 py-1.5 rounded-xl bg-[var(--surface-alt)] border border-[var(--border-light)] text-xs font-medium text-[var(--text-primary)]"
                    >
                      {item}
                    </span>
                  ))}
                </div>
              </div>
            )}

          {licenseUrl && (
            <div className="pt-4 border-t border-[var(--border-light)]">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-tertiary)] mb-2">
                License / Certification Document
              </h3>
              <a
                href={licenseUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[var(--surface-alt)] border border-[var(--border-default)] text-sm font-medium text-[var(--brand)] hover:border-[var(--brand)]"
              >
                Open License Document ↗
              </a>
            </div>
          )}

          {Array.isArray(profile.social_media) &&
            profile.social_media.length > 0 && (
              <div className="pt-4 border-t border-[var(--border-light)]">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-tertiary)] mb-3">
                  Social Media
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {profile.social_media.map((sm) => (
                    <a
                      key={sm.id || sm.platform}
                      href={sm.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-2.5 px-4 py-2.5 rounded-xl bg-[var(--surface-alt)] border border-[var(--border-light)] hover:border-[var(--brand)]"
                    >
                      <PlatformIcon platform={sm.platform} />
                      <span className="text-xs font-semibold uppercase text-[var(--text-tertiary)]">
                        {sm.platform}
                      </span>
                      <span className="text-xs text-[var(--brand)] truncate">
                        {sm.link}
                      </span>
                    </a>
                  ))}
                </div>
              </div>
            )}
        </div>
      </div>
    </div>
  )
}
