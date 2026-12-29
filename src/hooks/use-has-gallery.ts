'use client'

import { useFetch } from '@/hooks/use-fetch'

/** Whether the gallery has photos. Menus leave the gallery out while it is empty. */
export function useHasGallery(enabled = true) {
  const { data } = useFetch<{ items: unknown[] }>(enabled ? '/api/gallery' : null, [enabled])
  return !!data?.items.length
}
