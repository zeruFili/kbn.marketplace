import { useState, useMemo, useEffect } from "react"
import {
  BrowserRouter,
  Routes,
  Route,
  useNavigate,
  useParams,
  Navigate,
} from "react-router-dom"
import CompanyProfile, { CompanyCard } from "./components/CompanyProfile"
import LoginPage from "./components/LoginPage"
import SignUpPage from "./components/SignUpPage"
import ForgotPasswordPage from "./components/ForgotPasswordPage"
import ProtectedRoute from "./components/ProtectedRoute"
import Navbar from "./components/Navbar"
import SeoManager from "./components/SeoManager"
import { truncateDescription, usePageSeo } from "./utils/seo"
import HomePage from "./pages/HomePage"
import MemberSelectionPage from "./pages/MemberSelectionPage"
import CompaniesPage from "./pages/CompaniesPage"
import CompanyDetailsPage from "./pages/CompanyDetailsPage"
import ProfessionalsPage from "./pages/ProfessionalsPage"
import AddCompanyPage from "./pages/AddCompanyPage"
import EditCompanyPage from "./pages/EditCompanyPage"
import DashboardPage from "./pages/DashboardPage"
import AboutPage from "./pages/AboutPage"
import NotFoundPage from "./pages/NotFoundPage"
import CompanyDashboard from "./components/CompanyDashboard"
import AdminLayout from "./pages/admin/AdminLayout"
import AdminOverview from "./components/admin/AdminOverview"
import AdminCompanies from "./components/admin/AdminCompanies"
import AdminCompanyDetailsPage from "./pages/admin/AdminCompanyDetailsPage"
import AdminProfessionals from "./components/admin/AdminProfessionals"
import AdminProfessionalDetailsPage from "./pages/admin/AdminProfessionalDetailsPage"
import AdminUsers from "./components/admin/AdminUsers"
import AdminUserDetailsPage from "./pages/admin/AdminUserDetailsPage"
import AdminUserEditPage from "./pages/admin/AdminUserEditPage"
import AdminPayments from "./components/admin/AdminPayments"
import AdminCategories from "./components/admin/AdminCategories"
import AdminContent from "./components/admin/AdminContent"
import AdminEventDetailsPage from "./pages/admin/AdminEventDetailsPage"
import AdminEventEditPage from "./pages/admin/AdminEventEditPage"
import AdminArticleDetailsPage from "./pages/admin/AdminArticleDetailsPage"
import AdminArticleEditPage from "./pages/admin/AdminArticleEditPage"
import AdminFeatured from "./components/admin/AdminFeatured"
import UserLayout from "./pages/user/UserLayout"
import UserProfilePage from "./pages/user/UserProfilePage"
import UserProfileEditPage from "./pages/user/UserProfileEditPage"
import UserBusinessesPage from "./pages/user/UserBusinessesPage"
import UserProfessionalPage from "./pages/user/UserProfessionalPage"
import UserArticlesPage from "./pages/user/UserArticlesPage"
import UserPaymentPage from "./pages/user/UserPaymentPage"
import UserLoveGiftsPage from "./pages/user/UserLoveGiftsPage"
import LoveGiftPage from "./pages/LoveGiftPage"
import AdminLoveGifts from "./components/admin/AdminLoveGifts"
import PaymentVerificationPage from "./pages/PaymentVerificationPage"
import PaymentReceiverPage from "./pages/PaymentReceiverPage"
import AccountStatusPage from "./components/AccountStatusPage"
import UserAvatar from "./components/common/UserAvatar"
import MembershipBadge from "./components/common/MembershipBadge"
import { useAuth } from "./auth/AuthContext"
import { type UserRole } from "./auth/auth"
import {
  fetchCompanies,
  fetchCompaniesByUserId,
  fetchEvents,
  fetchEventById,
  mapEventToUserEventData,
  fetchArticles,
  fetchArticleById,
  mapArticleToUserArticleData,
  fetchUsersApi,
  fetchUserById,
  mapUserToProfileData,
} from "./api"
import type { Company } from "./data/companies"
import type {
  UserProfileData,
  UserArticleData,
  UserEventData,
} from "./data/userDataStore"

type PublicPage = "companies" | "people" | "events" | "articles"
type PublicSelection =
  | { type: "person"; item: UserProfileData }
  | {
      type: "article"
      item: UserArticleData
      returnToProfile?: UserProfileData
    }
  | { type: "event"; item: UserEventData; returnToProfile?: UserProfileData }

function truncateToWords(
  text: string | string[] | undefined | null,
  count = 5,
): string {
  if (!text) return ""
  const str = Array.isArray(text) ? text.join(" ") : String(text)
  const trimmed = str.trim()
  if (!trimmed) return ""
  const words = trimmed.split(/\s+/)
  if (words.length <= count) return words.join(" ")
  return words.slice(0, count).join(" ").replace(/[.,;:]+$/, "") + "..."
}

function PublicContentPage({
  page,
  onSelectCompany,
  onSelectContent,
}: {
  page: PublicPage
  onSelectCompany: (company: Company) => void
  onSelectContent: (selection: PublicSelection) => void
}) {
  const [search, setSearch] = useState("")
  const [category, setCategory] = useState("All")
  const [people, setPeople] = useState<UserProfileData[]>([])
  const [articles, setArticles] = useState<UserArticleData[]>([])
  const [events, setEvents] = useState<UserEventData[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const title =
    page === "people" ? "People" : page.charAt(0).toUpperCase() + page.slice(1)
  const description =
    page === "people"
      ? "Meet the people building purposeful businesses and communities through the KBN network."
      : `Explore ${page} shared by members of the Kingdom Builders Network.`

  const loadData = () => {
    let active = true
    setLoading(true)
    setError(null)

    if (page === "people") {
      fetchUsersApi()
        .then((users) => {
          if (!active) return
          setPeople((users || []).map(mapUserToProfileData))
        })
        .catch((err) => {
          if (!active) return
          setError(
            err instanceof Error ? err.message : "Failed to load community members.",
          )
        })
        .finally(() => {
          if (active) setLoading(false)
        })
    } else if (page === "events") {
      fetchEvents()
        .then((evts) => {
          if (!active) return
          setEvents((evts || []).map(mapEventToUserEventData))
        })
        .catch((err) => {
          if (!active) return
          setError(
            err instanceof Error ? err.message : "Failed to load events.",
          )
        })
        .finally(() => {
          if (active) setLoading(false)
        })
    } else if (page === "articles") {
      fetchArticles({ publicOnly: true })
        .then((arts) => {
          if (!active) return
          const visible = (arts || []).filter(
            (a) => a.is_active !== false && a.status?.toLowerCase() === "published"
          )
          setArticles(visible.map(mapArticleToUserArticleData))
        })
        .catch((err) => {
          if (!active) return
          setError(
            err instanceof Error ? err.message : "Failed to load articles.",
          )
        })
        .finally(() => {
          if (active) setLoading(false)
        })
    }

    return () => {
      active = false
    }
  }

  useEffect(() => {
    return loadData()
  }, [page])

  if (page === "companies") {
    return (
      <CompaniesPage
        title="Companies"
        onSelectCompany={onSelectCompany}
      />
    )
  }

  const categories =
    page === "people"
      ? [...new Set(people.map((person) => person.professionalTitle).filter(Boolean))]
      : []

  const query = search.trim().toLowerCase()
  const filteredPeople = people.filter(
    (person) =>
      (!query ||
        `${person.fullName} ${person.professionalTitle} ${person.shortBio} ${person.professionalExperience} ${Array.isArray(person.achievements) ? person.achievements.join(" ") : person.achievements || ""} ${person.city}`
          .toLowerCase()
          .includes(query)) &&
      (category === "All" || person.professionalTitle === category),
  )
  const filteredArticles = articles.filter(
    (article) =>
      !query ||
      `${article.title} ${article.author} ${article.topic} ${article.excerpt}`
        .toLowerCase()
        .includes(query),
  )
  const filteredEvents = events.filter(
    (event) =>
      !query ||
      `${event.title} ${event.eventType} ${event.location} ${event.description}`
        .toLowerCase()
        .includes(query),
  )

  const resultCount =
    page === "people"
      ? filteredPeople.length
      : page === "events"
        ? filteredEvents.length
        : filteredArticles.length

  const placeholder =
    page === "people"
      ? "Search people by name, experience, or achievement..."
      : page === "events"
        ? "Search events by title or location..."
        : `Search ${page} by title or author...`

  return (
    <main className="min-h-screen bg-[var(--surface-alt)]">
      <div className="bg-[var(--brand-dark)] py-12 md:py-16">
        <div className="max-w-7xl mx-auto px-4 md:px-8">
          <p className="text-xs font-semibold uppercase tracking-widest text-[var(--accent)] mb-3">
            KBN Community
          </p>
          <h1 className="font-serif text-4xl md:text-5xl text-white mb-3">
            {title}
          </h1>
          <p className="text-[#94A3B8] text-lg max-w-2xl">{description}</p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 md:px-8 py-10 md:py-14">
        <div className="flex flex-col md:flex-row gap-3 mb-8">
          <div className="relative flex-1">
            <svg
              className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--text-tertiary)]"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
              />
            </svg>
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={placeholder}
              className="w-full bg-[var(--surface)] border border-[var(--border-default)] rounded-xl py-3 pl-11 pr-4 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] outline-none focus:ring-2 focus:ring-[var(--brand)]/20"
            />
          </div>
          {page === "people" && categories.length > 0 && (
            <select
              value={category}
              onChange={(event) => setCategory(event.target.value)}
              className="md:w-64 bg-[var(--surface)] border border-[var(--border-default)] rounded-xl px-4 py-3 text-sm text-[var(--text-primary)] outline-none focus:ring-2 focus:ring-[var(--brand)]/20"
            >
              <option value="All">All titles</option>
              {categories.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          )}
        </div>

        {loading ? (
          <div className="text-center py-24">
            <div className="w-10 h-10 border-3 border-[var(--brand)]/30 border-t-[var(--brand)] rounded-full animate-spin mx-auto mb-4" />
            <p className="text-sm text-[var(--text-tertiary)]">Loading {page}...</p>
          </div>
        ) : error ? (
          <div className="text-center py-16 bg-red-50 dark:bg-red-950/20 rounded-2xl border border-red-200 dark:border-red-900/40 p-8 max-w-xl mx-auto">
            <p className="text-sm font-semibold text-red-600 dark:text-red-400 mb-4">{error}</p>
            <button
              onClick={loadData}
              className="text-xs font-semibold px-4 py-2 rounded-xl bg-[var(--brand)] text-white hover:bg-[var(--brand-light)] transition-colors cursor-pointer"
            >
              Retry
            </button>
          </div>
        ) : (
          <>
            <p className="text-sm text-[var(--text-tertiary)] mb-6">
              Showing {resultCount} of{" "}
              {page === "people"
                ? people.length
                : page === "events"
                  ? events.length
                  : articles.length}{" "}
              {page}
            </p>
            {page === "people" && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 animate-stagger">
                {filteredPeople.map((profile, idx) => {
                  const experience = truncateToWords(
                    profile.professionalExperience,
                    5,
                  )
                  const achievements = truncateToWords(
                    profile.achievements,
                    5,
                  )

                  return (
                    <div
                      key={profile.id || profile.digitalSlug || idx}
                      onClick={() =>
                        onSelectContent({ type: "person", item: profile })
                      }
                      className="card-hover bg-[var(--surface)] rounded-2xl border border-[var(--border-light)] p-6 cursor-pointer flex flex-col justify-between"
                    >
                      <div>
                        <div className="flex items-start gap-3.5 mb-4">
                          <UserAvatar
                            src={profile.profilePhoto}
                            name={profile.fullName}
                            size="lg"
                            allowEnlarge={true}
                            className="w-14 h-14 rounded-2xl shrink-0 mt-0.5 shadow-xs"
                          />
                          <div className="min-w-0 flex-1">
                            <h2 className="font-serif text-lg font-bold text-[var(--text-primary)] truncate">
                              {profile.fullName}
                            </h2>
                            {profile.membershipCategory && (
                              <div className="mt-1 mb-1.5">
                                <MembershipBadge
                                  category={profile.membershipCategory}
                                  size="xs"
                                />
                              </div>
                            )}
                            {profile.professionalTitle && (
                              <p className="text-xs text-[var(--text-secondary)] truncate">
                                {profile.professionalTitle}
                              </p>
                            )}
                          </div>
                        </div>

                        {experience && (
                          <p className="text-sm font-medium text-[var(--accent-dark)] mb-2 leading-relaxed">
                            {experience}
                          </p>
                        )}
                        {achievements && (
                          <p className="text-sm text-[var(--text-secondary)] leading-relaxed mb-4">
                            {achievements}
                          </p>
                        )}
                        {!experience && !achievements && profile.shortBio && (
                          <p className="text-sm text-[var(--text-secondary)] leading-relaxed line-clamp-3 mb-4">
                            {profile.shortBio}
                          </p>
                        )}
                      </div>

                      {(profile.city || profile.country) && (
                        <div className="flex items-center text-xs text-[var(--text-tertiary)] pt-3 border-t border-[var(--border-light)]/60 mt-auto">
                          <span className="truncate">
                            {[profile.city, profile.country].filter(Boolean).join(", ")}
                          </span>
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            )}

            {page === "articles" && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 animate-stagger">
                {filteredArticles.map((item) => (
                  <article
                    key={item.id}
                    onClick={() =>
                      onSelectContent({
                        type: "article",
                        item,
                      })
                    }
                    className="card-hover bg-[var(--surface)] rounded-2xl border border-[var(--border-light)] overflow-hidden cursor-pointer"
                  >
                    <img
                      src={item.featuredImage}
                      alt={item.title}
                      className="w-full h-44 object-cover"
                    />
                    <div className="p-5">
                      <p className="text-xs font-semibold uppercase tracking-wide text-[var(--accent-dark)] mb-2">
                        {item.topic}
                      </p>
                      <h2 className="font-serif text-xl text-[var(--text-primary)] mb-3">
                        {item.title}
                      </h2>
                      <p className="text-sm text-[var(--text-secondary)] leading-relaxed mb-5 line-clamp-3">
                        {item.excerpt}
                      </p>
                      <div className="flex items-center text-xs text-[var(--text-tertiary)]">
                        <span>{item.publishedDate}</span>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}

            {page === "events" && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 animate-stagger">
                {filteredEvents.map((event) => (
                  <article
                    key={event.id}
                    onClick={() => onSelectContent({ type: "event", item: event })}
                    className="card-hover bg-[var(--surface)] rounded-2xl border border-[var(--border-light)] overflow-hidden cursor-pointer"
                  >
                    <img
                      src={event.eventImage}
                      alt={event.title}
                      className="w-full h-44 object-cover"
                    />
                    <div className="p-5">
                      <div className="flex items-center justify-between gap-3 mb-3">
                        <span className="text-xs font-semibold uppercase tracking-wide text-[var(--accent-dark)]">
                          {event.eventType}
                        </span>
                        <span className="text-xs text-[var(--text-tertiary)]">
                          {event.online ? "Online" : "In person"}
                        </span>
                      </div>
                      <h2 className="font-serif text-xl text-[var(--text-primary)] mb-3">
                        {event.title}
                      </h2>
                      <p className="text-sm text-[var(--text-secondary)] leading-relaxed mb-5 line-clamp-3">
                        {event.description}
                      </p>
                      <div className="space-y-1 text-xs text-[var(--text-tertiary)]">
                        <p>{event.startDate}</p>
                        <p>{event.location}</p>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
            {resultCount === 0 && (
              <div className="text-center py-20 text-[var(--text-tertiary)]">
                No matching {page} found.
              </div>
            )}
          </>
        )}
      </div>
    </main>
  )
}

function PublicDetailField({ label, value }: { label: string; value: string }) {
  if (label === "Publication status" || label === "Audience") return null
  if (!hasValidProfileInfo(value)) return null
  return (
    <div className="relative overflow-hidden bg-white rounded-2xl border border-[var(--border-light)] p-5 shadow-[0_8px_24px_rgba(15,29,58,0.04)]">
      <div className="absolute left-0 top-0 h-full w-1 bg-[var(--accent)]" />
      <p className="text-[10px] uppercase tracking-[0.14em] text-[var(--text-tertiary)] mb-2">
        {label}
      </p>
      <p className="text-sm text-[var(--text-primary)] break-words whitespace-pre-wrap leading-relaxed">
        {value}
      </p>
    </div>
  )
}

function PublicIcon({
  path,
  className = "w-5 h-5",
}: {
  path: string
  className?: string
}) {
  return (
    <svg
      className={className}
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      aria-hidden="true"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={1.7}
        d={path}
      />
    </svg>
  )
}

function PublicContentDetail({
  selection,
  onBack,
  onSelectCompany,
  onSelectContent,
}: {
  selection: PublicSelection
  onBack: () => void
  onSelectCompany: (company: Company, returnToProfile?: UserProfileData) => void
  onSelectContent: (selection: PublicSelection) => void
}) {
  const collection =
    selection.type === "person"
      ? "People"
      : selection.type === "event"
        ? "Events"
        : "Articles"
  const title =
    selection.type === "person" ? selection.item.fullName : selection.item.title
  const detailDescription =
    selection.type === "person"
      ? truncateDescription(
          selection.item.shortBio ||
            selection.item.professionalExperience ||
            `${selection.item.fullName}${selection.item.professionalTitle ? ` — ${selection.item.professionalTitle}` : ""} on Kingdom Builders Network.`,
        )
      : selection.type === "event"
        ? truncateDescription(
            selection.item.description,
            `${selection.item.title} — Kingdom Builders Network event.`,
          )
        : truncateDescription(
            selection.item.excerpt || selection.item.content,
            `${selection.item.title} — Article on Kingdom Builders Network.`,
          )
  const detailImage =
    selection.type === "person"
      ? selection.item.profilePhoto
      : selection.type === "event"
        ? selection.item.eventImage
        : selection.item.featuredImage
  const detailPath =
    selection.type === "person"
      ? `/people/${selection.item.id || selection.item.digitalSlug || ""}`
      : selection.type === "event"
        ? `/events/${selection.item.id}`
        : `/articles/${selection.item.id}`

  usePageSeo({
    title: `${title} | Kingdom Builders Network`,
    description: detailDescription,
    path: detailPath,
    robots: "index, follow",
    ogType:
      selection.type === "article"
        ? "article"
        : selection.type === "person"
          ? "profile"
          : "website",
    image: detailImage || undefined,
  })

  return (
    <main className="min-h-screen bg-[var(--surface-alt)]">
      <div className="bg-[var(--brand-dark)] py-8 md:py-12">
        <div className="max-w-6xl mx-auto px-4 md:px-8">
          <button
            onClick={onBack}
            className="inline-flex items-center gap-2 text-white/75 hover:text-white text-sm font-medium mb-6"
          >
            <span aria-hidden="true">←</span> Back to {collection}
          </button>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--accent)] mb-3">
            Kingdom Builders Network
          </p>
          <h1 className="font-serif text-3xl md:text-5xl text-white max-w-4xl">
            {title}
          </h1>
        </div>
      </div>
      {selection.type === "person" && (
        <PublicPersonDetail
          item={selection.item}
          onSelectCompany={onSelectCompany}
          onSelectContent={onSelectContent}
        />
      )}
      {selection.type === "article" && (
        <PublicPostDetail item={selection.item} kind="Article" />
      )}
      {selection.type === "event" && (
        <PublicEventDetail item={selection.item} />
      )}
    </main>
  )
}

function hasValidProfileInfo(value?: string | null): boolean {
  if (!value) return false
  const trimmed = value.trim()
  if (!trimmed) return false
  const lower = trimmed.toLowerCase()
  return !(
    lower === "none" ||
    lower === "none." ||
    lower === "not provided" ||
    lower === "not provided." ||
    lower === "not specified" ||
    lower === "not specified." ||
    lower === "n/a" ||
    lower === "na" ||
    lower === "null" ||
    lower === "undefined" ||
    lower === "no education information provided" ||
    lower === "no education information provided." ||
    lower === "add your education." ||
    lower === "add your education" ||
    lower === "no achievements" ||
    lower === "no achievement" ||
    lower === "no achievements recorded" ||
    lower === "no achievements recorded." ||
    lower === "no professional experience details recorded." ||
    lower === "no professional experience recorded"
  )
}

function PublicProfileDetailCard({
  label,
  value,
  href,
  icon,
}: {
  label: string
  value?: string
  href?: string
  icon: React.ReactNode
}) {
  return (
    <div className="bg-white rounded-2xl border border-[var(--border-light)] p-5 flex items-center gap-4 shadow-sm hover:border-[var(--border-default)] transition-all group">
      <div className="w-11 h-11 rounded-full flex items-center justify-center flex-shrink-0 bg-[var(--accent-light)] text-[var(--accent-dark)] border border-[var(--accent)]/15 shadow-xs transition-transform duration-200 group-hover:scale-105">
        <svg
          className="w-5 h-5"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          aria-hidden="true"
        >
          {icon}
        </svg>
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-[10px] uppercase tracking-[0.14em] font-semibold text-[var(--text-tertiary)] mb-1">
          {label}
        </p>
        {href && value ? (
          <a
            href={href}
            target={href.startsWith("http") ? "_blank" : undefined}
            rel={href.startsWith("http") ? "noopener noreferrer" : undefined}
            className="text-sm font-semibold text-[var(--text-primary)] hover:text-[var(--brand)] transition-colors break-words leading-snug line-clamp-2"
          >
            {value}
          </a>
        ) : (
          <p className="text-sm font-semibold text-[var(--text-primary)] break-words leading-snug">
            {value}
          </p>
        )}
      </div>
    </div>
  )
}

function PublicPersonDetailLegacy({ item }: { item: UserProfileData }) {
  const rawAchievements = Array.isArray(item.achievements)
    ? item.achievements
    : typeof item.achievements === "string"
      ? (item.achievements as string).split("\n")
      : []

  const achievementList = rawAchievements
    .map((s) => (typeof s === "string" ? s.trim() : ""))
    .filter((s) => hasValidProfileInfo(s))

  const location = [item.city, item.country]
    .map((s) => (typeof s === "string" ? s.trim() : ""))
    .filter((s) => hasValidProfileInfo(s))
    .join(", ")

  const hasEmail = hasValidProfileInfo(item.email)
  const hasPhone = hasValidProfileInfo(item.phone)
  const hasWebsite = hasValidProfileInfo(item.website)
  const hasSocial = hasValidProfileInfo(item.socialMedia)
  const hasEducation = hasValidProfileInfo(item.education)
  const hasExperience = hasValidProfileInfo(item.professionalExperience)
  const hasAchievements = achievementList.length > 0
  const hasTitle = hasValidProfileInfo(item.professionalTitle)

  const hasSidebarLinks = hasEmail || hasPhone || hasWebsite || hasSocial

  const hasAnyDetails =
    hasEmail ||
    hasPhone ||
    hasWebsite ||
    hasEducation ||
    hasExperience ||
    hasAchievements

  return (
    <div className="grid lg:grid-cols-[300px_1fr] gap-8 items-start">
      <aside className="bg-[var(--brand)] rounded-[2rem] p-7 text-white lg:sticky lg:top-24 shadow-xl shadow-[var(--brand)]/10">
        <div className="flex items-center gap-2 text-[var(--accent)] text-xs font-bold uppercase tracking-[0.16em] mb-6">
          <PublicIcon
            path="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
            className="w-4 h-4"
          />{" "}
          Member profile
        </div>
        <UserAvatar
          src={item.profilePhoto}
          name={item.fullName}
          size="xl"
          allowEnlarge={true}
          className="w-32 h-32 rounded-2xl ring-4 ring-white/20 mb-2 cursor-pointer"
        />
        <p className="text-xs text-white/70 mb-4 font-medium">
          Click photo to view larger
        </p>
        {item.membershipCategory && (
          <div className="mb-3">
            <MembershipBadge
              category={item.membershipCategory}
              variant="onDark"
              size="sm"
            />
          </div>
        )}
        {hasTitle && (
          <p className="text-sm text-[var(--accent)] font-semibold mb-2">
            {item.professionalTitle}
          </p>
        )}
        <h2 className="font-serif text-3xl mb-4">{item.fullName}</h2>
        {location && (
          <div className="flex items-center gap-2 text-sm text-white/70 mb-2">
            <PublicIcon
              path="M17.657 16.657L13.414 20.9a2 2 0 01-2.828 0l-4.243-4.243a8 8 0 1111.314 0zM15 11a3 3 0 11-6 0 3 3 0 016 0z"
              className="w-4 h-4"
            />
            {location}
          </div>
        )}
        {hasSidebarLinks && (
          <div className="mt-7 pt-5 border-t border-white/10 space-y-3">
            {hasEmail && (
              <a
                href={`mailto:${item.email}`}
                className="flex items-center gap-2 text-sm text-white/85 hover:text-[var(--accent)] truncate"
              >
                <PublicIcon
                  path="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                  className="w-4 h-4 shrink-0"
                />
                <span className="truncate">{item.email}</span>
              </a>
            )}
            {hasPhone && (
              <a
                href={`tel:${item.phone}`}
                className="flex items-center gap-2 text-sm text-white/85 hover:text-[var(--accent)] truncate"
              >
                <PublicIcon
                  path="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"
                  className="w-4 h-4 shrink-0"
                />
                <span className="truncate">{item.phone}</span>
              </a>
            )}
            {hasWebsite && (
              <a
                href={
                  item.website.startsWith("http")
                    ? item.website
                    : `https://${item.website}`
                }
                target="_blank"
                rel="noreferrer noopener"
                className="flex items-center gap-2 text-sm text-white/85 hover:text-[var(--accent)] truncate"
              >
                <PublicIcon
                  path="M12 21a9 9 0 100-18 9 9 0 000 18zm0 0c2.21-2.49 3.5-5.53 3.5-9S14.21 5.49 12 3m0 18c-2.21-2.49-3.5-5.53-3.5-9S9.79 5.49 12 3m-9 9h18"
                  className="w-4 h-4 shrink-0"
                />
                <span className="truncate">{item.website}</span>
              </a>
            )}
            {hasSocial && (
              <p className="flex items-center gap-2 text-sm text-white/70 truncate">
                <PublicIcon
                  path="M18 2h-3a5 5 0 00-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 011-1h3z"
                  className="w-4 h-4 shrink-0"
                />
                <span className="truncate">{item.socialMedia}</span>
              </p>
            )}
          </div>
        )}
      </aside>

      <section className="space-y-6">
        {hasAnyDetails ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {hasEmail && (
              <PublicProfileDetailCard
                label="EMAIL"
                value={item.email}
                href={`mailto:${item.email}`}
                icon={
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={1.8}
                    d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                  />
                }
              />
            )}

            {hasPhone && (
              <PublicProfileDetailCard
                label="PHONE NUMBER"
                value={item.phone}
                href={`tel:${item.phone}`}
                icon={
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={1.8}
                    d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"
                  />
                }
              />
            )}

            {hasWebsite && (
              <PublicProfileDetailCard
                label="WEBSITE"
                value={item.website}
                href={
                  item.website.startsWith("http")
                    ? item.website
                    : `https://${item.website}`
                }
                icon={
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={1.8}
                    d="M12 21a9 9 0 100-18 9 9 0 000 18zm0 0c2.21-2.49 3.5-5.53 3.5-9S14.21 5.49 12 3m0 18c-2.21-2.49-3.5-5.53-3.5-9S9.79 5.49 12 3m-9 9h18"
                  />
                }
              />
            )}

            {hasEducation && (
              <PublicProfileDetailCard
                label="EDUCATION"
                value={item.education}
                icon={
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={1.8}
                    d="M12 14l9-5-9-5-9 5 9 5zm0 0l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14z"
                  />
                }
              />
            )}

            {hasExperience && (
              <div className="sm:col-span-2">
                <PublicProfileDetailCard
                  label="PROFESSIONAL EXPERIENCE"
                  value={item.professionalExperience}
                  icon={
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={1.8}
                      d="M20 7h-4V5a2 2 0 00-2-2h-4a2 2 0 00-2 2v2H4a2 2 0 00-2 2v9a2 2 0 002 2h16a2 2 0 002-2V9a2 2 0 00-2-2zm-10-2h4v2h-4V5z"
                    />
                  }
                />
              </div>
            )}

            {hasAchievements && (
              <div className="sm:col-span-2">
                <div className="bg-white rounded-2xl border border-[var(--border-light)] p-5 shadow-sm hover:border-[var(--border-default)] transition-all">
                  <div className="flex items-center gap-3 mb-3">
                    <div className="w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0 bg-[var(--accent-light)] text-[var(--accent-dark)] border border-[var(--accent)]/15">
                      <svg
                        className="w-5 h-5"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                      >
                        <circle
                          cx="12"
                          cy="12"
                          r="7"
                          strokeWidth={1.8}
                          stroke="currentColor"
                          fill="none"
                        />
                      </svg>
                    </div>
                    <p className="text-[10px] uppercase tracking-[0.14em] font-semibold text-[var(--text-tertiary)]">
                      ACHIEVEMENTS
                    </p>
                  </div>
                  <ul className="space-y-2 pl-2">
                    {achievementList.map((ach, idx) => (
                      <li
                        key={idx}
                        className="flex items-start gap-2.5 text-sm text-[var(--text-primary)]"
                      >
                        <span className="text-[var(--accent-dark)] font-bold mt-0.5">
                          ✦
                        </span>
                        <span>{ach}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-[var(--border-light)] p-8 text-center shadow-sm">
            <p className="text-sm text-[var(--text-tertiary)]">
              This member has not added additional profile details yet.
            </p>
          </div>
        )}
      </section>
    </div>
  )
}

function PublicPersonDetail({
  item,
  onSelectCompany,
  onSelectContent: _onSelectContent,
}: {
  item: UserProfileData
  onSelectCompany: (company: Company, returnToProfile?: UserProfileData) => void
  onSelectContent: (selection: PublicSelection) => void
}) {
  const [activeTab, setActiveTab] = useState<"profile" | "company">("profile")
  const [companies, setCompanies] = useState<Company[]>([])
  const [tabLoading, setTabLoading] = useState(false)

  useEffect(() => {
    let active = true
    setTabLoading(true)

    fetchCompaniesByUserId(item.id || "", item.email)
      .then((comps) => {
        if (!active) return
        setCompanies(comps)
        if (comps.length === 0 && activeTab === "company") {
          setActiveTab("profile")
        }
      })
      .catch((err) => {
        if (!active) return
        console.warn("Could not fetch associated company:", err)
        setCompanies([])
      })
      .finally(() => {
        if (active) setTabLoading(false)
      })

    return () => {
      active = false
    }
  }, [item.id, item.email])

  const hasCompany = companies.length > 0
  const tabs = hasCompany
    ? (["profile", "company"] as const)
    : (["profile"] as const)

  function renderTab() {
    if (activeTab === "profile" || !hasCompany) {
      return <PublicPersonDetailLegacy item={item} />
    }

    if (tabLoading) {
      return (
        <div className="text-center py-16 bg-white rounded-2xl border border-[var(--border-light)] p-8">
          <div className="w-8 h-8 border-3 border-[var(--brand)]/30 border-t-[var(--brand)] rounded-full animate-spin mx-auto mb-3" />
          <p className="text-xs text-[var(--text-tertiary)]">Loading company...</p>
        </div>
      )
    }

    return (
      <div className="space-y-6 animate-stagger">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {companies.map((c) => (
            <CompanyCard
              key={c.id}
              company={c}
              onClick={() => onSelectCompany(c, item)}
            />
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-6xl mx-auto px-4 md:px-8 py-10 md:py-16">
      {hasCompany && (
        <div className="flex flex-wrap gap-2 bg-white rounded-2xl border border-[var(--border-light)] p-2 mb-6 shadow-sm">
          {tabs.map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`flex-1 min-w-[92px] px-4 py-2.5 rounded-xl text-sm font-semibold capitalize transition-colors cursor-pointer ${
                activeTab === tab
                  ? "bg-[var(--brand)] text-white shadow-sm"
                  : "text-[var(--text-secondary)] hover:bg-[var(--surface-alt)]"
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      )}
      {renderTab()}
    </div>
  )
}

function PublicPostDetail({
  item,
  kind,
}: {
  item: UserArticleData
  kind: "Article"
}) {
  return (
    <div className="max-w-5xl mx-auto px-4 md:px-8 py-10 md:py-16">
      <article className="overflow-hidden bg-white rounded-xl border border-[var(--border-light)] shadow-[0_18px_45px_rgba(15,29,58,0.07)]">
        <div className="relative">
          <img
            src={item.featuredImage}
            alt={item.title}
            className="w-full object-cover h-64 md:h-[28rem]"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[var(--brand-dark)]/75 via-transparent to-transparent" />
          <div className="absolute bottom-6 left-6 flex items-center gap-3">
            <span className="text-xs font-bold uppercase tracking-[0.18em] px-3 py-2 rounded-full bg-white/95 text-[var(--brand)]">
              {kind}
            </span>
            <span className="text-xs font-medium text-white/85">
              {item.topic}
            </span>
          </div>
        </div>
        <div className="p-7 md:p-12 md:pt-14">
          <div className="max-w-3xl mx-auto">
            <div className="flex items-center gap-3 text-[var(--accent-dark)] mb-5">
              <PublicIcon path="M4 19.5A2.5 2.5 0 016.5 17H20M6.5 2H20v20H6.5A2.5 2.5 0 014 19.5v-15A2.5 2.5 0 016.5 2z" />
              <p className="text-xs font-bold uppercase tracking-[0.2em]">
                KBN editorial
              </p>
            </div>
            <h2 className="font-serif leading-tight text-[var(--text-primary)] mb-6 text-3xl md:text-5xl">
              {item.title}
            </h2>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-3 text-sm border-b pb-7 mb-8 border-[var(--border-light)] text-[var(--text-tertiary)]">
              <span className="inline-flex items-center gap-2">
                <PublicIcon
                  path="M8 7V3m8 4V3M4 11h16M5 5h14a1 1 0 011 1v13a1 1 0 01-1 1H5a1 1 0 01-1-1V6a1 1 0 011-1z"
                  className="w-4 h-4"
                />
                {item.publishedDate}
              </span>
              <span className="inline-flex items-center gap-2">
                <PublicIcon
                  path="M12 15a3 3 0 100-6 3 3 0 000 6zm7.4-3a7.4 7.4 0 01-.1 1l2 1.5-2 3.4-2.3-.9a7.5 7.5 0 01-1.7 1l-.3 2.4h-4l-.3-2.4a7.5 7.5 0 01-1.7-1l-2.3.9-2-3.4L4.8 13a7.4 7.4 0 010-2L2.7 9.5l2-3.4 2.3.9a7.5 7.5 0 011.7-1L9 3.6h4l.3 2.4a7.5 7.5 0 011.7 1l2.3-.9 2 3.4-2 1.5c.1.3.1.7.1 1z"
                  className="w-4 h-4"
                />
                {item.visibility}
              </span>
            </div>
            <div className="border-l-4 border-[var(--accent)] bg-[var(--surface-alt)] px-6 py-5">
              <p className="text-xl leading-relaxed text-[var(--text-primary)] font-medium">
                {item.excerpt}
              </p>
            </div>
            <div className="mt-10 grid sm:grid-cols-2 gap-4">
              <PublicDetailField
                label="Publication status"
                value={item.status}
              />
              <PublicDetailField label="Audience" value={item.visibility} />
            </div>
          </div>
        </div>
      </article>
    </div>
  )
}

function PublicEventDetail({ item }: { item: UserEventData }) {
  return (
    <div className="max-w-6xl mx-auto px-4 md:px-8 py-10 md:py-16">
      <div className="grid lg:grid-cols-[1.4fr_0.8fr] gap-8 items-start">
        <article className="bg-[var(--surface)] rounded-3xl border border-[var(--border-light)] overflow-hidden">
          <img
            src={item.eventImage}
            alt={item.title}
            className="w-full h-64 md:h-96 object-cover"
          />
          <div className="p-7 md:p-10">
            <div className="flex flex-wrap items-center gap-3 mb-5">
              <span className="text-xs font-bold uppercase tracking-widest text-[var(--accent-dark)]">
                {item.eventType}
              </span>
              <span className="text-xs font-semibold px-3 py-1.5 rounded-full bg-[var(--surface-alt)] text-[var(--text-secondary)]">
                {item.online ? "Online event" : "In-person event"}
              </span>
            </div>
            <h2 className="font-serif text-3xl md:text-5xl text-[var(--text-primary)] mb-6">
              {item.title}
            </h2>
            <p className="text-lg text-[var(--text-secondary)] leading-relaxed">
              {item.description}
            </p>
          </div>
        </article>
        <aside className="bg-[var(--brand)] rounded-3xl p-7 md:p-8 text-white lg:sticky lg:top-24">
          <p className="text-xs font-bold uppercase tracking-widest text-[var(--accent)] mb-5">
            Event details
          </p>
          <div className="space-y-6">
            <div>
              <p className="text-xs text-white/55 uppercase tracking-wide mb-1">
                Starts
              </p>
              <p className="text-sm font-medium">{item.startDate}</p>
            </div>
            <div>
              <p className="text-xs text-white/55 uppercase tracking-wide mb-1">
                Ends
              </p>
              <p className="text-sm font-medium">{item.endDate}</p>
            </div>
            <div>
              <p className="text-xs text-white/55 uppercase tracking-wide mb-1">
                Location
              </p>
              <p className="text-sm font-medium">{item.location}</p>
            </div>
            <div>
              <p className="text-xs text-white/55 uppercase tracking-wide mb-1">
                Status
              </p>
              <p className="text-sm font-medium">{item.status}</p>
            </div>
            <a
              href={`https://${item.eventUrl}`}
              className="inline-flex w-full justify-center bg-[var(--accent)] text-[var(--brand-dark)] font-semibold text-sm px-4 py-3 rounded-xl hover:brightness-105"
            >
              View event link
            </a>
          </div>
        </aside>
      </div>
    </div>
  )
}

function CompanyDashboardWrapper() {
  const navigate = useNavigate()
  return (
    <div className="min-h-screen bg-[var(--surface-alt)]">
      <CompanyDashboard onBack={() => navigate("/")} />
    </div>
  )
}

function PublicPageWrapper({ page }: { page: PublicPage }) {
  const { id } = useParams<{ id?: string }>()
  const navigate = useNavigate()

  const [selection, setSelection] = useState<PublicSelection | null>(null)
  const [loading, setLoading] = useState(!!id)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!id) {
      setSelection(null)
      setLoading(false)
      setError(null)
      return
    }

    let active = true
    setLoading(true)
    setError(null)

    if (page === "people") {
      fetchUserById(id)
        .then((user) => {
          if (!active) return
          if (user) {
            setSelection({ type: "person", item: mapUserToProfileData(user) })
          } else {
            return fetchUsersApi().then((allUsers) => {
              if (!active) return
              const cleanId = id.toLowerCase().replace(/^@/, "")
              const found = (allUsers || []).find(
                (u) =>
                  u.id === id ||
                  (u.fullName || u.full_name || "")
                    .toLowerCase()
                    .replace(/\s+/g, "_") === cleanId ||
                  (u.fullName || u.full_name || "")
                    .toLowerCase()
                    .replace(/[^a-z0-9]+/g, "-") === cleanId
              )
              if (found) {
                setSelection({ type: "person", item: mapUserToProfileData(found) })
              } else {
                setError(`Could not find community member with ID "${id}".`)
              }
            })
          }
        })
        .catch((err) => {
          if (!active) return
          setError(
            err instanceof Error ? err.message : "Failed to load member profile.",
          )
        })
        .finally(() => {
          if (active) setLoading(false)
        })
    } else if (page === "events") {
      fetchEventById(id)
        .then((evt) => {
          if (!active) return
          if (evt) {
            setSelection({ type: "event", item: mapEventToUserEventData(evt) })
          } else {
            setError(`Could not find event with ID "${id}".`)
          }
        })
        .catch((err) => {
          if (!active) return
          setError(
            err instanceof Error ? err.message : "Failed to load event.",
          )
        })
        .finally(() => {
          if (active) setLoading(false)
        })
    } else if (page === "articles") {
      fetchArticleById(id)
        .then((article) => {
          if (!active) return
          if (article) {
            setSelection({
              type: "article",
              item: mapArticleToUserArticleData(article),
            })
          } else {
            setError(`Could not find article with ID "${id}".`)
          }
        })
        .catch((err) => {
          if (!active) return
          setError(
            err instanceof Error ? err.message : "Failed to load article.",
          )
        })
        .finally(() => {
          if (active) setLoading(false)
        })
    }

    return () => {
      active = false
    }
  }, [id, page])

  const handleSelectContent = (newSelection: PublicSelection) => {
    const targetId =
      newSelection.type === "person"
        ? newSelection.item.id ||
          newSelection.item.digitalSlug ||
          newSelection.item.fullName.toLowerCase().replace(/[^a-z0-9]+/g, "-")
        : newSelection.item.id
    navigate(`/${page}/${targetId}`)
  }

  return (
    <div className="min-h-screen bg-[var(--surface-alt)]">
      <Navbar
        onPublicPage={(p) => {
          navigate(`/${p}`)
        }}
        onHome={() => {
          navigate("/")
        }}
      />
      {loading ? (
        <div className="max-w-4xl mx-auto py-24 text-center animate-fade-in">
          <div className="w-10 h-10 border-3 border-[var(--brand)]/30 border-t-[var(--brand)] rounded-full animate-spin mx-auto mb-4" />
          <p className="text-sm text-[var(--text-tertiary)]">
            Loading {page.slice(0, -1)} details...
          </p>
        </div>
      ) : error ? (
        <div className="max-w-4xl mx-auto py-20 px-4 text-center animate-fade-in">
          <div className="w-16 h-16 rounded-2xl bg-amber-50 dark:bg-amber-950/30 text-amber-600 flex items-center justify-center mx-auto mb-4 text-2xl border border-amber-200 dark:border-amber-900/40">
            🔍
          </div>
          <h2 className="font-serif text-2xl text-[var(--text-primary)] mb-2">
            Item Not Found
          </h2>
          <p className="text-sm text-[var(--text-tertiary)] mb-6 max-w-md mx-auto">
            {error}
          </p>
          <button
            onClick={() => navigate(`/${page}`)}
            className="inline-flex items-center gap-2 text-sm font-semibold text-white bg-[var(--brand)] px-5 py-2.5 rounded-xl hover:bg-[var(--brand-light)] transition-colors cursor-pointer shadow-sm"
          >
            ← Back to {page.charAt(0).toUpperCase() + page.slice(1)}
          </button>
        </div>
      ) : selection ? (
        <PublicContentDetail
          selection={selection}
          onBack={() => {
            navigate(`/${page}`)
          }}
          onSelectCompany={(company) => {
            navigate(`/companies/${company.id}`)
          }}
          onSelectContent={handleSelectContent}
        />
      ) : (
        <PublicContentPage
          page={page}
          onSelectCompany={(company) => {
            navigate(`/companies/${company.id}`)
          }}
          onSelectContent={handleSelectContent}
        />
      )}
    </div>
  )
}

function LandingRoute() {
  const { user, loading } = useAuth()

  if (loading) {
    return (
      <div className="min-h-screen bg-[var(--surface-alt)] flex items-center justify-center">
        <svg
          className="w-8 h-8 animate-spin text-[var(--brand)]"
          fill="none"
          viewBox="0 0 24 24"
        >
          <circle
            className="opacity-25"
            cx="12"
            cy="12"
            r="10"
            stroke="currentColor"
            strokeWidth="4"
          />
          <path
            className="opacity-75"
            fill="currentColor"
            d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
          />
        </svg>
      </div>
    )
  }

  if (!user) {
    return <MemberSelectionPage />
  }

  const currentStatus = (user.status || "pending").toLowerCase()
  if (currentStatus === "suspended") {
    return <Navigate to="/account-status" replace />
  }
  if (currentStatus !== "active") {
    return <Navigate to="/payment" replace />
  }

  return <HomePage />
}

export default function App() {
  const rawBase = import.meta.env.BASE_URL.replace(/\/$/, "")
  const basename = rawBase && rawBase !== "/" ? rawBase : undefined
  return (
    <BrowserRouter basename={basename}>
      <SeoManager />
      <Routes>
        {/* Authentication */}
        <Route path="/membership" element={<MemberSelectionPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/signup" element={<SignUpPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ForgotPasswordPage />} />

        {/* Voluntary Love Gift Payment Gateway */}
        <Route
          path="/love-gift"
          element={
            <ProtectedRoute>
              <LoveGiftPage />
            </ProtectedRoute>
          }
        />

        {/* Payment Verification & Receiver Gateway */}
        <Route
          path="/payment"
          element={
            <ProtectedRoute allowStatus={["pending", "inactive", "active"]}>
              <PaymentReceiverPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/payment/tiers"
          element={
            <ProtectedRoute allowStatus={["pending", "inactive", "active"]}>
              <PaymentReceiverPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/payment/receiver"
          element={
            <ProtectedRoute allowStatus={["pending", "inactive", "active"]}>
              <PaymentReceiverPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/payment/sender"
          element={
            <ProtectedRoute allowStatus={["pending", "inactive", "active"]}>
              <PaymentReceiverPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/payment/verify"
          element={
            <ProtectedRoute allowStatus={["pending", "inactive", "active"]}>
              <PaymentReceiverPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/account-status"
          element={
            <ProtectedRoute allowStatus={["suspended", "pending", "inactive"]}>
              <AccountStatusPage />
            </ProtectedRoute>
          }
        />

        {/* Landing Page (unauthenticated -> MemberSelectionPage, non-active -> payment/account-status, active -> HomePage) */}
        <Route path="/" element={<LandingRoute />} />
        <Route
          path="/about"
          element={
            <ProtectedRoute>
              <AboutPage />
            </ProtectedRoute>
          }
        />

        {/* Companies Directory & Management */}
        <Route
          path="/companies"
          element={
            <ProtectedRoute>
              <CompaniesPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/companies/new"
          element={
            <ProtectedRoute>
              <AddCompanyPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/companies/add"
          element={
            <ProtectedRoute>
              <AddCompanyPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/companies/:id"
          element={
            <ProtectedRoute>
              <CompanyDetailsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/companies/:id/edit"
          element={
            <ProtectedRoute>
              <EditCompanyPage />
            </ProtectedRoute>
          }
        />

        {/* Professionals Directory & Registration */}
        <Route
          path="/professionals"
          element={
            <ProtectedRoute>
              <ProfessionalsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/professionals/new"
          element={
            <ProtectedRoute>
              <UserProfessionalPage standalone initialMode="register" />
            </ProtectedRoute>
          }
        />
        <Route
          path="/professionals/:id"
          element={
            <ProtectedRoute>
              <ProfessionalsPage />
            </ProtectedRoute>
          }
        />

        {/* Protected Content Sections */}
        <Route
          path="/people"
          element={
            <ProtectedRoute>
              <PublicPageWrapper page="people" />
            </ProtectedRoute>
          }
        />
        <Route
          path="/people/:id"
          element={
            <ProtectedRoute>
              <PublicPageWrapper page="people" />
            </ProtectedRoute>
          }
        />
        <Route
          path="/events"
          element={
            <ProtectedRoute>
              <PublicPageWrapper page="events" />
            </ProtectedRoute>
          }
        />
        <Route
          path="/events/:id"
          element={
            <ProtectedRoute>
              <PublicPageWrapper page="events" />
            </ProtectedRoute>
          }
        />
        <Route
          path="/articles"
          element={
            <ProtectedRoute>
              <PublicPageWrapper page="articles" />
            </ProtectedRoute>
          }
        />
        <Route
          path="/articles/:id"
          element={
            <ProtectedRoute>
              <PublicPageWrapper page="articles" />
            </ProtectedRoute>
          }
        />

        {/* Main Dashboard Dispatcher */}
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <DashboardPage />
            </ProtectedRoute>
          }
        />

        {/* Company Dashboard */}
        <Route
          path="/dashboard/company"
          element={
            <ProtectedRoute allowedRoles={["company", "admin"]}>
              <CompanyDashboardWrapper />
            </ProtectedRoute>
          }
        />

        {/* Member / User Dashboard with Persistent Sidebar */}
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <UserLayout />
            </ProtectedRoute>
          }
        >
          <Route path="profile" element={<UserProfilePage />} />
          <Route path="profile/edit" element={<UserProfileEditPage />} />
          <Route path="business" element={<UserBusinessesPage />} />
          <Route path="business/:companyId" element={<UserBusinessesPage />} />
          <Route path="businesses" element={<UserBusinessesPage />} />
          <Route path="businesses/:companyId" element={<UserBusinessesPage />} />
          <Route path="professional" element={<UserProfessionalPage />} />
          <Route
            path="professional/register"
            element={<UserProfessionalPage initialMode="register" />}
          />
          <Route path="articles" element={<UserArticlesPage />} />
          <Route path="payment" element={<UserPaymentPage />} />
          <Route path="billing" element={<UserPaymentPage />} />
          <Route path="love-gifts" element={<UserLoveGiftsPage />} />
        </Route>

        {/* User profile aliases */}
        <Route
          path="/profile"
          element={
            <ProtectedRoute>
              <Navigate to="/dashboard/profile" replace />
            </ProtectedRoute>
          }
        />
        <Route
          path="/profile/edit"
          element={
            <ProtectedRoute>
              <Navigate to="/dashboard/profile/edit" replace />
            </ProtectedRoute>
          }
        />

        {/* Admin Dashboard with Persistent Sidebar */}
        <Route
          path="/admin"
          element={
            <ProtectedRoute allowedRoles={["admin"]}>
              <AdminLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Navigate to="/admin/companies" replace />} />
          <Route path="overview" element={<Navigate to="/admin/companies" replace />} />
          <Route
            path="applications"
            element={<Navigate to="/admin/companies" replace />}
          />
          <Route
            path="applications/*"
            element={<Navigate to="/admin/companies" replace />}
          />
          <Route path="companies" element={<AdminCompanies />} />
          <Route
            path="companies/:id"
            element={<AdminCompanyDetailsPage />}
          />
          <Route path="professionals" element={<AdminProfessionals />} />
          <Route
            path="professionals/:id"
            element={<AdminProfessionalDetailsPage />}
          />
          <Route path="businesses" element={<AdminCompanies />} />
          <Route
            path="businesses/:id"
            element={<AdminCompanyDetailsPage />}
          />
          <Route path="users" element={<AdminUsers />} />
          <Route path="users/:id" element={<AdminUserDetailsPage />} />
          <Route path="users/:id/edit" element={<AdminUserEditPage />} />
          <Route path="payments" element={<AdminPayments />} />
          <Route path="love-gifts" element={<AdminLoveGifts />} />
          <Route
            path="categories"
            element={<AdminCategories categoryType="company" />}
          />
          <Route
            path="business-categories"
            element={<AdminCategories categoryType="company" />}
          />
          <Route
            path="professional-categories"
            element={<AdminCategories categoryType="professional" />}
          />
          <Route path="events" element={<AdminContent kind="events" />} />
          <Route path="events/:id" element={<AdminEventDetailsPage />} />
          <Route path="events/:id/edit" element={<AdminEventEditPage />} />
          <Route path="articles" element={<AdminContent kind="articles" />} />
          <Route path="articles/:id" element={<AdminArticleDetailsPage />} />
          <Route path="articles/:id/edit" element={<AdminArticleEditPage />} />
          <Route path="featured" element={<AdminFeatured />} />
        </Route>

        {/* Catch-all 404 */}
        <Route
          path="*"
          element={
            <ProtectedRoute>
              <NotFoundPage />
            </ProtectedRoute>
          }
        />
      </Routes>
    </BrowserRouter>
  )
}

