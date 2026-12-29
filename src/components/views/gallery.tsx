'use client'

import * as React from 'react'
import { toast } from 'sonner'
import { useFetch } from '@/hooks/use-fetch'
import { GALLERY_CATEGORIES } from '@/lib/constants'
import { BlockTabs, Empty, Loading, PageBody, PageHeader } from '@/components/blocks'
import { ImageViewer } from '@/components/image-viewer'
import { SmartImage } from '@/components/ui-shared'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

interface GalleryItem { id: string; title: string; url: string; thumbnail: string; category: string; description: string | null; author: string | null }

const label = (category: string) => {
  const words = category.replace(/_/g, ' ').toLowerCase()
  return words[0].toUpperCase() + words.slice(1)
}

async function download(item: GalleryItem) {
  try {
    const res = await fetch(item.url)
    if (!res.ok) throw new Error()
    const url = URL.createObjectURL(await res.blob())
    const a = document.createElement('a')
    a.href = url
    a.download = `${item.title.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}.jpg`
    a.click()
    URL.revokeObjectURL(url)
  } catch {
    toast.error('Could not download the picture')
  }
}

export function GalleryView() {
  const { data, loading, error, refetch } = useFetch<{ items: GalleryItem[] }>('/api/gallery')
  const [category, setCategory] = React.useState('ALL')
  const [search, setSearch] = React.useState('')
  const [open, setOpen] = React.useState<number | null>(null)

  const all = data?.items ?? []
  const q = search.trim().toLowerCase()
  const shown = all.filter(
    (p) => (category === 'ALL' || p.category === category) && (!q || [p.title, p.description, p.author].some((t) => t?.toLowerCase().includes(q)))
  )
  const options = [
    { value: 'ALL', label: 'All' },
    ...GALLERY_CATEGORIES.filter((c) => all.some((p) => p.category === c)).map((c) => ({ value: c as string, label: label(c) })),
  ]
  const current = open === null ? undefined : shown[open]

  return (
    <>
      <PageHeader title="Gallery" subtitle="Pictures from campus, classes and events" />
      <PageBody>
        {all.length > 0 && <div className="flex flex-col gap-4">
          <BlockTabs label="Show pictures of" value={category} onChange={setCategory} options={options} />
          <Input className="md:max-w-[360px]" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Find a picture" aria-label="Find a picture" />
        </div>}
        {loading && !data ? (
          <Loading rows={4} />
        ) : error ? (
          <Empty title="We could not load the pictures" action={<Button onClick={refetch}>Try again</Button>} />
        ) : all.length === 0 ? (
          <Empty title="No pictures yet" />
        ) : shown.length === 0 ? (
          <Empty title="No pictures found" action={<Button variant="outline" onClick={() => { setSearch(''); setCategory('ALL') }}>Show all pictures</Button>} />
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
            {shown.map((p, i) => (
              <button key={p.id} onClick={() => setOpen(i)} className="group flex min-w-0 flex-col border-6 border-foreground bg-card text-left">
                <SmartImage src={p.thumbnail} alt="" className="h-[220px] w-full border-b-6 border-foreground" />
                <span className="flex flex-col gap-1 p-5">
                  <span className="text-[17px] leading-[1.3] font-bold group-hover:underline">{p.title}</span>
                  <span className="text-[15px]">{label(p.category)}</span>
                </span>
              </button>
            ))}
          </div>
        )}
      </PageBody>
      <ImageViewer
        pictures={shown.map((p) => ({ src: p.url, title: p.title, detail: [p.description, p.author && `Photo by ${p.author}`].filter(Boolean).join(' ') }))}
        index={open}
        onChange={setOpen}
        actions={current && <Button onClick={() => download(current)}>Download</Button>}
      />
    </>
  )
}
