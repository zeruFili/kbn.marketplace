import { useState } from "react"
import { Link, useNavigate, useLocation } from "react-router-dom"
import { useAuth } from "../auth/AuthContext"
import UserAvatar from "./common/UserAvatar"

const knbLogo = `${import.meta.env.BASE_URL}kbn-logo.jpg`

export type PublicPage = "home" | "people" | "companies" | "professionals" | "events" | "articles"
export type PublicNavId = "home" | "people" | "companies" | "professionals" | "events" | "articles"

export interface NavItemType {
  id: PublicNavId
  label: string
  path: string
}

export const NAV_ITEMS: NavItemType[] = [
  { id: "home", label: "Home", path: "/" },
  { id: "people", label: "People", path: "/people" },
  { id: "companies", label: "Companies", path: "/companies" },
  { id: "professionals", label: "Professional", path: "/professionals" },
  { id: "articles", label: "Articles", path: "/articles" },
]

export default function Navbar({
  onLogin,
  onSignUp,
  onHome,
  onPublicPage,
  onDashboard,
  onCreateBusiness,
}: {
  onLogin?: () => void
  onSignUp?: () => void
  onHome?: () => void
  onPublicPage?: (page: PublicPage) => void
  onDashboard?: () => void
  onCreateBusiness?: () => void
} = {}) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [menuOpen, setMenuOpen] = useState(false)

  const isDashboardPage =
    location.pathname === "/dashboard" ||
    location.pathname.startsWith("/dashboard/") ||
    location.pathname === "/admin" ||
    location.pathname.startsWith("/admin/") ||
    location.pathname === "/companies/new" ||
    location.pathname === "/companies/add" ||
    location.pathname === "/professionals/new"

  if (isDashboardPage) {
    return null
  }

  const currentStatus = user ? (user.status || "pending").toLowerCase() : null
  const isActiveUser = currentStatus === "active"
  const isAdmin = user?.role === "admin" || user?.role?.toLowerCase() === "admin"

  const handleHome = () => {
    if (onHome) onHome()
    else navigate("/")
  }

  const handleLogin = () => {
    if (onLogin) onLogin()
    else navigate("/login")
  }

  const handleSignUp = () => {
    if (onSignUp) onSignUp()
    else navigate("/signup")
  }

  const handleDashboard = () => {
    if (onDashboard) onDashboard()
    else {
      if (!isActiveUser) {
        navigate(currentStatus === "suspended" ? "/account-status" : "/payment")
        return
      }
      const role = user?.role?.toLowerCase()
      if (role === "admin") navigate("/admin/companies")
      else if (role === "company") navigate("/dashboard/company")
      else navigate("/dashboard/profile")
    }
  }

  const handleRegisterBusiness = () => {
    setMenuOpen(false)
    if (onCreateBusiness) {
      onCreateBusiness()
    } else {
      navigate("/companies/new")
    }
  }

  const handleNavigatePage = (item: NavItemType) => {
    setMenuOpen(false)
    if (item.path === "/") {
      handleHome()
      return
    }
    if (user && !isActiveUser) {
      navigate(currentStatus === "suspended" ? "/account-status" : "/payment")
      return
    }
    if (onPublicPage && item.id !== "home") onPublicPage(item.id as PublicPage)
    else navigate(item.path)
  }

  const handleSignOut = async () => {
    await logout()
    setMenuOpen(false)
    navigate("/login")
  }

  const isItemActive = (item: NavItemType) => {
    if (item.path === "/") {
      return location.pathname === "/"
    }
    return (
      location.pathname === item.path ||
      location.pathname.startsWith(item.path + "/")
    )
  }

  return (
    <header className="sticky top-0 z-50 bg-white dark:bg-[#0A1628] border-b border-[var(--border-default)] dark:border-[#1A335C] shadow-xs backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 md:px-8 py-2.5">
        {/* Top Row: Logo on the left, controls (desktop auth + mobile hamburger) on the right */}
        <div className="flex items-center justify-between gap-4">
          {/* Logo on the left (always) */}
          <button
            onClick={handleHome}
            className="flex items-center gap-2.5 flex-shrink-0 group cursor-pointer"
            title="KBN Home"
          >
            <img
              src={knbLogo}
              alt="KBN Logo"
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl object-cover group-hover:scale-105 transition-transform shadow-xs ring-1 ring-[var(--border-default)] dark:ring-white/10"
            />
            <span className="font-serif text-lg sm:text-xl font-bold text-[#0F1D3A] dark:text-white tracking-tight">
              KBN
            </span>
          </button>

          {/* Right Section: Auth / Dashboard / User Dropdown + Mobile Hamburger */}
          <div className="flex items-center gap-2.5 flex-shrink-0">
            {/* If pending or inactive, show Payment Verification badge */}
            {user && !isActiveUser && (
              <div className="hidden sm:flex items-center gap-2">
                <Link
                  to={
                    currentStatus === "suspended"
                      ? "/account-status"
                      : "/payment"
                  }
                  className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
                  {currentStatus === "suspended"
                    ? "Account Suspended"
                    : "Payment Verification Required"}
                </Link>
              </div>
            )}

            {/* User account display (no dropdown arrow, no click toggle) or Login/Sign Up */}
            {user ? (
              <div className="hidden sm:flex items-center gap-2 text-sm font-medium text-[#0F1D3A] dark:text-slate-200 px-2 py-1">
                <UserAvatar
                  src={user.profileImage || user.avatar}
                  name={user.name}
                  size="xs"
                  className="w-7 h-7 rounded-lg ring-2 ring-[var(--border-light)]"
                />
                <span>{user.name.split(" ")[0]}</span>
              </div>
            ) : (
              <div className="hidden sm:flex items-center gap-2">
                <button
                  onClick={handleLogin}
                  className="text-sm font-medium text-[#0F1D3A] dark:text-slate-200 hover:text-black dark:hover:text-white px-3 py-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-white/5 transition-colors cursor-pointer"
                >
                  Login
                </button>
                <button
                  onClick={handleSignUp}
                  className="text-sm font-semibold text-white bg-[var(--brand)] px-4 py-1.5 rounded-xl hover:bg-[var(--brand-light)] transition-colors shadow-xs flex items-center gap-2 cursor-pointer"
                >
                  Sign Up
                </button>
              </div>
            )}

            {/* Three horizontal lines (hamburger menu) controlling all navigation & menu actions */}
            <div className="relative">
              <button
                onClick={() => setMenuOpen(!menuOpen)}
                className="flex w-9 h-9 rounded-full border border-[var(--border-default)] dark:border-[#1A335C] items-center justify-center text-[#0F1D3A] dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/5 transition-colors cursor-pointer"
                aria-label={menuOpen ? "Close menu" : "Open menu"}
                aria-expanded={menuOpen}
                title="Menu"
              >
                {menuOpen ? (
                  <svg
                    className="w-4 h-4"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M6 18L18 6M6 6l12 12"
                    />
                  </svg>
                ) : (
                  <svg
                    className="w-4 h-4"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M4 7h16M4 12h16M4 17h16"
                    />
                  </svg>
                )}
              </button>

              {menuOpen && (
                <div className="absolute right-0 top-11 z-50 w-48 bg-white dark:bg-[#0A1628] rounded-xl border border-[var(--border-default)] dark:border-[#1A335C] shadow-xl p-2 animate-slide-down">
                  {user ? (
                    <>
                      <button
                        onClick={() => {
                          setMenuOpen(false)
                          handleDashboard()
                        }}
                        className="w-full text-left text-sm text-slate-700 dark:text-slate-200 hover:text-black dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/5 px-3 py-2 rounded-lg transition-colors cursor-pointer"
                      >
                        Dashboard
                      </button>
                      <button
                        onClick={handleSignOut}
                        className="w-full text-left text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/20 px-3 py-2 rounded-lg transition-colors cursor-pointer"
                      >
                        Sign Out
                      </button>
                    </>
                  ) : (
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        onClick={() => {
                          setMenuOpen(false)
                          handleLogin()
                        }}
                        className="w-full text-center text-sm font-medium text-[#0F1D3A] dark:text-slate-200 border border-[var(--border-default)] dark:border-[#1A335C] py-2 rounded-xl hover:bg-slate-100 dark:hover:bg-white/5 cursor-pointer"
                      >
                        Login
                      </button>
                      <button
                        onClick={() => {
                          setMenuOpen(false)
                          handleSignUp()
                        }}
                        className="w-full text-center text-sm font-semibold text-white bg-[var(--brand)] py-2 rounded-xl hover:bg-[var(--brand-light)] cursor-pointer"
                      >
                        Sign Up
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Stroke-line navigation across all public pages */}
        <div className="pt-3 flex items-center">
          <nav className="flex flex-wrap items-center gap-x-3.5 gap-y-1 sm:gap-x-6">
            {NAV_ITEMS.map((item) => {
              const isActive = isItemActive(item)
              return (
                <button
                  key={item.id}
                  onClick={() => handleNavigatePage(item)}
                  className={`px-0.5 py-1.5 text-xs sm:text-sm font-semibold border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
                    isActive
                      ? "border-[var(--brand)] text-[var(--brand)] font-bold dark:border-[var(--accent)] dark:text-[var(--accent)]"
                      : "border-transparent text-[#0F1D3A] hover:text-[var(--brand)] hover:border-[var(--brand)]/40 dark:text-slate-200 dark:hover:text-white dark:hover:border-white/30"
                  }`}
                >
                  {item.label}
                </button>
              )
            })}
          </nav>
        </div>
      </div>
    </header>
  )
}