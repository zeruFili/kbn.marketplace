import { useEffect, useRef, useState } from "react"
import {
  createArticle,
  deleteArticleApi,
  fetchMyArticles,
  updateArticle,
  type ArticleApiResponse,
} from "../../api/articlesApi"
import { resolveAssetUrl } from "../../api/baseApi"

const FALLBACK_ARTICLE_IMAGE =
  "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=900&h=520&fit=crop&auto=format"

export default function UserArticlesPage() {
  const [articles, setArticles] = useState<ArticleApiResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [search, setSearch] = useState("")
  const [mode, setMode] = useState<"list" | "create" | "edit">("list")
  const [editingArticle, setEditingArticle] = useState<ArticleApiResponse | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<ArticleApiResponse | null>(null)
  const [deleting, setDeleting] = useState(false)

  async function loadMyArticles() {
    setLoading(true)
    setError("")
    try {
      const data = await fetchMyArticles()
      setArticles(data)
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load your articles."
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadMyArticles()
  }, [])

  async function handleConfirmDelete() {
    if (!deleteTarget) return
    setDeleting(true)
    const res = await deleteArticleApi(deleteTarget.id)
    setDeleting(false)
    if (res.success) {
      setArticles((prev) => prev.filter((item) => item.id !== deleteTarget.id))
      setDeleteTarget(null)
    } else {
      setError(res.message || "Failed to delete article.")
    }
  }

  const filtered = articles.filter((item) => {
    if (!search.trim()) return true
    const q = search.trim().toLowerCase()
    return `${item.title} ${item.topic} ${item.excerpt}`.toLowerCase().includes(q)
  })

  if (mode === "create" || (mode === "edit" && editingArticle)) {
    return (
      <UserArticleForm
        initialArticle={mode === "edit" ? editingArticle : null}
        onCancel={() => {
          setMode("list")
          setEditingArticle(null)
        }}
        onSaved={(saved) => {
          setArticles((prev) => {
            const exists = prev.some((a) => a.id === saved.id)
            if (exists) {
              return prev.map((a) => (a.id === saved.id ? saved : a))
            }
            return [saved, ...prev]
          })
          setMode("list")
          setEditingArticle(null)
        }}
      />
    )
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl text-[var(--text-primary)]">
            My Articles
          </h1>
          <p className="text-sm text-[var(--text-tertiary)] mt-1">
            Create, edit, and manage the articles you share with the KBN community.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditingArticle(null)
            setMode("create")
          }}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[var(--brand)] text-white text-sm font-semibold hover:bg-[var(--brand-light)] transition-colors cursor-pointer shrink-0"
        >
          <span aria-hidden="true">+</span>
          New Article
        </button>
      </div>

      {error && (
        <div className="bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/50 text-red-700 dark:text-red-300 px-4 py-3 rounded-xl text-sm">
          {error}
        </div>
      )}

      {articles.length > 0 && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-xs text-[var(--text-tertiary)]">
            Showing {filtered.length} of {articles.length}{" "}
            {articles.length === 1 ? "article" : "articles"}
          </p>
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search your articles..."
            className="w-full sm:w-64 bg-[var(--surface)] border border-[var(--border-default)] rounded-xl py-2 px-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] outline-none focus:ring-2 focus:ring-[var(--brand)]/20"
          />
        </div>
      )}

      {loading ? (
        <div className="bg-[var(--surface)] rounded-2xl border border-[var(--border-light)] p-12 text-center">
          <div className="w-8 h-8 border-3 border-[var(--brand)]/30 border-t-[var(--brand)] rounded-full animate-spin mx-auto mb-3" />
          <p className="text-xs text-[var(--text-tertiary)]">
            Loading your articles...
          </p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-[var(--surface)] rounded-2xl border border-[var(--border-light)] p-10 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-[var(--surface-alt)] text-[var(--brand)] flex items-center justify-center mx-auto">
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.6}
                d="M6 4h12a2 2 0 012 2v12a2 2 0 01-2 2H6a2 2 0 01-2-2V6a2 2 0 012-2zm3 4h6m-6 4h6m-6 4h4"
              />
            </svg>
          </div>
          <h2 className="font-serif text-xl text-[var(--text-primary)]">
            {articles.length === 0 ? "No articles yet" : "No matching articles"}
          </h2>
          <p className="text-sm text-[var(--text-tertiary)] max-w-md mx-auto">
            {articles.length === 0
              ? "Share insights, industry perspectives, or faith-driven business lessons with the Kingdom Builders community."
              : "Try adjusting your search query."}
          </p>
          {articles.length === 0 && (
            <button
              type="button"
              onClick={() => setMode("create")}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[var(--brand)] text-white text-sm font-semibold hover:bg-[var(--brand-light)] transition-colors cursor-pointer"
            >
              Write Your First Article
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filtered.map((article) => {
            const rawImage =
              article.featured_image && article.featured_image.length > 0
                ? article.featured_image[0]
                : ""
            const imageUrl = rawImage
              ? resolveAssetUrl(rawImage)
              : FALLBACK_ARTICLE_IMAGE
            const isPublished = article.status?.toLowerCase() === "published"
            const isActive = article.is_active !== false
            const dateLabel = article.publication_date
              ? new Date(article.publication_date).toLocaleDateString("en-US", {
                  month: "short",
                  day: "numeric",
                  year: "numeric",
                })
              : ""

            return (
              <article
                key={article.id}
                className="bg-[var(--surface)] rounded-2xl border border-[var(--border-light)] overflow-hidden flex flex-col"
              >
                <img
                  src={imageUrl}
                  alt={article.title}
                  className="w-full h-40 object-cover"
                />
                <div className="p-5 flex-1 flex flex-col">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                    <span className="text-[10px] font-semibold uppercase tracking-wide text-[var(--accent-dark)]">
                      {article.topic || "General"}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                          isPublished
                            ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300"
                            : "bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300"
                        }`}
                      >
                        {isPublished ? "Published" : "Draft"}
                      </span>
                      <span
                        className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                          isActive
                            ? "bg-sky-100 text-sky-700 dark:bg-sky-950/40 dark:text-sky-300"
                            : "bg-red-100 text-red-700 dark:bg-red-950/40 dark:text-red-300"
                        }`}
                      >
                        {isActive ? "Active" : "Inactive"}
                      </span>
                    </div>
                  </div>

                  <h3 className="font-serif text-lg text-[var(--text-primary)] leading-snug line-clamp-2">
                    {article.title}
                  </h3>
                  <p className="text-xs text-[var(--text-secondary)] leading-relaxed mt-2 line-clamp-3">
                    {article.excerpt}
                  </p>

                  {!isActive && (
                    <p className="text-[11px] text-red-600 dark:text-red-400 mt-2">
                      Deactivated by administrator — hidden from public listing.
                    </p>
                  )}

                  <div className="mt-auto pt-4 border-t border-[var(--border-light)] flex items-center justify-between gap-3">
                    <span className="text-xs text-[var(--text-tertiary)]">
                      {dateLabel}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingArticle(article)
                          setMode("edit")
                        }}
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold text-[var(--brand)] border border-[var(--border-default)] hover:bg-[var(--surface-alt)] transition-colors cursor-pointer"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(article)}
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold text-red-600 border border-red-200 dark:border-red-900/50 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors cursor-pointer"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      )}

      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 animate-fade-in">
          <div className="bg-[var(--surface)] rounded-2xl border border-[var(--border-light)] max-w-md w-full p-6 space-y-4 shadow-xl">
            <h3 className="font-serif text-xl text-[var(--text-primary)]">
              Delete Article
            </h3>
            <p className="text-sm text-[var(--text-secondary)]">
              Are you sure you want to delete{" "}
              <span className="font-semibold text-[var(--text-primary)]">
                {deleteTarget.title}
              </span>
              ? This action cannot be undone.
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold border border-[var(--border-default)] text-[var(--text-secondary)] hover:bg-[var(--surface-alt)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={() => void handleConfirmDelete()}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-red-600 text-white hover:bg-red-700 disabled:opacity-60 cursor-pointer"
              >
                {deleting ? "Deleting..." : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function UserArticleForm({
  initialArticle,
  onCancel,
  onSaved,
}: {
  initialArticle: ArticleApiResponse | null
  onCancel: () => void
  onSaved: (article: ArticleApiResponse) => void
}) {
  const isEditing = Boolean(initialArticle)
  const [title, setTitle] = useState(initialArticle?.title || "")
  const [topic, setTopic] = useState(initialArticle?.topic || "General")
  const [status, setStatus] = useState<"published" | "draft">(
    initialArticle?.status === "draft" ? "draft" : "published"
  )
  const [publicationDate, setPublicationDate] = useState(() => {
    if (initialArticle?.publication_date) {
      return new Date(initialArticle.publication_date).toISOString().slice(0, 10)
    }
    return new Date().toISOString().slice(0, 10)
  })
  const [excerpt, setExcerpt] = useState(initialArticle?.excerpt || "")
  const [imageFile, setImageFile] = useState<File | null>(null)
  const [imagePreview, setImagePreview] = useState<string | null>(null)
  const [removeExistingImage, setRemoveExistingImage] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState("")
  const fileInputRef = useRef<HTMLInputElement>(null)

  const existingImageUrl =
    !removeExistingImage &&
    initialArticle?.featured_image &&
    initialArticle.featured_image.length > 0
      ? resolveAssetUrl(initialArticle.featured_image[0])
      : null

  useEffect(() => {
    if (!imageFile) {
      setImagePreview(null)
      return
    }
    const url = URL.createObjectURL(imageFile)
    setImagePreview(url)
    return () => URL.revokeObjectURL(url)
  }, [imageFile])

  function handleFileChange(file: File | undefined) {
    if (!file) return
    setErrorMessage("")
    if (!file.type.startsWith("image/")) {
      setErrorMessage("Please select a valid image file (PNG, JPG, WebP, or SVG).")
      return
    }
    if (file.size > 10 * 1024 * 1024) {
      setErrorMessage("Image size must be under 10MB.")
      return
    }
    setRemoveExistingImage(false)
    setImageFile(file)
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!title.trim()) {
      setErrorMessage("Article title is required.")
      return
    }
    if (!excerpt.trim()) {
      setErrorMessage("Article content is required.")
      return
    }

    setSubmitting(true)
    setErrorMessage("")

    const formData = new FormData()
    formData.append("title", title.trim())
    formData.append("topic", topic.trim() || "General")
    formData.append("status", status)
    formData.append(
      "publication_date",
      publicationDate ? new Date(publicationDate).toISOString() : new Date().toISOString()
    )
    formData.append("excerpt", excerpt.trim())

    if (imageFile) {
      formData.append("featured_image", imageFile)
    } else if (isEditing && removeExistingImage) {
      formData.append("removeImage", "true")
    }

    const result =
      isEditing && initialArticle
        ? await updateArticle(initialArticle.id, formData)
        : await createArticle(formData)

    setSubmitting(false)

    if (result.success && result.data) {
      onSaved(result.data)
    } else {
      setErrorMessage(
        result.message || "Unable to save article. Please check your input and try again."
      )
    }
  }

  const displayedPreview = imagePreview || existingImageUrl

  return (
    <div className="max-w-3xl space-y-6 animate-fade-in">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl text-[var(--text-primary)]">
            {isEditing ? "Edit Article" : "Submit New Article"}
          </h1>
          <p className="text-sm text-[var(--text-tertiary)] mt-1">
            {isEditing
              ? "Update your article details below."
              : "Publish an article to the Kingdom Builders community directory."}
          </p>
        </div>
        <button
          type="button"
          onClick={onCancel}
          className="px-4 py-2 rounded-xl border border-[var(--border-default)] text-xs font-semibold text-[var(--text-secondary)] hover:bg-[var(--surface-alt)] cursor-pointer"
        >
          ← Back
        </button>
      </div>

      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="bg-[var(--surface)] rounded-2xl border border-[var(--border-light)] p-6 space-y-5"
      >
        {errorMessage && (
          <div className="bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/50 text-red-700 dark:text-red-300 px-4 py-3 rounded-xl text-sm">
            {errorMessage}
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
            Title <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            required
            maxLength={255}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Enter article title"
            className="w-full bg-[var(--surface)] border border-[var(--border-default)] rounded-xl py-2.5 px-3.5 text-sm text-[var(--text-primary)] outline-none focus:ring-2 focus:ring-[var(--brand)]/20"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
              Topic
            </label>
            <input
              type="text"
              maxLength={255}
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="e.g. Leadership, Faith, Finance"
              className="w-full bg-[var(--surface)] border border-[var(--border-default)] rounded-xl py-2.5 px-3.5 text-sm text-[var(--text-primary)] outline-none focus:ring-2 focus:ring-[var(--brand)]/20"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
              Publication Date
            </label>
            <input
              type="date"
              value={publicationDate}
              onChange={(e) => setPublicationDate(e.target.value)}
              className="w-full bg-[var(--surface)] border border-[var(--border-default)] rounded-xl py-2.5 px-3.5 text-sm text-[var(--text-primary)] outline-none focus:ring-2 focus:ring-[var(--brand)]/20"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
              Status
            </label>
            <select
              value={status}
              onChange={(e) =>
                setStatus(e.target.value === "draft" ? "draft" : "published")
              }
              className="w-full bg-[var(--surface)] border border-[var(--border-default)] rounded-xl py-2.5 px-3.5 text-sm text-[var(--text-primary)] outline-none focus:ring-2 focus:ring-[var(--brand)]/20"
            >
              <option value="published">Published</option>
              <option value="draft">Draft</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
            Featured Image
          </label>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={(e) => handleFileChange(e.target.files?.[0])}
            className="hidden"
          />
          {displayedPreview ? (
            <div className="relative rounded-xl overflow-hidden border border-[var(--border-light)]">
              <img
                src={displayedPreview}
                alt="Article preview"
                className="w-full h-48 object-cover"
              />
              <div className="absolute top-3 right-3 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-3 py-1.5 rounded-lg bg-black/70 text-white text-xs font-semibold hover:bg-black/85 cursor-pointer"
                >
                  Change
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setImageFile(null)
                    setRemoveExistingImage(true)
                  }}
                  className="px-3 py-1.5 rounded-lg bg-red-600/90 text-white text-xs font-semibold hover:bg-red-700 cursor-pointer"
                >
                  Remove
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="w-full py-8 px-4 rounded-xl border-2 border-dashed border-[var(--border-default)] hover:border-[var(--brand)] text-center transition-colors cursor-pointer"
            >
              <p className="text-sm font-medium text-[var(--text-primary)]">
                Click to upload featured image
              </p>
              <p className="text-xs text-[var(--text-tertiary)] mt-1">
                PNG, JPG, WebP or SVG up to 10MB
              </p>
            </button>
          )}
        </div>

        <div>
          <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
            Content / Excerpt <span className="text-red-500">*</span>
          </label>
          <textarea
            required
            rows={7}
            value={excerpt}
            onChange={(e) => setExcerpt(e.target.value)}
            placeholder="Write your article content or summary..."
            className="w-full bg-[var(--surface)] border border-[var(--border-default)] rounded-xl py-2.5 px-3.5 text-sm text-[var(--text-primary)] outline-none focus:ring-2 focus:ring-[var(--brand)]/20 resize-y"
          />
        </div>

        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="button"
            disabled={submitting}
            onClick={onCancel}
            className="px-4 py-2.5 rounded-xl border border-[var(--border-default)] text-sm font-semibold text-[var(--text-secondary)] hover:bg-[var(--surface-alt)] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="px-5 py-2.5 rounded-xl bg-[var(--brand)] text-white text-sm font-semibold hover:bg-[var(--brand-light)] disabled:opacity-60 transition-colors cursor-pointer"
          >
            {submitting
              ? "Saving..."
              : isEditing
                ? "Save Changes"
                : "Submit Article"}
          </button>
        </div>
      </form>
    </div>
  )
}
