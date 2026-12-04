import { useEffect } from "react"
import { useLocation } from "react-router-dom"
import {
  applySeoMetadata,
  DEFAULT_DESCRIPTION,
  DEFAULT_TITLE,
  type SeoConfig,
} from "../utils/seo"

function getRouteSeo(pathname: string): SeoConfig {
  const path = pathname === "/" ? "/" : pathname.replace(/\/+$/, "")

  if (path === "/") {
    return {
      title: DEFAULT_TITLE,
      description: DEFAULT_DESCRIPTION,
      path: "/",
      robots: "index, follow",
      ogType: "website",
    }
  }

  if (path === "/about") {
    return {
      title: "About Us | Kingdom Builders Network",
      description:
        "Learn about Kingdom Builders Network (KBN), our mission, leadership, and how we connect Christian entrepreneurs, business owners, and professionals.",
      path: "/about",
      robots: "index, follow",
    }
  }

  if (path === "/companies" || path.startsWith("/companies/")) {
    if (path === "/companies/new" || path === "/companies/add" || path.endsWith("/edit")) {
      return {
        title: "Manage Business Listing | Kingdom Builders Network",
        description: "Register or update your business listing on Kingdom Builders Network.",
        path,
        robots: "noindex, nofollow",
      }
    }
    return {
      title: "Christian Business Directory | Kingdom Builders Network",
      description:
        "Discover Christian-owned businesses and organizations in the Kingdom Builders Network directory. Explore services, industries, and trusted partners.",
      path,
      robots: "index, follow",
    }
  }

  if (path === "/professionals" || path.startsWith("/professionals/")) {
    if (path === "/professionals/new") {
      return {
        title: "Register as a Professional | Kingdom Builders Network",
        description: "Create your professional profile on Kingdom Builders Network.",
        path,
        robots: "noindex, nofollow",
      }
    }
    return {
      title: "Christian Professionals Directory | Kingdom Builders Network",
      description:
        "Connect with skilled Christian professionals, consultants, and leaders across industries in the Kingdom Builders Network.",
      path,
      robots: "index, follow",
    }
  }

  if (path === "/people" || path.startsWith("/people/")) {
    return {
      title: "Community Members | Kingdom Builders Network",
      description:
        "Meet the Christian entrepreneurs, leaders, and members building purposeful businesses and communities through Kingdom Builders Network.",
      path,
      robots: "index, follow",
    }
  }

  if (path === "/events" || path.startsWith("/events/")) {
    return {
      title: "Events & Gatherings | Kingdom Builders Network",
      description:
        "Explore upcoming conferences, networking gatherings, and community events hosted by Kingdom Builders Network.",
      path,
      robots: "index, follow",
    }
  }

  if (path === "/articles" || path.startsWith("/articles/")) {
    return {
      title: "Articles & Insights | Kingdom Builders Network",
      description:
        "Read faith-centered business insights, leadership articles, and community stories from Kingdom Builders Network members.",
      path,
      robots: "index, follow",
      ogType: path === "/articles" ? "website" : "article",
    }
  }

  if (path === "/love-gift") {
    return {
      title: "Voluntary Love Gift | Kingdom Builders Network",
      description:
        "Support the ministry and community initiatives of Kingdom Builders Network through a voluntary love gift.",
      path: "/love-gift",
      robots: "index, follow",
    }
  }

  if (path === "/login") {
    return {
      title: "Sign In | Kingdom Builders Network",
      description: "Sign in to your Kingdom Builders Network member account.",
      path: "/login",
      robots: "noindex, nofollow",
    }
  }

  if (
    path === "/signup" ||
    path === "/membership" ||
    path === "/forgot-password" ||
    path === "/reset-password"
  ) {
    return {
      title: "Member Access | Kingdom Builders Network",
      description: "Join or access your Kingdom Builders Network membership account.",
      path,
      robots: "noindex, nofollow",
    }
  }

  if (
    path === "/dashboard" ||
    path.startsWith("/dashboard/") ||
    path === "/admin" ||
    path.startsWith("/admin/") ||
    path === "/payment" ||
    path.startsWith("/payment/") ||
    path === "/account-status" ||
    path.startsWith("/profile")
  ) {
    return {
      title: "Member Portal | Kingdom Builders Network",
      description: "Manage your Kingdom Builders Network account and membership.",
      path,
      robots: "noindex, nofollow",
    }
  }

  return {
    title: "Page Not Found | Kingdom Builders Network",
    description: DEFAULT_DESCRIPTION,
    path,
    robots: "noindex, nofollow",
  }
}

export default function SeoManager() {
  const { pathname } = useLocation()

  useEffect(() => {
    applySeoMetadata(getRouteSeo(pathname))
  }, [pathname])

  return null
}
