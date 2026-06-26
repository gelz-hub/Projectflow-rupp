'use client'

import * as React from 'react'

export function useFetch<T>(url: string | null, deps: unknown[] = []) {
  const [data, setData] = React.useState<T | null>(null)
  const [loading, setLoading] = React.useState(!!url)
  const [error, setError] = React.useState<string | null>(null)

  const refetch = React.useCallback(() => {
    if (!url) {
      setData(null)
      setLoading(false)
      return
    }
    setLoading(true)
    fetch(url)
      .then(async (r) => {
        if (!r.ok) throw new Error('Request failed')
        const j = await r.json()
        setData(j)
        setError(null)
      })
      .catch((e) => setError(e.message || 'error'))
      .finally(() => setLoading(false))
  }, [url])

  React.useEffect(() => {
    refetch()
     
  }, deps)

  return { data, loading, error, refetch, setData }
}
