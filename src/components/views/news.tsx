'use client'

import * as React from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { format, formatDistanceToNow } from 'date-fns'
import { toast } from 'sonner'
import {
  Search, Bookmark, BookmarkCheck, Heart, Share2, ArrowRight,
  Newspaper, TrendingUp, Clock, ChevronDown, Sparkles, RefreshCw,
  LayoutGrid, List, MapPin,
} from 'lucide-react'

import { useAppStore } from '@/lib/store'
import { CONTENT_TYPES } from '@/lib/constants'
import { useFetch } from '@/hooks/use-fetch'
import { cn } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { Skeleton } from '@/components/ui/skeleton'
import { SmartImage, EmptyState, AnimatedCounter } from '@/components/ui-shared'

// ---------- helpers ----------
const parse = <T,>(v: string | null | undefined, fallback: T): T => {
  try { return v ? (JSON.parse(v) as T) : fallback } catch { return fallback }
}

type ContentItem = {
  id: string; type: string; title: string; slug: string; excerpt: string
  body: string; coverImage: string; gallery?: string | null; category?: string | null
  tags?: string | null; authorName: string; authorAvatar?: string | null
  readTime?: number; likes?: number; bookmarks?: number; featured?: boolean
  eventDate?: string | null; eventLocation?: string | null; createdAt: string
}

function useLocalSet(key: string) {
  const [items, setItems] = React.useState<string[]>([])
  React.useEffect(() => {
    try { const raw = localStorage.getItem(key); setItems(raw ? JSON.parse(raw) : []) } catch { setItems([]) }
  }, [key])
  const toggle = React.useCallback((id: string) => {
    setItems((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
      try { localStorage.setItem(key, JSON.stringify(next)) } catch {}
      return next
    })
  }, [key])
  return { items, toggle }
}

const TYPE_LABEL: Record<string, string> = Object.fromEntries(CONTENT_TYPES.map((t) => [t.id, t.label]))
const TYPE_BADGE_CLS: Record<string, string> = {
  NEWS: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
  ANNOUNCEMENT: 'bg-amber-500/15 text-amber-700 dark:text-amber-300',
  EVENT: 'bg-rose-500/15 text-rose-700 dark:text-rose-300',
  RESEARCH: 'bg-fuchsia-500/15 text-fuchsia-700 dark:text-fuchsia-300',
  SCHOLARSHIP: 'bg-cyan-500/15 text-cyan-700 dark:text-cyan-300',
  SEMINAR: 'bg-orange-500/15 text-orange-700 dark:text-orange-300',
  WORKSHOP: 'bg-pink-500/15 text-pink-700 dark:text-pink-300',
  ACADEMIC_CALENDAR: 'bg-slate-500/15 text-slate-700 dark:text-slate-300',
  COMPETITION: 'bg-lime-500/15 text-lime-700 dark:text-lime-300',
}

/* ── Featured Article Card ── */
function FeaturedArticle({ item, bookmarked, liked, onBookmark, onLike, onShare, onOpen }: {
  item: ContentItem; bookmarked: boolean; liked: boolean
  onBookmark: () => void; onLike: () => void; onShare: () => void; onOpen: () => void
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: [0, 0, 0.2, 1] }}
      className="saas-card overflow-hidden group lg:col-span-2 lg:row-span-2"
    >
      {/* Image */}
      <button onClick={onOpen} className="relative block w-full overflow-hidden rounded-t-[20px]" aria-label={`Read ${item.title}`}>
        <SmartImage src={item.coverImage} alt={item.title} className="w-full h-64 sm:h-80 lg:h-96"
          imgClassName="group-hover:scale-103 transition-transform duration-500 ease-out" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
        <div className="absolute top-4 left-4 flex flex-wrap gap-2">
          <Badge className={cn('border-0 backdrop-blur-sm', TYPE_BADGE_CLS[item.type] ?? 'bg-muted text-muted-foreground')}>
            {TYPE_LABEL[item.type] ?? item.type}
          </Badge>
          <Badge className="border-0 bg-[#10B981] text-white backdrop-blur-sm">
            <Sparkles className="size-3 mr-1" /> Featured
          </Badge>
        </div>
      </button>

      {/* Content */}
      <div className="p-6 space-y-3">
        <button onClick={onOpen} className="text-left w-full">
          <h2 className="text-xl sm:text-2xl lg:text-3xl font-bold leading-tight saas-text group-hover:saas-text-emerald transition-colors line-clamp-2"
            style={{ fontFamily: 'var(--font-inter)', letterSpacing: '-0.02em' }}>
            {item.title}
          </h2>
        </button>
        <p className="text-sm sm:text-base saas-text-2 line-clamp-3 leading-relaxed" style={{ fontFamily: 'var(--font-inter)' }}>
          {item.excerpt}
        </p>

        {/* Author + date + read time */}
        <div className="flex items-center gap-3">
          <Avatar className="size-8">
            {item.authorAvatar && <AvatarImage src={item.authorAvatar} alt={item.authorName} />}
            <AvatarFallback className="text-xs">{item.authorName.slice(0, 2).toUpperCase()}</AvatarFallback>
          </Avatar>
          <div className="flex flex-wrap items-center gap-2 text-xs saas-text-2" style={{ fontFamily: 'var(--font-inter)' }}>
            <span className="font-medium saas-text">{item.authorName}</span>
            <span>·</span>
            <span>{format(new Date(item.createdAt), 'MMM d, yyyy')}</span>
            <span>·</span>
            <span className="flex items-center gap-1"><Clock className="size-3" /> {item.readTime ?? 5} min read</span>
          </div>
        </div>

        {/* Event date if applicable */}
        {item.eventDate && (
          <div className="text-xs flex items-center gap-1.5" style={{ color: '#F59E0B' }}>
            <MapPin className="size-3.5" />
            {format(new Date(item.eventDate), 'EEE, MMM d · h:mm a')}
            {item.eventLocation && <span>· {item.eventLocation}</span>}
          </div>
        )}

        {/* Actions */}
        <div className="flex items-center justify-between pt-2 border-t border-[var(--saas-border)]">
          <div className="flex items-center gap-1">
            <Tooltip><TooltipTrigger asChild>
              <Button size="icon" variant="ghost" className={cn('size-8', liked && 'text-rose-500')} onClick={onLike}>
                <Heart className={cn('size-4', liked && 'fill-current')} />
              </Button>
            </TooltipTrigger><TooltipContent>{liked ? 'Unlike' : 'Like'}</TooltipContent></Tooltip>
            <span className="text-xs saas-text-2 w-7 tabular-nums">{(item.likes ?? 0) + (liked ? 1 : 0)}</span>

            <Tooltip><TooltipTrigger asChild>
              <Button size="icon" variant="ghost" className={cn('size-8', bookmarked && 'saas-text-emerald')} onClick={onBookmark}>
                {bookmarked ? <BookmarkCheck className="size-4" /> : <Bookmark className="size-4" />}
              </Button>
            </TooltipTrigger><TooltipContent>{bookmarked ? 'Remove bookmark' : 'Bookmark'}</TooltipContent></Tooltip>

            <Tooltip><TooltipTrigger asChild>
              <Button size="icon" variant="ghost" className="size-8" onClick={onShare}>
                <Share2 className="size-4" />
              </Button>
            </TooltipTrigger><TooltipContent>Share</TooltipContent></Tooltip>
          </div>
          <Button size="sm" variant="ghost" onClick={onOpen} className="saas-text-emerald group/btn">
            Read More
            <ArrowRight className="size-3.5 ml-1 transition-transform group-hover/btn:translate-x-0.5" />
          </Button>
        </div>
      </div>
    </motion.div>
  )
}

/* ── Secondary News Card ── */
function NewsCard({ item, index, bookmarked, liked, onBookmark, onLike, onShare, onOpen }: {
  item: ContentItem; index: number; bookmarked: boolean; liked: boolean
  onBookmark: () => void; onLike: () => void; onShare: () => void; onOpen: () => void
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25, ease: [0, 0, 0.2, 1], delay: Math.min(index * 0.04, 0.3) }}
    >
      <div className="saas-card overflow-hidden h-full flex flex-col group">
        {/* Image — fixed height */}
        <button onClick={onOpen} className="relative block w-full overflow-hidden rounded-t-[20px] shrink-0" aria-label={`Read ${item.title}`}>
          <SmartImage src={item.coverImage} alt={item.title} className="w-full h-40"
            imgClassName="group-hover:scale-103 transition-transform duration-500 ease-out" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent" />
          <div className="absolute top-3 left-3">
            <Badge className={cn('border-0 backdrop-blur-sm text-[10px]', TYPE_BADGE_CLS[item.type] ?? 'bg-muted text-muted-foreground')}>
              {TYPE_LABEL[item.type] ?? item.type}
            </Badge>
          </div>
        </button>

        {/* Content — flex-1 so all cards match height */}
        <div className="p-4 flex flex-col flex-1">
          <button onClick={onOpen} className="text-left w-full">
            <h3 className="font-semibold text-sm sm:text-base leading-snug saas-text group-hover:saas-text-emerald transition-colors line-clamp-2"
              style={{ fontFamily: 'var(--font-inter)' }}>
              {item.title}
            </h3>
          </button>
          <p className="mt-1.5 text-xs saas-text-2 line-clamp-3 leading-relaxed flex-1" style={{ fontFamily: 'var(--font-inter)' }}>
            {item.excerpt}
          </p>

          {/* Event date */}
          {item.eventDate && (
            <div className="mt-2 text-[11px] flex items-center gap-1" style={{ color: '#F59E0B' }}>
              <Clock className="size-3" />
              {format(new Date(item.eventDate), 'MMM d · h:mm a')}
            </div>
          )}

          {/* Footer */}
          <div className="flex items-center justify-between mt-3 pt-3 border-t border-[var(--saas-border)]">
            <div className="flex items-center gap-1.5 min-w-0">
              <Avatar className="size-5 shrink-0">
                {item.authorAvatar && <AvatarImage src={item.authorAvatar} alt={item.authorName} />}
                <AvatarFallback className="text-[9px]">{item.authorName.slice(0, 2).toUpperCase()}</AvatarFallback>
              </Avatar>
              <span className="text-[11px] font-medium saas-text truncate" style={{ fontFamily: 'var(--font-inter)' }}>{item.authorName}</span>
              <span className="text-[11px] saas-text-2 shrink-0">· {item.readTime ?? 5}m</span>
            </div>
            <div className="flex items-center gap-0.5 shrink-0">
              <Tooltip><TooltipTrigger asChild>
                <Button size="icon" variant="ghost" className={cn('size-7', liked && 'text-rose-500')} onClick={onLike}>
                  <Heart className={cn('size-3.5', liked && 'fill-current')} />
                </Button>
              </TooltipTrigger><TooltipContent>Like</TooltipContent></Tooltip>
              <Tooltip><TooltipTrigger asChild>
                <Button size="icon" variant="ghost" className={cn('size-7', bookmarked && 'saas-text-emerald')} onClick={onBookmark}>
                  {bookmarked ? <BookmarkCheck className="size-3.5" /> : <Bookmark className="size-3.5" />}
                </Button>
              </TooltipTrigger><TooltipContent>Bookmark</TooltipContent></Tooltip>
              <Tooltip><TooltipTrigger asChild>
                <Button size="icon" variant="ghost" className="size-7" onClick={onShare}>
                  <Share2 className="size-3.5" />
                </Button>
              </TooltipTrigger><TooltipContent>Share</TooltipContent></Tooltip>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  )
}

/* ── Main View ── */
export function NewsView() {
  const navigate = useAppStore((s) => s.navigate)
  const [activeTab, setActiveTab] = React.useState<string>('ALL')
  const [search, setSearch] = React.useState('')
  const [sort, setSort] = React.useState<'latest' | 'liked' | 'bookmarked'>('latest')
  const [visible, setVisible] = React.useState(10)

  const allUrl = '/api/contents?limit=100'
  const { data: allData, loading: allLoading } = useFetch<{ items: ContentItem[] }>(allUrl, [])
  const tabUrl = activeTab === 'ALL' ? '/api/contents?limit=100' : `/api/contents?type=${activeTab}&limit=100`
  const { data, loading, refetch } = useFetch<{ items: ContentItem[] }>(tabUrl, [activeTab])

  const bookmarks = useLocalSet('bookmarks')
  const likes = useLocalSet('content-likes')

  const counts = React.useMemo(() => {
    const map: Record<string, number> = { ALL: 0 }
    for (const t of CONTENT_TYPES) map[t.id] = 0
    if (allData?.items) { for (const it of allData.items) { map.ALL++; if (map[it.type] !== undefined) map[it.type]++ } }
    return map
  }, [allData])

  const items = React.useMemo(() => {
    const list = data?.items ? [...data.items] : []
    const filtered = search.trim()
      ? list.filter((it) => it.title.toLowerCase().includes(search.toLowerCase()) || it.excerpt.toLowerCase().includes(search.toLowerCase()))
      : list
    filtered.sort((a, b) => {
      if (sort === 'liked') return (b.likes ?? 0) - (a.likes ?? 0)
      if (sort === 'bookmarked') return (b.bookmarks ?? 0) - (a.bookmarks ?? 0)
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    })
    return filtered
  }, [data, search, sort])

  React.useEffect(() => { setVisible(10) }, [activeTab, search, sort])

  const handleShare = (item: ContentItem) => {
    const url = `${window.location.origin}/?view=news-detail&id=${item.id}`
    if (navigator.clipboard) navigator.clipboard.writeText(url).then(() => toast.success('Link copied!'))
    else toast.success('Link copied!')
  }

  // Priority filters: All, News, Events, Announcements, Workshops, Scholarships, Competitions
  const FILTER_CHIPS = [
    { id: 'ALL', label: 'All' },
    { id: 'NEWS', label: 'News' },
    { id: 'EVENT', label: 'Events' },
    { id: 'ANNOUNCEMENT', label: 'Announcements' },
    { id: 'WORKSHOP', label: 'Workshops' },
    { id: 'SCHOLARSHIP', label: 'Scholarships' },
    { id: 'COMPETITION', label: 'Competitions' },
  ]

  // Split: first item = featured, rest = grid
  const featuredItem = items[0]
  const remainingItems = items.slice(1)

  return (
    <div className="min-h-screen" style={{ fontFamily: 'var(--font-inter)' }}>
      {/* Header */}
      <header className="saas-nav border-b border-[var(--saas-border)]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
          <div className="max-w-2xl">
            <div className="saas-eyebrow mb-2">RUPP News Hub</div>
            <h1 className="saas-display text-3xl sm:text-4xl" style={{ fontSize: 'clamp(1.75rem, 4vw, 2.5rem)' }}>
              News & Updates
            </h1>
            <p className="saas-body mt-3 max-w-xl">
              Stay informed with the latest university announcements, research activities, seminars, workshops, competitions, scholarships, and campus events.
            </p>
          </div>

          {/* Stats */}
          <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-3">
            <StatCard label="Total Stories" value={counts.ALL} loading={allLoading} icon={<Newspaper className="size-4" />} />
            <StatCard label="Events" value={counts.EVENT ?? 0} icon={<Clock className="size-4" />} />
            <StatCard label="Bookmarked" value={bookmarks.items.length} icon={<Bookmark className="size-4" />} />
            <StatCard label="Liked" value={likes.items.length} icon={<TrendingUp className="size-4" />} />
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6">
        {/* Search + sort + refresh */}
        <div className="flex flex-col sm:flex-row gap-3 mb-5">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 saas-text-2" />
            <Input
              placeholder="Search stories..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
              style={{ fontFamily: 'var(--font-inter)' }}
            />
          </div>
          <Select value={sort} onValueChange={(v) => setSort(v as typeof sort)}>
            <SelectTrigger className="w-full sm:w-40"><SelectValue placeholder="Sort" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="latest"><span className="flex items-center gap-2"><Clock className="size-3.5" /> Latest</span></SelectItem>
              <SelectItem value="liked"><span className="flex items-center gap-2"><TrendingUp className="size-3.5" /> Popular</span></SelectItem>
              <SelectItem value="bookmarked"><span className="flex items-center gap-2"><Bookmark className="size-3.5" /> Most saved</span></SelectItem>
            </SelectContent>
          </Select>
          <Button variant="outline" size="icon" onClick={() => refetch()} aria-label="Refresh">
            <RefreshCw className={cn('size-4', loading && 'animate-spin')} />
          </Button>
        </div>

        {/* Filter chips */}
        <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1 mb-6">
          {FILTER_CHIPS.map((chip) => {
            const active = activeTab === chip.id
            return (
              <button
                key={chip.id}
                onClick={() => setActiveTab(chip.id)}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-medium whitespace-nowrap transition-all duration-200',
                  active
                    ? 'bg-[#10B981] text-white shadow-sm'
                    : 'saas-text-2 hover:saas-text border border-[var(--saas-border)] hover:border-[#10B981]/40'
                )}
                style={{ fontFamily: 'var(--font-inter)' }}
              >
                {chip.label}
                <span className={cn(
                  'inline-flex items-center justify-center rounded-full px-1.5 py-0.5 text-[10px] font-semibold tabular-nums',
                  active ? 'bg-white/20' : 'bg-[var(--saas-border)] saas-text-2'
                )}>
                  {counts[chip.id] ?? 0}
                </span>
              </button>
            )
          })}
        </div>

        {/* Loading skeleton */}
        {loading && !items.length ? (
          <div className="grid lg:grid-cols-3 gap-5">
            <div className="lg:col-span-2 lg:row-span-2">
              <Skeleton className="h-96 w-full rounded-[20px]" />
            </div>
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-64 w-full rounded-[20px]" />
            ))}
          </div>
        ) : items.length === 0 ? (
          <EmptyState
            title="No stories found"
            description="Try adjusting your search or switching filters."
            icon={<Newspaper className="size-12" />}
            action={<Button variant="outline" onClick={() => { setSearch(''); setActiveTab('ALL') }}>Reset filters</Button>}
            className="my-12"
          />
        ) : (
          <>
            {/* Featured editorial layout */}
            <div className="grid lg:grid-cols-3 gap-5">
              {/* Featured article — spans 2 cols × 2 rows on desktop */}
              {featuredItem && (
                <FeaturedArticle
                  item={featuredItem}
                  bookmarked={bookmarks.items.includes(featuredItem.id)}
                  liked={likes.items.includes(featuredItem.id)}
                  onBookmark={() => { bookmarks.toggle(featuredItem.id); toast.success(bookmarks.items.includes(featuredItem.id) ? 'Removed' : 'Bookmarked!') }}
                  onLike={() => likes.toggle(featuredItem.id)}
                  onShare={() => handleShare(featuredItem)}
                  onOpen={() => navigate('news-detail', { id: featuredItem.id })}
                />
              )}

              {/* Secondary cards — fill remaining grid */}
              <AnimatePresence mode="popLayout">
                {remainingItems.slice(0, visible - 1).map((item, i) => (
                  <NewsCard
                    key={item.id}
                    item={item}
                    index={i}
                    bookmarked={bookmarks.items.includes(item.id)}
                    liked={likes.items.includes(item.id)}
                    onBookmark={() => { bookmarks.toggle(item.id); toast.success(bookmarks.items.includes(item.id) ? 'Removed' : 'Bookmarked!') }}
                    onLike={() => likes.toggle(item.id)}
                    onShare={() => handleShare(item)}
                    onOpen={() => navigate('news-detail', { id: item.id })}
                  />
                ))}
              </AnimatePresence>
            </div>

            {/* Load more */}
            {visible < items.length && (
              <div className="flex justify-center mt-8">
                <Button variant="outline" size="lg" onClick={() => setVisible((v) => v + 9)} style={{ fontFamily: 'var(--font-inter)' }}>
                  Load more
                  <ChevronDown className="size-4 ml-1" />
                  <span className="text-xs saas-text-2 ml-1">({items.length - visible} more)</span>
                </Button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}

function StatCard({ label, value, loading, icon }: { label: string; value: number; loading?: boolean; icon?: React.ReactNode }) {
  return (
    <div className="saas-card p-4">
      <div className="flex items-center gap-2 text-xs font-medium saas-text-2" style={{ fontFamily: 'var(--font-inter)' }}>
        <span className="saas-text-emerald">{icon}</span>
        {label}
      </div>
      <div className="text-2xl font-bold tabular-nums saas-text mt-1" style={{ fontFamily: 'var(--font-inter)' }}>
        {loading ? '—' : <AnimatedCounter value={value} />}
      </div>
    </div>
  )
}
