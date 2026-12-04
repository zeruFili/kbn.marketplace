import { useState, useMemo, useEffect, useCallback } from "react"
import { useNavigate } from "react-router-dom"
import Navbar from "../components/Navbar"
import { CompanyCard } from "../components/CompanyProfile"
import {
  fetchCompanies,
} from "../api/companyApi"
import {
  fetchActiveCategoriesApi,
  type CategoryApiItem,
} from "../api/categoryApi"
import type { Company } from "../data/companies"

export default function CompaniesPage({
  title = "All Members",
  onSelectCompany,
}: {
  title?: string
  onSelectCompany?: (c: Company) => void
} = {}) {
  const navigate = useNavigate()
  const [dirSearch, setDirSearch] = useState("")
  const [categoryId, setCategoryId] = useState("")
  const [categories, setCategories] = useState<CategoryApiItem[]>([])
  const [allCompanies, setAllCompanies] = useState<Company[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetchActiveCategoriesApi("company")
      .then((cats) => setCategories(cats))
      .catch(() => {})
  }, [])

  const loadData = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const compRes = await fetchCompanies({
        limit: 100,
        is_active: true,
        categoryId: categoryId || undefined,
      })
      setAllCompanies(compRes.companies)
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "Failed to load directory companies."
      )
    } finally {
      setLoading(false)
    }
  }, [categoryId])

  useEffect(() => {
    loadData()
  }, [loadData])

  const dirFiltered = useMemo(() => {
    let result = allCompanies
    if (dirSearch) {
      const q = dirSearch.toLowerCase()
      result = result.filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          c.description.toLowerCase().includes(q) ||
          (c.category || "").toLowerCase().includes(q) ||
          (c.city || "").toLowerCase().includes(q) ||
          c.tags.some((t) => t.toLowerCase().includes(q))
      )
    }
    return result
  }, [allCompanies, dirSearch])

  const handleCardClick = (company: Company) => {
    if (onSelectCompany) onSelectCompany(company)
    else navigate(`/companies/${company.id}`)
  }

  return (
    <div className="min-h-screen bg-[var(--surface-alt)]">
      <Navbar />

      <div className="bg-[var(--brand-dark)] py-8 md:py-12">
        <div className="max-w-7xl mx-auto px-4 md:px-8">
          <h1 className="font-serif text-3xl md:text-5xl text-white mb-3">
            {title}
          </h1>
          <p className="text-[#94A3B8] text-lg">
            Browse all {allCompanies.length} businesses in our network
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 md:px-8 py-8">
        <div className="bg-[var(--surface)] rounded-2xl border border-[var(--border-light)] p-4 flex flex-col sm:flex-row gap-3 mb-8">
          <input
            type="text"
            placeholder="Search by name, category, location..."
            value={dirSearch}
            onChange={(e) => setDirSearch(e.target.value)}
            className="flex-1 px-4 py-2.5 rounded-xl border border-[var(--border-default)] bg-[var(--surface)] text-sm text-[var(--text-primary)]"
          />
          <div className="relative sm:w-64 shrink-0">
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="w-full appearance-none pl-4 pr-10 py-2.5 rounded-xl border border-[var(--border-default)] bg-[var(--surface)] text-sm text-[var(--text-primary)] cursor-pointer focus:outline-none focus:ring-2 focus:ring-[var(--brand)]"
            >
              <option value="">All Business Categories</option>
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
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 animate-pulse">
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className="bg-[var(--surface)] border border-[var(--border-light)] rounded-2xl p-5 h-72 flex flex-col justify-between"
              >
                <div className="space-y-3">
                  <div className="h-36 bg-[var(--surface-alt)] rounded-xl" />
                  <div className="h-4 bg-[var(--surface-alt)] rounded w-3/4" />
                  <div className="h-3 bg-[var(--surface-alt)] rounded w-1/2" />
                </div>
                <div className="h-8 bg-[var(--surface-alt)] rounded-lg w-1/3" />
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="text-center py-16 bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-900/30 rounded-2xl max-w-md mx-auto">
            <p className="text-sm text-red-600 dark:text-red-400 mb-4">{error}</p>
            <button
              onClick={loadData}
              className="px-4 py-2 text-xs font-semibold rounded-xl bg-red-600 hover:bg-red-700 text-white transition-colors cursor-pointer"
            >
              Try Again
            </button>
          </div>
        ) : dirFiltered.length === 0 ? (
          <div className="text-center py-24 animate-fade-in">
            <div className="w-20 h-20 rounded-2xl bg-[var(--surface)] border border-[var(--border-light)] flex items-center justify-center mx-auto mb-5 text-3xl">
              🔍
            </div>
            <h3 className="font-serif text-xl text-[var(--text-primary)] mb-2">
              No results found
            </h3>
            <p className="text-sm text-[var(--text-tertiary)] mb-6">
              {allCompanies.length === 0
                ? "No companies have been registered in the database yet."
                : "Try adjusting your search query or category filters."}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 items-start animate-stagger">
            {dirFiltered.map((c) => (
              <CompanyCard
                key={c.id}
                company={c}
                onClick={() => handleCardClick(c)}
                dynamicHeight
              />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
