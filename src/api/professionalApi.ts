/**
 * Professional Profile API
 * Communicates with backend /api/v1/professionals endpoints.
 */

import { baseApi, resolveAssetUrl } from "./baseApi"
import type { CategoryApiItem } from "./categoryApi"

export type ProfessionalStatusValue =
  | "pending"
  | "active"
  | "approved"
  | "rejected"
  | "suspended"

export interface ProfessionalSocialMediaItem {
  id?: string
  owner_id?: string
  owner_type?: string
  platform: string
  link: string
  created_at?: string
  updated_at?: string | null
}

export interface ProfessionalUserSummary {
  id: string
  full_name?: string
  name?: string
  email?: string
  phone?: string | null
  profileImage?: string | null
  profile_image?: string | null
}

export interface ProfessionalProfileApiItem {
  id: string
  user_id: string
  category_id: string
  professional_title: string
  description?: string | null
  years_of_experience?: number | null
  educational_background?: string[] | null
  license_document_url?: string | null
  profile_image_url?: string | null
  phone_number?: string | null
  email?: string | null
  website?: string | null
  location?: string | null
  address?: string | null
  status: ProfessionalStatusValue
  is_featured: boolean
  created_at: string
  updated_at?: string | null
  user?: ProfessionalUserSummary
  category?: CategoryApiItem
  social_media?: ProfessionalSocialMediaItem[]
}

export interface ProfessionalPaginationMeta {
  total: number
  page: number
  limit: number
  totalPages: number
}

export interface PaginatedProfessionalsResponse {
  success: boolean
  data: ProfessionalProfileApiItem[]
  meta: ProfessionalPaginationMeta
  message?: string
}

export interface FetchProfessionalsParams {
  page?: number
  limit?: number
  search?: string
  category_id?: string
  status?: ProfessionalStatusValue
  is_featured?: boolean
  user_id?: string
  sort_by?:
    | "created_at"
    | "professional_title"
    | "years_of_experience"
    | "updated_at"
  sort_order?: "ASC" | "DESC"
}

export function resolveProfessionalAssetUrl(
  path?: string | null,
): string | undefined {
  return resolveAssetUrl(path)
}

export async function fetchProfessionalsApi(
  params: FetchProfessionalsParams = {},
): Promise<PaginatedProfessionalsResponse> {
  const limit = params.limit ?? 20
  const page = params.page ?? 1
  const res = await baseApi.get<ProfessionalProfileApiItem[]>(
    "/professionals",
    {
      params: {
        page,
        limit,
        search: params.search,
        category_id: params.category_id,
        status: params.status,
        is_featured:
          params.is_featured !== undefined
            ? String(params.is_featured)
            : undefined,
        user_id: params.user_id,
        sort_by: params.sort_by,
        sort_order: params.sort_order,
      },
    },
  )

  const items = Array.isArray(res.data) ? res.data : []
  const rawMeta = res.meta as ProfessionalPaginationMeta | undefined
  const total = rawMeta?.total ?? items.length

  return {
    success: !!res.success,
    data: items,
    meta: {
      total,
      page: rawMeta?.page ?? page,
      limit: rawMeta?.limit ?? limit,
      totalPages: rawMeta?.totalPages ?? (Math.ceil(total / limit) || 1),
    },
    message: res.message,
  }
}

export async function fetchMyProfessionalProfileApi(): Promise<ProfessionalProfileApiItem | null> {
  try {
    const res = await baseApi.get<ProfessionalProfileApiItem>(
      "/professionals/my-profile",
    )
    if (res.success && res.data) {
      return res.data
    }
    return null
  } catch (err: unknown) {
    const status = (err as { status?: number })?.status
    if (status === 404) {
      return null
    }
    throw err
  }
}

export async function fetchProfessionalByIdApi(
  id: string,
): Promise<ProfessionalProfileApiItem | null> {
  try {
    const res = await baseApi.get<ProfessionalProfileApiItem>(
      `/professionals/${id}`,
    )
    if (res.success && res.data) {
      return res.data
    }
    return null
  } catch (err: unknown) {
    const status = (err as { status?: number })?.status
    if (status === 404) {
      return null
    }
    throw err
  }
}

export async function createProfessionalProfileApi(
  payload: FormData | Record<string, unknown>,
): Promise<{
  success: boolean
  data?: ProfessionalProfileApiItem
  message?: string
}> {
  const res = await baseApi.post<ProfessionalProfileApiItem>(
    "/professionals",
    payload,
  )
  return {
    success: !!res.success,
    data: res.data,
    message: res.message,
  }
}

export async function updateProfessionalProfileApi(
  id: string,
  payload: FormData | Record<string, unknown>,
): Promise<{
  success: boolean
  data?: ProfessionalProfileApiItem
  message?: string
}> {
  const res = await baseApi.patch<ProfessionalProfileApiItem>(
    `/professionals/${id}`,
    payload,
  )
  return {
    success: !!res.success,
    data: res.data,
    message: res.message,
  }
}

export async function updateProfessionalStatusApi(
  id: string,
  status: ProfessionalStatusValue,
): Promise<{
  success: boolean
  data?: ProfessionalProfileApiItem
  message?: string
}> {
  const res = await baseApi.patch<ProfessionalProfileApiItem>(
    `/professionals/${id}/status`,
    { status },
  )
  return {
    success: !!res.success,
    data: res.data,
    message: res.message,
  }
}

export async function updateProfessionalFeaturedApi(
  id: string,
  is_featured: boolean,
): Promise<{
  success: boolean
  data?: ProfessionalProfileApiItem
  message?: string
}> {
  const res = await baseApi.patch<ProfessionalProfileApiItem>(
    `/professionals/${id}/featured`,
    { is_featured },
  )
  return {
    success: !!res.success,
    data: res.data,
    message: res.message,
  }
}

export async function deleteProfessionalProfileApi(
  id: string,
): Promise<{ success: boolean; message?: string }> {
  const res = await baseApi.delete(`/professionals/${id}`)
  return {
    success: !!res.success,
    message: res.message,
  }
}

export async function upsertProfessionalSocialMediaApi(
  professionalId: string,
  platform: string,
  link: string,
): Promise<{
  success: boolean
  data?: ProfessionalSocialMediaItem
  message?: string
}> {
  const res = await baseApi.post<ProfessionalSocialMediaItem>(
    `/professionals/${professionalId}/social-media`,
    { platform, link },
  )
  return {
    success: !!res.success,
    data: res.data,
    message: res.message,
  }
}

export async function removeProfessionalSocialMediaApi(
  professionalId: string,
  platform: string,
): Promise<{ success: boolean; message?: string }> {
  const res = await baseApi.delete(
    `/professionals/${professionalId}/social-media/${encodeURIComponent(platform)}`,
  )
  return {
    success: !!res.success,
    message: res.message,
  }
}
