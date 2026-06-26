'use client'

import * as React from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { toast } from 'sonner'
import {
  Download,
  Share2,
  ChevronLeft,
  ChevronRight,
  Images,
  Search,
  RefreshCw,
  X,
  Maximize2,
  User,
} from 'lucide-react'

import { useAppStore } from '@/lib/store'
import { GALLERY_CATEGORIES } from '@/lib/constants'
import { useFetch } from '@/hooks/use-fetch'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'
import { SmartImage, EmptyState, SectionHeading, AnimatedCounter } from '@/components/ui-shared'

// ---------- helpers ----------
type GalleryItem = {
  id: string
  title: string
  url: string
  thumbnail: string
  category: string
  description?: string | null
  author?: string | null
  width: number
  height: number
  createdAt: string
}

const CATEGORY_LABEL: Record<string, string> = {
  CAMPUS: 'Campus',
  EVENTS: 'Events',
  GRADUATION: 'Graduation',
  LABORATORIES: 'Laboratories',
  HACKATHONS: 'Hackathons',
  CLASSROOMS: 'Classrooms',
  WORKSHOPS: 'Workshops',
  RESEARCH_LABS: 'Research Labs',
}

const CATEGORY_COLOR: Record<string, string> = {
  CAMPUS: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
  EVENTS: 'bg-amber-500/15 text-amber-700 dark:text-amber-300',
  GRADUATION: 'bg-rose-500/15 text-rose-700 dark:text-rose-300',
  LABORATORIES: 'bg-fuchsia-500/15 text-fuchsia-700 dark:text-fuchsia-300',
  HACKATHONS: 'bg-cyan-500/15 text-cyan-700 dark:text-cyan-300',
  CLASSROOMS: 'bg-orange-500/15 text-orange-700 dark:text-orange-300',
  WORKSHOPS: 'bg-pink-500/15 text-pink-700 dark:text-pink-300',
  RESEARCH_LABS: 'bg-lime-500/15 text-lime-700 dark:text-lime-300',
}

// ---------- Image card ----------
function ImageCard({
  item,
  index,
  onOpen,
}: {
  item: GalleryItem
  index: number
  onOpen: () => void
}) {
  const aspectRatio = item.height && item.width ? item.height / item.width : 0.7
  // Cap to reasonable range for masonry
  const displayAspect = Math.min(Math.max(aspectRatio, 0.55), 1.4)

  const download = async (e: React.MouseEvent) => {
    e.stopPropagation()
    try {
      const res = await fetch(item.url)
      const blob = await res.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `${item.title.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}.jpg`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
      toast.success('Image downloaded')
    } catch {
      // Fallback: open in new tab
      window.open(item.url, '_blank')
      toast.success('Opened image in new tab')
    }
  }

  const share = (e: React.MouseEvent) => {
    e.stopPropagation()
    if (navigator.clipboard) {
      navigator.clipboard.writeText(item.url).then(() => toast.success('Link copied!'))
    } else {
      toast.success('Link copied!')
    }
  }

  return (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      transition={{ duration: 0.3, delay: Math.min(index * 0.03, 0.3) }}
      className="break-inside-avoid mb-4 group relative overflow-hidden rounded-xl bg-muted cursor-pointer"
      style={{ aspectRatio: `1 / ${displayAspect}` }}
      onClick={onOpen}
    >
      <SmartImage
        src={item.thumbnail}
        alt={item.title}
        className="absolute inset-0 w-full h-full"
        imgClassName="group-hover:scale-110 transition-transform duration-700"
      />

      {/* gradient overlay */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/0 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />

      {/* top-right action buttons (reveal on hover) */}
      <div className="absolute top-2 right-2 flex gap-1.5 translate-y-2 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 transition-all duration-300">
        <button
          onClick={download}
          aria-label="Download"
          className="size-8 inline-flex items-center justify-center rounded-full bg-black/60 backdrop-blur-sm text-white hover:bg-primary"
        >
          <Download className="size-4" />
        </button>
        <button
          onClick={share}
          aria-label="Share"
          className="size-8 inline-flex items-center justify-center rounded-full bg-black/60 backdrop-blur-sm text-white hover:bg-primary"
        >
          <Share2 className="size-4" />
        </button>
        <button
          onClick={(e) => { e.stopPropagation(); onOpen() }}
          aria-label="View full"
          className="size-8 inline-flex items-center justify-center rounded-full bg-black/60 backdrop-blur-sm text-white hover:bg-primary"
        >
          <Maximize2 className="size-4" />
        </button>
      </div>

      {/* title overlay */}
      <div className="absolute bottom-0 left-0 right-0 p-3 translate-y-2 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 transition-all duration-300">
        <Badge className={cn('border-0 mb-1.5', CATEGORY_COLOR[item.category] ?? 'bg-muted text-muted-foreground')}>
          {CATEGORY_LABEL[item.category] ?? item.category}
        </Badge>
        <h3 className="text-white font-semibold text-sm leading-snug line-clamp-2">{item.title}</h3>
        {item.author && (
          <div className="flex items-center gap-1.5 text-white/70 text-xs mt-1">
            <User className="size-3" />
            <span>{item.author}</span>
          </div>
        )}
      </div>
    </motion.div>
  )
}

// ---------- Main view ----------
export function GalleryView() {
  const [activeCat, setActiveCat] = React.useState<string>('ALL')
  const [search, setSearch] = React.useState('')
  const [lightboxIdx, setLightboxIdx] = React.useState<number | null>(null)

  const url = activeCat === 'ALL' ? '/api/gallery' : `/api/gallery?category=${activeCat}`
  const { data, loading, refetch } = useFetch<{ items: GalleryItem[] }>(url, [activeCat])

  const items = React.useMemo(() => {
    const list = data?.items ? [...data.items] : []
    if (!search.trim()) return list
    const q = search.toLowerCase()
    return list.filter(
      (it) =>
        it.title.toLowerCase().includes(q) ||
        (it.description ?? '').toLowerCase().includes(q) ||
        (it.author ?? '').toLowerCase().includes(q)
    )
  }, [data, search])

  // Lightbox keyboard nav
  React.useEffect(() => {
    if (lightboxIdx === null) return
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxIdx(null)
      if (e.key === 'ArrowRight') setLightboxIdx((i) => (i === null ? i : (i + 1) % items.length))
      if (e.key === 'ArrowLeft') setLightboxIdx((i) => (i === null ? i : (i - 1 + items.length) % items.length))
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [lightboxIdx, items.length])

  const TABS = [{ id: 'ALL', label: 'All Photos' }, ...GALLERY_CATEGORIES.map((c) => ({ id: c, label: CATEGORY_LABEL[c] ?? c }))]

  const downloadImage = async (item: GalleryItem) => {
    try {
      const res = await fetch(item.url)
      const blob = await res.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `${item.title.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}.jpg`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
      toast.success('Image downloaded')
    } catch {
      window.open(item.url, '_blank')
      toast.success('Opened image in new tab')
    }
  }

  const shareImage = (item: GalleryItem) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(item.url).then(() => toast.success('Link copied!'))
    } else {
      toast.success('Link copied!')
    }
  }

  return (
    <div className="min-h-screen">
      {/* Hero header */}
      <header className="relative overflow-hidden border-b">
        <div className="absolute inset-0 bg-dots opacity-30" />
        <div className="absolute inset-0 bg-gradient-to-br from-emerald-500/10 via-transparent to-amber-500/10" />
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
          <SectionHeading
            eyebrow="Visual Story"
            title={<span className="text-gradient">University Gallery</span>}
            description="A visual journey through campus life — laboratories, classrooms, hackathons, graduations and beyond."
          />

          {/* Stats row */}
          <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="rounded-xl border bg-card p-4">
              <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                <Images className="size-4 text-primary" /> Total Photos
              </div>
              <div className="text-2xl font-bold tabular-nums mt-1">
                {loading ? '—' : <AnimatedCounter value={data?.items?.length ?? 0} />}
              </div>
            </div>
            <div className="rounded-xl border bg-card p-4">
              <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                <span className="size-2 rounded-full bg-amber-500" /> Categories
              </div>
              <div className="text-2xl font-bold tabular-nums mt-1">{GALLERY_CATEGORIES.length}</div>
            </div>
            <div className="rounded-xl border bg-card p-4">
              <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                <span className="size-2 rounded-full bg-emerald-500" /> Showing
              </div>
              <div className="text-2xl font-bold tabular-nums mt-1">{items.length}</div>
            </div>
            <div className="rounded-xl border bg-card p-4">
              <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                <span className="size-2 rounded-full bg-rose-500" /> Featured
              </div>
              <div className="text-2xl font-bold tabular-nums mt-1">
                {data?.items?.filter((i) => i.category === 'GRADUATION').length ?? 0}
              </div>
            </div>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6">
        {/* Search + refresh */}
        <div className="flex flex-col sm:flex-row gap-3 mb-6">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
            <Input
              placeholder="Search photos by title, author, or description…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
          <Button variant="outline" size="icon" onClick={() => refetch()} aria-label="Refresh">
            <RefreshCw className={cn('size-4', loading && 'animate-spin')} />
          </Button>
        </div>

        {/* Category filter tabs with sliding pill */}
        <div className="relative mb-6 -mx-4 sm:mx-0 px-4 sm:px-0 overflow-x-auto no-scrollbar">
          <div className="flex gap-2 min-w-max pb-1">
            {TABS.map((tab) => {
              const active = activeCat === tab.id
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveCat(tab.id)}
                  className={cn(
                    'relative inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-sm font-medium transition-colors',
                    active ? 'text-primary-foreground' : 'text-muted-foreground hover:text-foreground bg-muted hover:bg-muted/80'
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="gallery-tab-pill"
                      className="absolute inset-0 rounded-full bg-primary"
                      transition={{ type: 'spring', stiffness: 400, damping: 32 }}
                    />
                  )}
                  <span className="relative z-10">{tab.label}</span>
                </button>
              )
            })}
          </div>
        </div>

        {/* Loading state */}
        {loading ? (
          <div className="columns-2 md:columns-3 lg:columns-4 gap-4">
            {Array.from({ length: 10 }).map((_, i) => {
              const heights = ['h-48', 'h-64', 'h-56', 'h-72', 'h-52']
              return (
                <div key={i} className="break-inside-avoid mb-4">
                  <Skeleton className={cn('w-full rounded-xl', heights[i % heights.length])} />
                </div>
              )
            })}
          </div>
        ) : items.length === 0 ? (
          <EmptyState
            title="No photos found"
            description="Try a different category or clear your search to see more photos."
            icon={<Images className="size-12" />}
            action={
              <Button variant="outline" onClick={() => { setSearch(''); setActiveCat('ALL') }}>
                Reset filters
              </Button>
            }
            className="my-12"
          />
        ) : (
          <motion.div
            layout
            className="columns-2 md:columns-3 lg:columns-4 gap-4"
          >
            <AnimatePresence mode="popLayout">
              {items.map((item, i) => (
                <ImageCard
                  key={item.id}
                  item={item}
                  index={i}
                  onOpen={() => setLightboxIdx(i)}
                />
              ))}
            </AnimatePresence>
          </motion.div>
        )}
      </div>

      {/* Lightbox */}
      <Dialog open={lightboxIdx !== null} onOpenChange={(o) => !o && setLightboxIdx(null)}>
        <DialogContent className="max-w-6xl p-0 overflow-hidden bg-black/95 border-0">
          <DialogTitle className="sr-only">Photo viewer</DialogTitle>
          {lightboxIdx !== null && items[lightboxIdx] && (
            <div className="relative flex flex-col">
              {/* Image */}
              <div className="relative flex items-center justify-center min-h-[50vh] max-h-[75vh]">
                <SmartImage
                  src={items[lightboxIdx].url}
                  alt={items[lightboxIdx].title}
                  className="w-full h-full"
                  imgClassName="object-contain max-h-[75vh]"
                />

                {/* close button */}
                <button
                  onClick={() => setLightboxIdx(null)}
                  aria-label="Close"
                  className="absolute top-3 right-3 size-9 inline-flex items-center justify-center rounded-full bg-black/60 backdrop-blur-sm text-white hover:bg-destructive"
                >
                  <X className="size-5" />
                </button>

                {/* nav buttons */}
                {items.length > 1 && (
                  <>
                    <button
                      onClick={() => setLightboxIdx((i) => (i === null ? i : (i - 1 + items.length) % items.length))}
                      aria-label="Previous"
                      className="absolute left-3 top-1/2 -translate-y-1/2 size-10 inline-flex items-center justify-center rounded-full bg-black/60 backdrop-blur-sm text-white hover:bg-primary"
                    >
                      <ChevronLeft className="size-6" />
                    </button>
                    <button
                      onClick={() => setLightboxIdx((i) => (i === null ? i : (i + 1) % items.length))}
                      aria-label="Next"
                      className="absolute right-3 top-1/2 -translate-y-1/2 size-10 inline-flex items-center justify-center rounded-full bg-black/60 backdrop-blur-sm text-white hover:bg-primary"
                    >
                      <ChevronRight className="size-6" />
                    </button>
                  </>
                )}

                {/* counter */}
                <div className="absolute bottom-3 left-1/2 -translate-x-1/2 bg-black/60 backdrop-blur-sm rounded-full px-3 py-1 text-xs text-white">
                  {lightboxIdx + 1} / {items.length}
                </div>
              </div>

              {/* Info panel */}
              <div className="bg-card text-card-foreground p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <Badge className={cn('border-0', CATEGORY_COLOR[items[lightboxIdx].category] ?? 'bg-muted text-muted-foreground')}>
                      {CATEGORY_LABEL[items[lightboxIdx].category] ?? items[lightboxIdx].category}
                    </Badge>
                    {items[lightboxIdx].author && (
                      <span className="text-xs text-muted-foreground flex items-center gap-1">
                        <User className="size-3" /> {items[lightboxIdx].author}
                      </span>
                    )}
                  </div>
                  <h3 className="font-semibold text-base sm:text-lg leading-snug">{items[lightboxIdx].title}</h3>
                  {items[lightboxIdx].description && (
                    <p className="text-sm text-muted-foreground mt-1 line-clamp-2">{items[lightboxIdx].description}</p>
                  )}
                </div>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" onClick={() => shareImage(items[lightboxIdx])}>
                    <Share2 className="size-4" /> Share
                  </Button>
                  <Button size="sm" onClick={() => downloadImage(items[lightboxIdx])}>
                    <Download className="size-4" /> Download
                  </Button>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
