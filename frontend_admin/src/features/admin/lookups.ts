import { useQuery } from '@tanstack/react-query'
import { adminApi, fetchAllPages, type AdminMedia } from '../../lib/adminApi'

/** Query keys of the CMS; every admin query starts with "admin". */
export const adminKeys = {
  me: ['admin', 'me'] as const,
  regions: ['admin', 'regions'] as const,
  categories: ['admin', 'categories'] as const,
  allPlaces: ['admin', 'places', 'all'] as const,
  allSources: ['admin', 'sources', 'all'] as const,
  allMedia: ['admin', 'media', 'all'] as const,
}

export function useRegions() {
  return useQuery({ queryKey: adminKeys.regions, queryFn: ({ signal }) => adminApi.regions(signal) })
}

export function useCategories() {
  return useQuery({ queryKey: adminKeys.categories, queryFn: ({ signal }) => adminApi.categories(signal) })
}

export function useAllPlaces() {
  return useQuery({
    queryKey: adminKeys.allPlaces,
    queryFn: ({ signal }) => fetchAllPages(adminApi.listPlaces, signal),
  })
}

export function useAllSources() {
  return useQuery({
    queryKey: adminKeys.allSources,
    queryFn: ({ signal }) => fetchAllPages(adminApi.listSources, signal),
  })
}

export function useAllMedia() {
  return useQuery({
    queryKey: adminKeys.allMedia,
    queryFn: ({ signal }) => fetchAllPages(adminApi.listMedia, signal),
    select: (items: AdminMedia[]) => ({ items, byId: new Map(items.map((m) => [m.id, m])) }),
  })
}
