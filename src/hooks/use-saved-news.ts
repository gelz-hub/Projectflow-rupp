'use client'

import * as React from 'react'

const KEY = 'bookmarks'

/** Stories saved on this device. */
export function useSavedNews() {
  const [saved, setSaved] = React.useState<string[]>([])
  React.useEffect(() => {
    try {
      setSaved(JSON.parse(localStorage.getItem(KEY) || '[]'))
    } catch {}
  }, [])
  const toggle = (id: string) => {
    const next = saved.includes(id) ? saved.filter((s) => s !== id) : [...saved, id]
    setSaved(next)
    try {
      localStorage.setItem(KEY, JSON.stringify(next))
    } catch {}
  }
  return { saved, toggle }
}
