import { useState, useEffect, useCallback } from "react"
import { useParams, useNavigate } from "react-router-dom"
import Navbar from "../components/Navbar"
import { PlatformIcon } from "../components/CompanyProfile"
import { truncateDescription, usePageSeo } from "../utils/seo"
import {
  fetchProfessionalsApi,
  fetchProfessionalByIdApi,
  resolveProfessionalAssetUrl,
  type ProfessionalProfileApiItem,
} from "../api/professionalApi"
import {
  fetchActiveCategoriesApi,
  type CategoryApiItem,
} from "../api/categoryApi"

export default function ProfessionalsPage() {
  const { id } = useParams<{ id?: string }>()
  const navigate = useNavigate()

  const [professionals, setProfessionals] = useState<
    ProfessionalProfileApiItem[]
  >([])
  const [categories, setCategories] = useState<CategoryApiItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [search, setSearch] = useState("")
  const [debouncedSearch, setDebouncedSearch] = useState("")
  const [categoryId, setCategoryId] = useState<string>("")
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [total, setTotal] = useState(0)
  const limit = 12

  const [selected, setSelected] = useState<ProfessionalProfileApiItem | null>(
    null,
  )
  const [loadingSelected, setLoadingSelected] = useState(false)

  const selectedName =
    selected?.user?.full_name ||
    selected?.user?.name ||
    selected?.professional_title ||
    "Professional"
  const selectedImage =
    resolveProfessionalAssetUrl(selected?.profile_image_url) ||
    resolveProfessionalAssetUrl(selected?.user?.profileImage)

  usePageSeo(
    id && selected
      ? {
          title: `${selectedName} | Kingdom Builders Network`,
          description: truncateDescription(
            selected.description,
            `${selectedName}${selected.professional_title ? ` — ${selected.professional_title}` : ""} on Kingdom Builders Network.`,
          ),
          path: `/professionals/${id}`,
          robots: "index, follow",
          ogType: "profile",
          image: selectedImage || undefined,
        }
      : null,
  )

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search)
      setPage(1)
    }, 350)
    return () => clearTimeout(timer)
  }, [search])

  useEffect(() => {
    fetchActiveCategoriesApi("professional")
      .then((cats) => setCategories(cats))
      .catch(() => {})
  }, [])

  const loadProfessionals = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetchProfessionalsApi({
        page,
        limit,
        search: debouncedSearch.trim() || undefined,
        category_id: categoryId || undefined,
      })
      setProfessionals(res.data)
      setTotal(res.meta.total)
      setTotalPages(res.meta.totalPages)
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "Failed to load professionals.",
      )
    } finally {
      setLoading(false)
    }
  }, [page, debouncedSearch, categoryId])

  useEffect(() => {
    if (!id) {
      setSelected(null)
      void loadProfessionals()
      return
    }

    setLoadingSelected(true)
    fetchProfessionalByIdApi(id)
      .then((data) => {
        setSelected(data)
      })
      .catch(() => {
        setSelected(null)
      })
      .finally(() => setLoadingSelected(false))
  }, [id, loadProfessionals])

  if (id) {
    const avatarUrl =
      resolveProfessionalAssetUrl(selected?.profile_image_url) ||
      resolveProfessionalAssetUrl(selected?.user?.profileImage)
    const fullName =
      selected?.user?.full_name ||
      selected?.user?.name ||
      selected?.professional_title ||
      "Professional"

    return (
      <div className="min-h-screen bg-[var(--surface-alt)]">
        <Navbar />
        <main className="max-w-5xl mx-auto px-4 md:px-8 py-8 space-y-6">
          <button
            type="button"
            onClick={() => navigate("/professionals")}
            className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--brand)] hover:text-[var(--brand-light)] cursor-pointer"
          >
            ← Back to Professionals
          </button>

          {loadingSelected ? (
            <div className="py-20 text-center">
              <div className="w-10 h-10 border-2 border-[var(--brand)]/30 border-t-[var(--brand)] rounded-full animate-spin mx-auto mb-3" />
              <p className="text-sm text-[var(--text-tertiary)]">
                Loading professional profile...
              </p>
            </div>
          ) : !selected ? (
            <div className="bg-[var(--surface)] rounded-2xl border border-[var(--border-light)] p-10 text-center">
              <h1 className="font-serif text-2xl text-[var(--text-primary)]">
                Professional Not Found
              </h1>
              <p className="text-sm text-[var(--text-tertiary)] mt-2">
                This profile could not be found or is no longer available.
              </p>
            </div>
          ) : (
            <div className="bg-[var(--surface)] rounded-2xl border border-[var(--border-light)] overflow-hidden">
              <div className="bg-gradient-to-r from-[var(--brand-dark)] via-[#162746] to-[var(--brand)] p-6 sm:p-8 text-white">
                <div className="flex flex-col sm:flex-row sm:items-center gap-6">
                  {avatarUrl ? (
                    <img
                      src={avatarUrl}
                      alt={fullName}
                      className="w-28 h-28 sm:w-36 sm:h-36 rounded-2xl object-cover object-center ring-2 ring-white/25 shadow-lg shrink-0"
                    />
                  ) : (
                    <div className="w-28 h-28 sm:w-36 sm:h-36 rounded-2xl bg-white/15 flex items-center justify-center text-4xl font-bold shrink-0">
                      {fullName.charAt(0).toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0">
                    <h1 className="font-serif text-2xl sm:text-3xl font-bold text-white">
                      {fullName}
                    </h1>
                    <p className="text-base font-medium text-[var(--accent)] mt-1">
                      {selected.professional_title}
                    </p>
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-300 mt-2">
                      {selected.category?.name && (
                        <span>{selected.category.name}</span>
                      )}
                      {selected.years_of_experience !== null &&
                        selected.years_of_experience !== undefined && (
                          <span>
                            {selected.years_of_experience} year
                            {selected.years_of_experience === 1 ? "" : "s"}{" "}
                            experience
                          </span>
                        )}
                      {selected.location && <span>📍 {selected.location}</span>}
                    </div>
                  </div>
                </div>
              </div>

              <div className="p-6 sm:p-8 space-y-6">
                {selected.description && (
                  <div>
                    <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--text-tertiary)] mb-2">
                      About &amp; Expertise
                    </h2>
                    <p className="text-sm text-[var(--text-secondary)] leading-relaxed whitespace-pre-line">
                      {selected.description}
                    </p>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-4 border-t border-[var(--border-light)]">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-tertiary)]">
                      Email
                    </p>
                    <p className="text-sm text-[var(--text-primary)] mt-1">
                      {selected.email || "—"}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-tertiary)]">
                      Phone
                    </p>
                    <p className="text-sm text-[var(--text-primary)] mt-1">
                      {selected.phone_number || "—"}
                    </p>
                  </div>
                  {selected.website && selected.website.trim() && (
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-tertiary)]">
                        Website
                      </p>
                      <a
                        href={
                          selected.website.startsWith("http")
                            ? selected.website
                            : `https://${selected.website}`
                        }
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sm text-[var(--brand)] hover:underline mt-1 inline-block truncate max-w-full"
                      >
                        {selected.website}
                      </a>
                    </div>
                  )}
                </div>

                {Array.isArray(selected.educational_background) &&
                  selected.educational_background.length > 0 && (
                    <div className="pt-4 border-t border-[var(--border-light)]">
                      <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--text-tertiary)] mb-3">
                        Educational Background &amp; Certifications
                      </h2>
                      <div className="flex flex-wrap gap-2">
                        {selected.educational_background.map((item, idx) => (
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

                {Array.isArray(selected.social_media) &&
                  selected.social_media.length > 0 && (
                    <div className="pt-4 border-t border-[var(--border-light)]">
                      <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--text-tertiary)] mb-3">
                        Social Media
                      </h2>
                      <div className="flex flex-wrap gap-3">
                        {selected.social_media.map((sm) => (
                          <a
                            key={sm.id || sm.platform}
                            href={sm.link}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[var(--surface-alt)] border border-[var(--border-light)] hover:border-[var(--brand)] text-xs font-medium text-[var(--text-primary)]"
                          >
                            <PlatformIcon platform={sm.platform} />
                            <span className="capitalize">{sm.platform}</span>
                          </a>
                        ))}
                      </div>
                    </div>
                  )}
              </div>
            </div>
          )}
        </main>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[var(--surface-alt)]">
      <Navbar />

      <div className="bg-[var(--brand-dark)] py-8 md:py-12">
        <div className="max-w-7xl mx-auto px-4 md:px-8 flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-[var(--accent)] mb-2">
              Directory
            </p>
            <h1 className="font-serif text-3xl md:text-5xl text-white mb-3">
              Professionals
            </h1>
            <p className="text-[#94A3B8] text-lg max-w-2xl">
              Connect with vetted Christian professionals across industries.
            </p>
          </div>
        </div>
      </div>

      <main className="max-w-7xl mx-auto px-4 md:px-8 py-8 space-y-8">

        {/* Search & Category Filter */}
        <div className="bg-[var(--surface)] rounded-2xl border border-[var(--border-light)] p-4 flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, title, location..."
            className="flex-1 px-4 py-2.5 rounded-xl border border-[var(--border-default)] bg-[var(--surface)] text-sm text-[var(--text-primary)]"
          />
          <div className="relative sm:w-64 shrink-0">
            <select
              value={categoryId}
              onChange={(e) => {
                setCategoryId(e.target.value)
                setPage(1)
              }}
              className="w-full appearance-none pl-4 pr-10 py-2.5 rounded-xl border border-[var(--border-default)] bg-[var(--surface)] text-sm text-[var(--text-primary)] cursor-pointer focus:outline-none focus:ring-2 focus:ring-[var(--brand)]"
            >
              <option value="">All Professional Categories</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
            <svg
              className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--text-tertiary)]"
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
        </div>

        {loading ? (
          <div className="py-20 text-center">
            <div className="w-10 h-10 border-2 border-[var(--brand)]/30 border-t-[var(--brand)] rounded-full animate-spin mx-auto mb-3" />
            <p className="text-sm text-[var(--text-tertiary)]">
              Loading professionals...
            </p>
          </div>
        ) : error ? (
          <div className="bg-[var(--surface)] rounded-2xl border border-red-200 p-8 text-center">
            <p className="text-sm text-red-600 mb-3">{error}</p>
            <button
              type="button"
              onClick={() => void loadProfessionals()}
              className="px-4 py-2 rounded-xl bg-[var(--brand)] text-white text-xs font-semibold cursor-pointer"
            >
              Retry
            </button>
          </div>
        ) : professionals.length === 0 ? (
          <div className="bg-[var(--surface)] rounded-2xl border border-[var(--border-light)] p-12 text-center">
            <h2 className="font-serif text-xl text-[var(--text-primary)]">
              No professionals found
            </h2>
            <p className="text-sm text-[var(--text-tertiary)] mt-1">
              Try adjusting your search or category filter.
            </p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {professionals.map((prof) => {
                const avatarUrl =
                  resolveProfessionalAssetUrl(prof.profile_image_url) ||
                  resolveProfessionalAssetUrl(prof.user?.profileImage)
                const fullName =
                  prof.user?.full_name || prof.user?.name || "Member"

                return (
                  <div
                    key={prof.id}
                    onClick={() => navigate(`/professionals/${prof.id}`)}
                    className="bg-[var(--surface)] rounded-2xl border border-[var(--border-light)] hover:border-[var(--brand)]/40 p-5 shadow-xs hover:shadow-md transition-all cursor-pointer flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center gap-4">
                        {avatarUrl ? (
                          <img
                            src={avatarUrl}
                            alt={fullName}
                            className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl object-cover object-center border border-[var(--border-light)] shrink-0"
                          />
                        ) : (
                          <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-[var(--brand)] text-white text-2xl font-bold flex items-center justify-center shrink-0">
                            {fullName.charAt(0).toUpperCase()}
                          </div>
                        )}
                        <div className="min-w-0">
                          <h2 className="font-serif text-lg font-semibold text-[var(--text-primary)] truncate">
                            {fullName}
                          </h2>
                          <p className="text-xs font-semibold text-[var(--brand)] truncate">
                            {prof.professional_title}
                          </p>
                        </div>
                      </div>

                      {prof.description && (
                        <p className="text-xs text-[var(--text-secondary)] line-clamp-2 leading-relaxed">
                          {prof.description}
                        </p>
                      )}
                    </div>

                    <div className="pt-1 flex items-center justify-between text-xs text-[var(--text-tertiary)]">
                      <span className="truncate font-semibold text-[var(--accent-dark)] dark:text-[var(--accent)]">
                        {prof.category?.name || "Professional"}
                      </span>
                    </div>
                  </div>
                )
              })}
            </div>

            {totalPages > 1 && (
              <div className="flex items-center justify-between pt-4 border-t border-[var(--border-light)]">
                <p className="text-xs text-[var(--text-tertiary)]">
                  Page {page} of {totalPages}
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="px-3.5 py-1.5 rounded-lg border border-[var(--border-default)] text-xs font-semibold disabled:opacity-40 cursor-pointer"
                  >
                    Previous
                  </button>
                  <button
                    type="button"
                    disabled={page >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className="px-3.5 py-1.5 rounded-lg border border-[var(--border-default)] text-xs font-semibold disabled:opacity-40 cursor-pointer"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  )
}
