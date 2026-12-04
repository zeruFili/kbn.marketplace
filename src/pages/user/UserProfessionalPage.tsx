import { useState, useEffect, useCallback, useRef } from "react"
import { useNavigate } from "react-router-dom"
import { useAuth } from "../../auth/AuthContext"
import {
  fetchMyProfessionalProfileApi,
  createProfessionalProfileApi,
  updateProfessionalProfileApi,
  upsertProfessionalSocialMediaApi,
  removeProfessionalSocialMediaApi,
  resolveProfessionalAssetUrl,
  type ProfessionalProfileApiItem,
  type ProfessionalStatusValue,
} from "../../api/professionalApi"
import {
  fetchActiveCategoriesApi,
  type CategoryApiItem,
} from "../../api/categoryApi"
import { PlatformIcon } from "../../components/CompanyProfile"

const SOCIAL_PLATFORMS = [
  { value: "linkedin", label: "LinkedIn" },
  { value: "telegram", label: "Telegram" },
  { value: "facebook", label: "Facebook" },
  { value: "x", label: "X (Twitter)" },
  { value: "instagram", label: "Instagram" },
  { value: "youtube", label: "YouTube" },
  { value: "tiktok", label: "TikTok" },
  { value: "whatsapp", label: "WhatsApp" },
  { value: "threads", label: "Threads" },
]

function getStatusBadge(status: ProfessionalStatusValue): {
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
    case "rejected":
      return {
        label: "Rejected",
        badgeClass:
          "bg-red-100 text-red-700 dark:bg-red-950/40 dark:text-red-300",
        dotClass: "bg-red-500",
      }
    case "suspended":
      return {
        label: "Suspended",
        badgeClass:
          "bg-orange-100 text-orange-700 dark:bg-orange-950/40 dark:text-orange-300",
        dotClass: "bg-orange-500",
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

interface ProfessionalFormState {
  category_id: string
  professional_title: string
  description: string
  years_of_experience: string
  educational_background: string[]
  phone_number: string
  email: string
  website: string
  location: string
  address: string
  social_media: { platform: string; link: string }[]
}

function buildInitialForm(
  profile: ProfessionalProfileApiItem | null,
  fallbackUser?: { email?: string; phone?: string } | null,
): ProfessionalFormState {
  return {
    category_id: profile?.category_id || profile?.category?.id || "",
    professional_title: profile?.professional_title || "",
    description: profile?.description || "",
    years_of_experience:
      profile?.years_of_experience !== null &&
      profile?.years_of_experience !== undefined
        ? String(profile.years_of_experience)
        : "",
    educational_background: Array.isArray(profile?.educational_background)
      ? profile.educational_background
      : [],
    phone_number: profile?.phone_number || fallbackUser?.phone || "",
    email: profile?.email || fallbackUser?.email || "",
    website: profile?.website || "",
    location: profile?.location || "",
    address: profile?.address || "",
    social_media: Array.isArray(profile?.social_media)
      ? profile.social_media.map((sm) => ({
          platform: sm.platform,
          link: sm.link,
        }))
      : [],
  }
}

export default function UserProfessionalPage({
  initialMode,
  standalone = false,
}: {
  initialMode?: "register" | "view"
  standalone?: boolean
}) {
  const { user } = useAuth()
  const navigate = useNavigate()

  const [profile, setProfile] = useState<ProfessionalProfileApiItem | null>(
    null,
  )
  const [categories, setCategories] = useState<CategoryApiItem[]>([])
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)

  // Form State (shared for both registration and editing)
  const [form, setForm] = useState<ProfessionalFormState>(() =>
    buildInitialForm(null, user),
  )
  const [eduInput, setEduInput] = useState("")
  const [imageFile, setImageFile] = useState<File | null>(null)
  const [imagePreview, setImagePreview] = useState<string>("")
  const [removeImage, setRemoveImage] = useState(false)
  const [licenseFile, setLicenseFile] = useState<File | null>(null)
  const [removeLicense, setRemoveLicense] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)

  // Form Social Media Input State
  const [formSocialPlatform, setFormSocialPlatform] = useState("linkedin")
  const [formSocialLink, setFormSocialLink] = useState("")

  // Social Media State (View Mode quick add)
  const [socialPlatform, setSocialPlatform] = useState("linkedin")
  const [socialLink, setSocialLink] = useState("")
  const [socialSaving, setSocialSaving] = useState(false)

  const imageInputRef = useRef<HTMLInputElement>(null)
  const licenseInputRef = useRef<HTMLInputElement>(null)

  const loadData = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [myProfile, activeCats] = await Promise.all([
        fetchMyProfessionalProfileApi(),
        fetchActiveCategoriesApi("professional"),
      ])
      setProfile(myProfile)
      setCategories(activeCats)
      setForm(buildInitialForm(myProfile, user))
      setImageFile(null)
      setLicenseFile(null)
      setRemoveImage(false)
      setRemoveLicense(false)
      setImagePreview(
        resolveProfessionalAssetUrl(myProfile?.profile_image_url) || "",
      )
      setEditing(myProfile === null)
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to load professional profile data.",
      )
    } finally {
      setLoading(false)
    }
  }, [user])

  useEffect(() => {
    void loadData()
  }, [loadData])

  useEffect(() => {
    if (!successMessage) return
    const timer = setTimeout(() => setSuccessMessage(null), 5000)
    return () => clearTimeout(timer)
  }, [successMessage])

  const updateField = <K extends keyof ProfessionalFormState>(
    key: K,
    value: ProfessionalFormState[K],
  ) => {
    setForm((prev) => ({ ...prev, [key]: value }))
    setFormError(null)
  }

  const handleAddEducation = () => {
    const trimmed = eduInput.trim()
    if (!trimmed) return
    if (!form.educational_background.includes(trimmed)) {
      updateField("educational_background", [
        ...form.educational_background,
        trimmed,
      ])
    }
    setEduInput("")
  }

  const handleRemoveEducation = (idx: number) => {
    updateField(
      "educational_background",
      form.educational_background.filter((_, i) => i !== idx),
    )
  }

  const handleAddFormSocialMedia = () => {
    const trimmed = formSocialLink.trim()
    if (!trimmed) return
    const existingIdx = form.social_media.findIndex(
      (sm) => sm.platform === formSocialPlatform,
    )
    if (existingIdx >= 0) {
      const next = [...form.social_media]
      next[existingIdx] = { platform: formSocialPlatform, link: trimmed }
      updateField("social_media", next)
    } else {
      updateField("social_media", [
        ...form.social_media,
        { platform: formSocialPlatform, link: trimmed },
      ])
    }
    setFormSocialLink("")
  }

  const handleRemoveFormSocialMedia = (platform: string) => {
    updateField(
      "social_media",
      form.social_media.filter((sm) => sm.platform !== platform),
    )
  }

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setImageFile(file)
    setRemoveImage(false)
    const reader = new FileReader()
    reader.onload = () => setImagePreview(reader.result as string)
    reader.readAsDataURL(file)
  }

  const handleLicenseChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setLicenseFile(file)
    setRemoveLicense(false)
  }

  const validateForm = (): string | null => {
    if (!form.professional_title.trim()) {
      return "Professional title is required."
    }
    if (form.professional_title.trim().length > 150) {
      return "Professional title must be 150 characters or fewer."
    }
    if (!form.category_id) {
      return "Please select a professional category."
    }
    if (form.years_of_experience.trim() !== "") {
      const yrs = Number(form.years_of_experience)
      if (!Number.isInteger(yrs) || yrs < 0 || yrs > 100) {
        return "Years of experience must be a whole number between 0 and 100."
      }
    }
    if (
      form.email.trim() !== "" &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())
    ) {
      return "Please enter a valid contact email address."
    }
    return null
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const validationError = validateForm()
    if (validationError) {
      setFormError(validationError)
      return
    }

    setSubmitting(true)
    setFormError(null)

    try {
      const formData = new FormData()
      formData.append("category_id", form.category_id)
      formData.append("professional_title", form.professional_title.trim())

      if (form.description.trim() || profile) {
        formData.append("description", form.description.trim())
      }
      if (form.years_of_experience.trim() !== "") {
        formData.append(
          "years_of_experience",
          String(Number(form.years_of_experience)),
        )
      }
      if (form.educational_background.length > 0 || profile) {
        formData.append(
          "educational_background",
          JSON.stringify(form.educational_background),
        )
      }
      if (form.phone_number.trim() || profile) {
        formData.append("phone_number", form.phone_number.trim())
      }
      if (form.email.trim() || profile) {
        formData.append("email", form.email.trim())
      }
      if (form.website.trim()) {
        formData.append("website", form.website.trim())
      } else if (profile) {
        formData.append("website", "")
      }
      if (form.location.trim() || profile) {
        formData.append("location", form.location.trim())
      }
      if (form.address.trim() || profile) {
        formData.append("address", form.address.trim())
      }

      const validSocialLinks = form.social_media
        .map((sm) => ({ platform: sm.platform, link: sm.link.trim() }))
        .filter((sm) => sm.link.length > 0)
      if (validSocialLinks.length > 0 || profile) {
        formData.append("social_media", JSON.stringify(validSocialLinks))
      }

      if (imageFile) {
        formData.append("profile_image_url", imageFile)
      } else if (removeImage && profile) {
        formData.append("remove_profile_image", "true")
      }

      if (licenseFile) {
        formData.append("license_document_url", licenseFile)
      } else if (removeLicense && profile) {
        formData.append("remove_license_document", "true")
      }

      if (profile) {
        const res = await updateProfessionalProfileApi(profile.id, formData)
        if (!res.success || !res.data) {
          setFormError(res.message || "Failed to update professional profile.")
          return
        }
        setProfile(res.data)
        setForm(buildInitialForm(res.data, user))
        setImageFile(null)
        setLicenseFile(null)
        setRemoveImage(false)
        setRemoveLicense(false)
        setImagePreview(
          resolveProfessionalAssetUrl(res.data.profile_image_url) || "",
        )
        setEditing(false)
        setSuccessMessage("Professional profile updated successfully.")
      } else {
        const res = await createProfessionalProfileApi(formData)
        if (!res.success || !res.data) {
          setFormError(
            res.message || "Failed to register professional profile.",
          )
          return
        }
        setProfile(res.data)
        setForm(buildInitialForm(res.data, user))
        setImageFile(null)
        setLicenseFile(null)
        setImagePreview(
          resolveProfessionalAssetUrl(res.data.profile_image_url) || "",
        )
        setEditing(false)
        setSuccessMessage("Professional profile registered successfully!")
        if (initialMode === "register" && !standalone) {
          navigate("/dashboard/professional", { replace: true })
        }
      }
    } catch (err: unknown) {
      setFormError(
        err instanceof Error
          ? err.message
          : "An unexpected error occurred while saving your profile.",
      )
    } finally {
      setSubmitting(false)
    }
  }

  const handleSaveSocialMedia = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!profile || !socialLink.trim()) return
    setSocialSaving(true)
    setFormError(null)
    try {
      const res = await upsertProfessionalSocialMediaApi(
        profile.id,
        socialPlatform,
        socialLink.trim(),
      )
      if (res.success) {
        const updated = await fetchMyProfessionalProfileApi()
        if (updated) setProfile(updated)
        setSocialLink("")
        setSuccessMessage("Social media link saved.")
      }
    } catch (err: unknown) {
      setFormError(
        err instanceof Error ? err.message : "Failed to save social media link.",
      )
    } finally {
      setSocialSaving(false)
    }
  }

  const handleRemoveSocialMedia = async (platform: string) => {
    if (!profile) return
    setSocialSaving(true)
    try {
      const res = await removeProfessionalSocialMediaApi(profile.id, platform)
      if (res.success) {
        const updated = await fetchMyProfessionalProfileApi()
        if (updated) setProfile(updated)
        setSuccessMessage("Social media link removed.")
      }
    } catch (err: unknown) {
      setFormError(
        err instanceof Error
          ? err.message
          : "Failed to remove social media link.",
      )
    } finally {
      setSocialSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="py-16 text-center text-[var(--text-tertiary)] flex flex-col items-center justify-center gap-3 animate-fade-in">
        <div className="w-8 h-8 border-2 border-[var(--brand)]/30 border-t-[var(--brand)] rounded-full animate-spin" />
        <p className="text-sm">Loading professional profile...</p>
      </div>
    )
  }

  const statusBadge = profile ? getStatusBadge(profile.status) : null
  const existingImageUrl = resolveProfessionalAssetUrl(
    profile?.profile_image_url,
  )
  const existingLicenseUrl = resolveProfessionalAssetUrl(
    profile?.license_document_url,
  )

  const content = (
    <div className="space-y-6 animate-fade-in">
      {standalone && (
        <div className="flex items-center justify-between mb-2">
          <button
            type="button"
            onClick={() => navigate("/")}
            className="inline-flex items-center gap-2 text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
          >
            <span>←</span> Home
          </button>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl text-[var(--text-primary)]">
            {profile ? "Professional Profile" : "Register as a Professional"}
          </h1>
          <p className="text-sm text-[var(--text-tertiary)] mt-1">
            {profile
              ? "View and manage your individual professional profile in the KBN network."
              : "Create your professional profile to showcase your expertise and services."}
          </p>
        </div>

        {profile && !editing && (
          <button
            type="button"
            onClick={() => {
              setForm(buildInitialForm(profile, user))
              setImagePreview(existingImageUrl || "")
              setRemoveImage(false)
              setRemoveLicense(false)
              setImageFile(null)
              setLicenseFile(null)
              setFormError(null)
              setEditing(true)
            }}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[var(--brand)] text-white text-sm font-semibold hover:bg-[var(--brand-light)] transition-colors cursor-pointer shrink-0"
          >
            Edit Profile
          </button>
        )}
      </div>

      {error && (
        <div className="bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/50 rounded-2xl p-4 flex items-center justify-between gap-4">
          <p className="text-sm text-red-700 dark:text-red-300">{error}</p>
          <button
            type="button"
            onClick={() => void loadData()}
            className="text-xs font-semibold text-red-700 underline cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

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

      {initialMode === "register" && profile && !editing && (
        <div className="bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900/50 rounded-2xl px-5 py-3.5 text-sm text-blue-700 dark:text-blue-300">
          You already have a registered professional profile. You can view or
          update your details below.
        </div>
      )}

      {/* Profile View Mode */}
      {profile && !editing ? (
        <div className="space-y-6">
          <div className="bg-[var(--surface)] rounded-2xl border border-[var(--border-light)] overflow-hidden">
            <div className="bg-gradient-to-r from-[var(--brand-dark)] via-[#162746] to-[var(--brand)] px-6 sm:px-8 py-6 text-white">
              <div className="flex flex-col sm:flex-row sm:items-center gap-5">
                {existingImageUrl ? (
                  <img
                    src={existingImageUrl}
                    alt={profile.professional_title}
                    className="w-20 h-20 rounded-2xl object-cover ring-2 ring-white/20 bg-white/10 shrink-0"
                  />
                ) : (
                  <div className="w-20 h-20 rounded-2xl bg-white/15 flex items-center justify-center text-2xl font-bold text-white shrink-0">
                    {(user?.name || profile.professional_title)
                      .charAt(0)
                      .toUpperCase()}
                  </div>
                )}

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h2 className="font-serif text-2xl font-bold text-white truncate">
                      {profile.user?.full_name || user?.name}
                    </h2>
                    {statusBadge && (
                      <span
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${statusBadge.badgeClass}`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${statusBadge.dotClass}`}
                        />
                        {statusBadge.label}
                      </span>
                    )}
                    {profile.is_featured && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-400/20 text-amber-200 border border-amber-300/30">
                        ★ Featured
                      </span>
                    )}
                  </div>
                  <p className="text-base font-medium text-[var(--accent)] mt-1">
                    {profile.professional_title}
                  </p>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-300 mt-2">
                    {profile.category?.name && (
                      <span>Category: {profile.category.name}</span>
                    )}
                    {profile.years_of_experience !== null &&
                      profile.years_of_experience !== undefined && (
                        <span>
                          {profile.years_of_experience} year
                          {profile.years_of_experience === 1 ? "" : "s"}{" "}
                          experience
                        </span>
                      )}
                    {profile.location && <span>📍 {profile.location}</span>}
                  </div>
                </div>
              </div>
            </div>

            <div className="p-6 sm:p-8 space-y-6">
              {profile.description && (
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-tertiary)] mb-2">
                    About & Expertise
                  </h3>
                  <p className="text-sm text-[var(--text-secondary)] leading-relaxed whitespace-pre-line">
                    {profile.description}
                  </p>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-2 border-t border-[var(--border-light)]">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-tertiary)]">
                    Contact Email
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
                <div className="sm:col-span-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-tertiary)]">
                    Office / Business Address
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
                      Educational Background & Certifications
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      {profile.educational_background.map((item, idx) => (
                        <span
                          key={`${item}-${idx}`}
                          className="inline-flex items-center px-3 py-1.5 rounded-xl bg-[var(--surface-alt)] border border-[var(--border-light)] text-xs font-medium text-[var(--text-primary)]"
                        >
                          {item}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

              {existingLicenseUrl && (
                <div className="pt-4 border-t border-[var(--border-light)]">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-tertiary)] mb-2">
                    License / Certification Document
                  </h3>
                  <a
                    href={existingLicenseUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[var(--surface-alt)] border border-[var(--border-default)] text-sm font-medium text-[var(--brand)] hover:border-[var(--brand)] transition-colors"
                  >
                    View Uploaded License Document ↗
                  </a>
                </div>
              )}
            </div>
          </div>

          {/* Social Media Section */}
          <div className="bg-[var(--surface)] rounded-2xl border border-[var(--border-light)] p-6 sm:p-8 space-y-5">
            <div>
              <h3 className="font-serif text-lg text-[var(--text-primary)]">
                Professional Social Media Links
              </h3>
              <p className="text-xs text-[var(--text-tertiary)] mt-1">
                Add or update social links displayed on your professional
                profile.
              </p>
            </div>

            {Array.isArray(profile.social_media) &&
              profile.social_media.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {profile.social_media.map((sm) => (
                    <div
                      key={sm.id || sm.platform}
                      className="flex items-center justify-between gap-3 px-4 py-2.5 rounded-xl bg-[var(--surface-alt)] border border-[var(--border-light)]"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <PlatformIcon platform={sm.platform} />
                        <div className="min-w-0">
                          <p className="text-xs font-semibold uppercase text-[var(--text-tertiary)]">
                            {sm.platform}
                          </p>
                          <a
                            href={sm.link}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-xs text-[var(--brand)] hover:underline truncate block"
                          >
                            {sm.link}
                          </a>
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={socialSaving}
                        onClick={() => void handleRemoveSocialMedia(sm.platform)}
                        className="text-xs font-semibold text-red-600 hover:text-red-700 cursor-pointer disabled:opacity-50"
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
              )}

            <form
              onSubmit={handleSaveSocialMedia}
              className="flex flex-col sm:flex-row gap-3"
            >
              <div className="relative sm:w-44 shrink-0">
                <select
                  value={socialPlatform}
                  onChange={(e) => setSocialPlatform(e.target.value)}
                  className="w-full appearance-none pl-3.5 pr-9 py-2.5 rounded-xl border border-[var(--border-default)] bg-[var(--surface)] text-sm text-[var(--text-primary)] cursor-pointer focus:outline-none focus:ring-2 focus:ring-[var(--brand)]"
                >
                  {SOCIAL_PLATFORMS.map((p) => (
                    <option key={p.value} value={p.value}>
                      {p.label}
                    </option>
                  ))}
                </select>
                <svg
                  className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--text-tertiary)]"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M19 9l-7 7-7-7"
                  />
                </svg>
              </div>
              <input
                type="text"
                value={socialLink}
                onChange={(e) => setSocialLink(e.target.value)}
                placeholder="https://linkedin.com/in/your-profile"
                className="flex-1 px-3.5 py-2.5 rounded-xl border border-[var(--border-default)] bg-[var(--surface)] text-sm text-[var(--text-primary)]"
              />
              <button
                type="submit"
                disabled={socialSaving || !socialLink.trim()}
                className="px-5 py-2.5 rounded-xl bg-[var(--brand)] text-white text-sm font-semibold hover:bg-[var(--brand-light)] transition-colors disabled:opacity-50 cursor-pointer"
              >
                {socialSaving ? "Saving..." : "Save Link"}
              </button>
            </form>
          </div>
        </div>
      ) : (
        /* Shared Registration & Edit Form */
        <form
          onSubmit={handleSubmit}
          className="bg-[var(--surface)] rounded-2xl border border-[var(--border-light)] p-6 sm:p-8 space-y-6"
        >
          {formError && (
            <div className="bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/50 rounded-xl px-4 py-3 text-sm text-red-700 dark:text-red-300">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)] mb-1.5">
                Professional Title *
              </label>
              <input
                type="text"
                required
                maxLength={150}
                value={form.professional_title}
                onChange={(e) =>
                  updateField("professional_title", e.target.value)
                }
                placeholder="e.g. Corporate Lawyer, Cardiologist, CPA, Architect"
                className="w-full px-4 py-2.5 rounded-xl border border-[var(--border-default)] bg-[var(--surface)] text-sm text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--brand)]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)] mb-1.5">
                Professional Category *
              </label>
              <select
                required
                value={form.category_id}
                onChange={(e) => updateField("category_id", e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl border border-[var(--border-default)] bg-[var(--surface)] text-sm text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--brand)]"
              >
                <option value="">Select a professional category...</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
              {categories.length === 0 && (
                <p className="text-xs text-amber-600 mt-1">
                  No active professional categories available yet.
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)] mb-1.5">
                Years of Experience
              </label>
              <input
                type="number"
                min={0}
                max={100}
                value={form.years_of_experience}
                onChange={(e) =>
                  updateField("years_of_experience", e.target.value)
                }
                placeholder="e.g. 8"
                className="w-full px-4 py-2.5 rounded-xl border border-[var(--border-default)] bg-[var(--surface)] text-sm text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--brand)]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)] mb-1.5">
                Contact Phone Number
              </label>
              <input
                type="text"
                maxLength={30}
                value={form.phone_number}
                onChange={(e) => updateField("phone_number", e.target.value)}
                placeholder="+251911000000"
                className="w-full px-4 py-2.5 rounded-xl border border-[var(--border-default)] bg-[var(--surface)] text-sm text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--brand)]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)] mb-1.5">
                Contact Email
              </label>
              <input
                type="email"
                maxLength={255}
                value={form.email}
                onChange={(e) => updateField("email", e.target.value)}
                placeholder="professional@example.com"
                className="w-full px-4 py-2.5 rounded-xl border border-[var(--border-default)] bg-[var(--surface)] text-sm text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--brand)]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)] mb-1.5">
                Website <span className="text-[var(--text-tertiary)] font-normal lowercase">(optional)</span>
              </label>
              <input
                type="text"
                maxLength={255}
                value={form.website}
                onChange={(e) => updateField("website", e.target.value)}
                placeholder="https://example.com"
                className="w-full px-4 py-2.5 rounded-xl border border-[var(--border-default)] bg-[var(--surface)] text-sm text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--brand)]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)] mb-1.5">
                City / Location
              </label>
              <input
                type="text"
                maxLength={255}
                value={form.location}
                onChange={(e) => updateField("location", e.target.value)}
                placeholder="e.g. Addis Ababa"
                className="w-full px-4 py-2.5 rounded-xl border border-[var(--border-default)] bg-[var(--surface)] text-sm text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--brand)]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)] mb-1.5">
                Office / Business Address
              </label>
              <input
                type="text"
                value={form.address}
                onChange={(e) => updateField("address", e.target.value)}
                placeholder="Building, street, sub-city"
                className="w-full px-4 py-2.5 rounded-xl border border-[var(--border-default)] bg-[var(--surface)] text-sm text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--brand)]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)] mb-1.5">
              Description & Services Offered
            </label>
            <textarea
              rows={4}
              value={form.description}
              onChange={(e) => updateField("description", e.target.value)}
              placeholder="Describe your expertise, specializations, and services offered..."
              className="w-full px-4 py-2.5 rounded-xl border border-[var(--border-default)] bg-[var(--surface)] text-sm text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--brand)]"
            />
          </div>

          {/* Educational Background */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)] mb-1.5">
              Educational Background & Certifications
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={eduInput}
                onChange={(e) => setEduInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault()
                    handleAddEducation()
                  }
                }}
                placeholder="e.g. LL.M. in Corporate Law - Addis Ababa University"
                className="flex-1 px-4 py-2.5 rounded-xl border border-[var(--border-default)] bg-[var(--surface)] text-sm text-[var(--text-primary)]"
              />
              <button
                type="button"
                onClick={handleAddEducation}
                className="px-4 py-2.5 rounded-xl border border-[var(--border-default)] text-sm font-semibold text-[var(--text-primary)] hover:bg-[var(--surface-alt)] cursor-pointer"
              >
                Add
              </button>
            </div>
            {form.educational_background.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-3">
                {form.educational_background.map((item, idx) => (
                  <span
                    key={`${item}-${idx}`}
                    className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[var(--surface-alt)] border border-[var(--border-light)] text-xs font-medium text-[var(--text-primary)]"
                  >
                    <span>{item}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveEducation(idx)}
                      className="text-[var(--text-tertiary)] hover:text-red-600 cursor-pointer"
                    >
                      ✕
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Social Media Links in Registration & Edit Form */}
          <div className="pt-2 border-t border-[var(--border-light)] space-y-3">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                Professional Social Media Links{" "}
                <span className="text-[var(--text-tertiary)] font-normal lowercase">
                  (optional)
                </span>
              </label>
              <p className="text-xs text-[var(--text-tertiary)] mt-0.5">
                Add links to your LinkedIn, Telegram, or other professional profiles.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <div className="relative sm:w-44 shrink-0">
                <select
                  value={formSocialPlatform}
                  onChange={(e) => setFormSocialPlatform(e.target.value)}
                  className="w-full appearance-none pl-3.5 pr-9 py-2.5 rounded-xl border border-[var(--border-default)] bg-[var(--surface)] text-sm text-[var(--text-primary)] cursor-pointer focus:outline-none focus:ring-2 focus:ring-[var(--brand)]"
                >
                  {SOCIAL_PLATFORMS.map((p) => (
                    <option key={p.value} value={p.value}>
                      {p.label}
                    </option>
                  ))}
                </select>
                <svg
                  className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--text-tertiary)]"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M19 9l-7 7-7-7"
                  />
                </svg>
              </div>
              <input
                type="text"
                value={formSocialLink}
                onChange={(e) => setFormSocialLink(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault()
                    handleAddFormSocialMedia()
                  }
                }}
                placeholder="https://linkedin.com/in/your-profile"
                className="flex-1 px-4 py-2.5 rounded-xl border border-[var(--border-default)] bg-[var(--surface)] text-sm text-[var(--text-primary)]"
              />
              <button
                type="button"
                onClick={handleAddFormSocialMedia}
                disabled={!formSocialLink.trim()}
                className="px-4 py-2.5 rounded-xl border border-[var(--border-default)] text-sm font-semibold text-[var(--text-primary)] hover:bg-[var(--surface-alt)] disabled:opacity-50 cursor-pointer"
              >
                Add Link
              </button>
            </div>

            {form.social_media.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {form.social_media.map((sm) => (
                  <div
                    key={sm.platform}
                    className="flex items-center justify-between gap-2 px-3.5 py-2 rounded-xl bg-[var(--surface-alt)] border border-[var(--border-light)]"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <PlatformIcon platform={sm.platform} />
                      <div className="min-w-0">
                        <p className="text-[10px] font-bold uppercase text-[var(--text-tertiary)]">
                          {sm.platform}
                        </p>
                        <p className="text-xs text-[var(--text-primary)] truncate">
                          {sm.link}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveFormSocialMedia(sm.platform)}
                      className="text-xs font-semibold text-red-600 hover:text-red-700 cursor-pointer shrink-0"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Uploads */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-2 border-t border-[var(--border-light)]">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)] mb-2">
                Profile Image
              </label>
              <div className="flex items-center gap-4">
                {imagePreview && !removeImage ? (
                  <img
                    src={imagePreview}
                    alt="Preview"
                    className="w-16 h-16 rounded-xl object-cover border border-[var(--border-light)]"
                  />
                ) : (
                  <div className="w-16 h-16 rounded-xl bg-[var(--surface-alt)] border border-dashed border-[var(--border-default)] flex items-center justify-center text-xs text-[var(--text-tertiary)]">
                    No image
                  </div>
                )}
                <div className="flex flex-col gap-1.5">
                  <input
                    ref={imageInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleImageChange}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => imageInputRef.current?.click()}
                    className="px-3.5 py-1.5 rounded-lg border border-[var(--border-default)] text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--surface-alt)] cursor-pointer"
                  >
                    Upload Photo
                  </button>
                  {(imagePreview || imageFile) && !removeImage && (
                    <button
                      type="button"
                      onClick={() => {
                        setImageFile(null)
                        setImagePreview("")
                        setRemoveImage(true)
                      }}
                      className="text-xs text-red-600 hover:underline text-left cursor-pointer"
                    >
                      Remove Photo
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)] mb-2">
                License / Certification Document
              </label>
              <div className="flex flex-col gap-2">
                <input
                  ref={licenseInputRef}
                  type="file"
                  onChange={handleLicenseChange}
                  className="hidden"
                />
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => licenseInputRef.current?.click()}
                    className="px-3.5 py-1.5 rounded-lg border border-[var(--border-default)] text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--surface-alt)] cursor-pointer"
                  >
                    Upload License Document
                  </button>
                  {licenseFile ? (
                    <span className="text-xs text-emerald-600 truncate max-w-[180px]">
                      {licenseFile.name}
                    </span>
                  ) : existingLicenseUrl && !removeLicense ? (
                    <a
                      href={existingLicenseUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs text-[var(--brand)] hover:underline"
                    >
                      Current document ↗
                    </a>
                  ) : null}
                </div>
                {(licenseFile || (existingLicenseUrl && !removeLicense)) && (
                  <button
                    type="button"
                    onClick={() => {
                      setLicenseFile(null)
                      setRemoveLicense(true)
                    }}
                    className="text-xs text-red-600 hover:underline text-left cursor-pointer"
                  >
                    Remove Document
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-end gap-3 pt-4 border-t border-[var(--border-light)]">
            {profile && (
              <button
                type="button"
                onClick={() => {
                  setEditing(false)
                  setFormError(null)
                }}
                className="w-full sm:w-auto px-5 py-2.5 rounded-xl border border-[var(--border-default)] text-sm font-semibold text-[var(--text-secondary)] hover:bg-[var(--surface-alt)] cursor-pointer"
              >
                Cancel
              </button>
            )}
            <button
              type="submit"
              disabled={submitting}
              className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-[var(--brand)] text-white text-sm font-semibold hover:bg-[var(--brand-light)] transition-colors disabled:opacity-50 cursor-pointer"
            >
              {submitting
                ? "Saving..."
                : profile
                  ? "Save Changes"
                  : "Register Professional Profile"}
            </button>
          </div>
        </form>
      )}
    </div>
  )

  if (standalone) {
    return (
      <div className="min-h-screen bg-[var(--surface-alt)] py-10 px-4 md:px-8">
        <div className="max-w-3xl mx-auto">{content}</div>
      </div>
    )
  }

  return content
}
