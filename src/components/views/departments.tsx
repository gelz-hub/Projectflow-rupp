'use client'

import * as React from 'react'
import { useAppStore } from '@/lib/store'
import { useFetch } from '@/hooks/use-fetch'
import { SharedScreen } from '@/components/app/marketing-shell'
import { Empty, Loading } from '@/components/blocks'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

interface Department { id: string; name: string; description: string }

export function DepartmentsView() {
  const { navigate } = useAppStore()
  const { data, loading, error, refetch } = useFetch<{ items: Department[] }>('/api/departments')
  const [search, setSearch] = React.useState('')
  const items = (data?.items ?? []).filter((d) => d.name.toLowerCase().includes(search.trim().toLowerCase()))

  return (
    <SharedScreen word="FACULTIES" title="Faculties" intro="Find your faculty and the people who work there.">
      <Input className="md:max-w-[360px]" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Find a faculty" aria-label="Find a faculty" />
      {loading && !data ? (
        <Loading rows={4} />
      ) : error ? (
        <Empty title="We could not load the faculties" action={<Button onClick={refetch}>Try again</Button>} />
      ) : items.length === 0 ? (
        <Empty title="No faculty with that name" />
      ) : (
        <div className="grid gap-5 md:grid-cols-2 lg:gap-6 xl:grid-cols-3">
          {items.map((d) => (
            <button
              key={d.id}
              onClick={() => navigate('department-detail', { id: d.id })}
              className="flex min-w-0 flex-col gap-3 border-6 border-foreground bg-card p-6 text-left hover:[&_.link]:decoration-[3px]"
            >
              <span className="display-s break-words">{d.name}</span>
              <span className="flex-1 text-[17px]">{d.description}</span>
              <span className="link mt-4 w-fit">See faculty</span>
            </button>
          ))}
        </div>
      )}
    </SharedScreen>
  )
}
