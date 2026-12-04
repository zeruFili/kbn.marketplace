import { useEffect } from "react"

export const SITE_URL = "https://kbnep.com"
export const SITE_NAME = "Kingdom Builders Network"
export const DEFAULT_TITLE =
  "Kingdom Builders Network | Christian Business & Professional Network"
export const DEFAULT_DESCRIPTION =
  "Kingdom Builders Network (KBN) connects Christian business owners, professionals, and members. Discover businesses, connect with professionals, explore opportunities, and grow together in a faith-centered community."
export const DEFAULT_IMAGE = `${SITE_URL}/kbn-logo.jpg`

export interface SeoConfig {
  title: string
  description: string
  path?: string
  robots?: string
  ogType?: "website" | "article" | "profile"
  image?: string
}

function upsertMeta(
  attribute: "name" | "property",
  key: string,
  content: string,
) {
  let element = document.head.querySelector<HTMLMetaElement>(
    `meta[${attribute}="${key}"]`,
  )
  if (!element) {
    element = document.createElement("meta")
    element.setAttribute(attribute, key)
    document.head.appendChild(element)
  }
  element.setAttribute("content", content)
}

function upsertCanonical(href: string) {
  let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]')
  if (!link) {
    link = document.createElement("link")
    link.setAttribute("rel", "canonical")
    document.head.appendChild(link)
  }
  link.setAttribute("href", href)
}

export function buildCanonicalUrl(path = "/"): string {
  const normalized = path.startsWith("/") ? path : `/${path}`
  return normalized === "/" ? `${SITE_URL}/` : `${SITE_URL}${normalized}`
}

export function truncateDescription(
  text: string | undefined | null,
  fallback = DEFAULT_DESCRIPTION,
  maxLength = 160,
): string {
  const clean = (text || "").replace(/\s+/g, " ").trim()
  if (!clean) return fallback
  if (clean.length <= maxLength) return clean
  return `${clean.slice(0, maxLength - 3).trimEnd()}...`
}

export function applySeoMetadata({
  title,
  description,
  path = "/",
  robots = "index, follow",
  ogType = "website",
  image = DEFAULT_IMAGE,
}: SeoConfig) {
  const canonicalUrl = buildCanonicalUrl(path)
  const resolvedImage = image.startsWith("http")
    ? image
    : `${SITE_URL}${image.startsWith("/") ? "" : "/"}${image}`

  document.title = title

  upsertMeta("name", "description", description)
  upsertMeta("name", "robots", robots)
  upsertCanonical(canonicalUrl)

  upsertMeta("property", "og:site_name", SITE_NAME)
  upsertMeta("property", "og:title", title)
  upsertMeta("property", "og:description", description)
  upsertMeta("property", "og:type", ogType)
  upsertMeta("property", "og:url", canonicalUrl)
  upsertMeta("property", "og:image", resolvedImage)
  upsertMeta("property", "og:image:alt", `${SITE_NAME} Logo`)

  upsertMeta("name", "twitter:card", "summary_large_image")
  upsertMeta("name", "twitter:title", title)
  upsertMeta("name", "twitter:description", description)
  upsertMeta("name", "twitter:image", resolvedImage)
}

export function usePageSeo(config: SeoConfig | null) {
  const title = config?.title
  const description = config?.description
  const path = config?.path
  const robots = config?.robots
  const ogType = config?.ogType
  const image = config?.image

  useEffect(() => {
    if (!title || !description) return
    applySeoMetadata({
      title,
      description,
      path,
      robots,
      ogType,
      image,
    })
  }, [title, description, path, robots, ogType, image])
}
