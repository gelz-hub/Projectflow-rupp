'use client'

import * as React from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { format, formatDistanceToNow } from 'date-fns'
import { toast } from 'sonner'
import {
  Search,
  Bookmark,
  BookmarkCheck,
  Heart,
  Share2,
  ArrowRight,
  Newspaper,
  TrendingUp,
  Clock,
  ChevronDown,
  Sparkles,
  RefreshCw,
} from 'lucide-react'

import { useAppStore } from '@/lib/store'
import { CONTENT_TYPES } from '@/lib/constants'
import { useFetch } from '@/hooks/use-fetch'
import { cn } from '@/lib/utils'
import {
  Card,
  CardContent,
} from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import { Skeleton } from '@/components/ui/skeleton'
import { SmartImage, EmptyState, SectionHeading, AnimatedCounter } from '@/components/ui-shared'

// ---------- helpers ----------
const parse = <T,>(v: string | null | undefined, fallback: T): T => {
  try {
    return v ? (JSON.parse(v) as T) : fallback
  } catch {
    return fallback
  }
}

type ContentItem = {
  id: string
  type: string
  title: string
  slug: string
  excerpt: string
  body: string
  coverImage: string
  gallery?: string | null
  category?: string | null
  tags?: string | null
  authorName: string
  authorAvatar?: string | null
  readTime?: number
  likes?: number
  bookmarks?: number
  eventDate?: string | null
  eventLocation?: string | null
  createdAt: string
}

// ---------- bookmark & like localStorage hooks ----------
function useLocalSet(key: string) {
  const [items, setItems] = React.useState<string[]>([])
  React.useEffect(() => {
    try {
      const raw = localStorage.getItem(key)
      setItems(raw ? JSON.parse(raw) : [])
    } catch {
      setItems([])
    }
  }, [key])
  const toggle = React.useCallback(
    (id: string) => {
      setItems((prev) => {
        const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
        try {
          localStorage.setItem(key, JSON.stringify(next))
        } catch {
          /* ignore */
        }
        return next
      })
    },
    [key]
  )
  return { items, toggle }
}

const TYPE_LABEL: Record<string, string> = Object.fromEntries(
  CONTENT_TYPES.map((t) => [t.id, t.label])
)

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

// ---------- News card ----------
function NewsCard({
  item,
  index,
  bookmarked,
  liked,
  onBookmark,
  onLike,
  onShare,
  onOpen,
}: {
  item: ContentItem
  index: number
  bookmarked: boolean
  liked: boolean
  onBookmark: () => void
  onLike: () => void
  onShare: () => void
  onOpen: () => void
}) {
  const tags = parse<string[]>(item.tags, []).slice(0, 3)
  // Variable heights based on image aspect — pick from a deterministic palette
  const heights = ['h-44', 'h-56', 'h-64', 'h-48', 'h-72', 'h-52']
  const imgCls = heights[index % heights.length]

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.35, delay: Math.min(index * 0.04, 0.4) }}
      className="break-inside-avoid mb-4"
    >
      <Card className="overflow-hidden gap-0 py-0 hover:shadow-xl transition-shadow duration-300 group">
        {/* image */}
        <button
          onClick={onOpen}
          className="relative block w-full overflow-hidden rounded-t-xl"
          aria-label={`Read ${item.title}`}
        >
          <SmartImage
            src={item.coverImage}
            alt={item.title}
            className={cn('w-full', imgCls)}
            imgClassName="group-hover:scale-105 transition-transform duration-700"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/0 to-transparent" />
          <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
            <Badge className={cn('border-0 backdrop-blur-sm', TYPE_BADGE_CLS[item.type] ?? 'bg-muted text-muted-foreground')}>
              {TYPE_LABEL[item.type] ?? item.type}
            </Badge>
            {item.featured && (
              <Badge className="border-0 bg-accent text-accent-foreground backdrop-blur-sm">
                <Sparkles className="size-3" /> Featured
              </Badge>
            )}
          </div>
          <div className="absolute bottom-3 left-3 right-3 flex items-center gap-2 text-white/90 text-xs">
            <Clock className="size-3.5" />
            <span>{item.readTime ?? 5} min read</span>
            <span className="mx-1">·</span>
            <span>{format(new Date(item.createdAt), 'MMM d, yyyy')}</span>
          </div>
        </button>

        <CardContent className="p-4 space-y-3">
          {/* tags */}
          {tags.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {tags.map((t) => (
                <span
                  key={t}
                  className="inline-flex items-center rounded-md bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground"
                >
                  #{t}
                </span>
              ))}
            </div>
          )}

          {/* title */}
          <button onClick={onOpen} className="text-left w-full">
            <h3 className="font-semibold text-base sm:text-lg leading-snug line-clamp-3 group-hover:text-primary transition-colors">
              {item.title}
            </h3>
          </button>

          {/* excerpt */}
          <p className="text-sm text-muted-foreground line-clamp-3 leading-relaxed">
            {item.excerpt}
          </p>

          {/* event date / location */}
          {item.eventDate && (
            <div className="text-xs text-amber-700 dark:text-amber-300 flex items-center gap-1.5">
              <Clock className="size-3.5" />
              <span>{format(new Date(item.eventDate), 'EEE, MMM d · h:mm a')}</span>
              {item.eventLocation && (
                <>
                  <span className="mx-1">·</span>
                  <span>{item.eventLocation}</span>
                </>
              )}
            </div>
          )}

          {/* footer */}
          <div className="flex items-center justify-between pt-1">
            <div className="flex items-center gap-2 min-w-0">
              <Avatar className="size-7">
                {item.authorAvatar && <AvatarImage src={item.authorAvatar} alt={item.authorName} />}
                <AvatarFallback className="text-xs">
                  {item.authorName.slice(0, 2).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0">
                <div className="text-xs font-medium truncate">{item.authorName}</div>
                <div className="text-[11px] text-muted-foreground">
                  {formatDistanceToNow(new Date(item.createdAt), { addSuffix: true })}
                </div>
              </div>
            </div>
          </div>

          {/* actions */}
          <div className="flex items-center justify-between border-t pt-3 -mx-4 px-4">
            <div className="flex items-center gap-1">
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    size="icon"
                    variant="ghost"
                    className={cn('size-8', liked && 'text-rose-500')}
                    onClick={onLike}
                  >
                    <Heart className={cn('size-4', liked && 'fill-current')} />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>{liked ? 'Unlike' : 'Like'}</TooltipContent>
              </Tooltip>
              <span className="text-xs text-muted-foreground w-7 tabular-nums">
                {(item.likes ?? 0) + (liked ? 1 : 0)}
              </span>

              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    size="icon"
                    variant="ghost"
                    className={cn('size-8', bookmarked && 'text-primary')}
                    onClick={onBookmark}
                  >
                    {bookmarked ? <BookmarkCheck className="size-4" /> : <Bookmark className="size-4" />}
                  </Button>
                </TooltipTrigger>
                <TooltipContent>{bookmarked ? 'Remove bookmark' : 'Bookmark'}</TooltipContent>
              </Tooltip>

              <Tooltip>
                <TooltipTrigger asChild>
                  <Button size="icon" variant="ghost" className="size-8" onClick={onShare}>
                    <Share2 className="size-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Share</TooltipContent>
              </Tooltip>
            </div>

            <Button size="sm" variant="ghost" onClick={onOpen} className="text-primary hover:text-primary">
              Read more
              <ArrowRight className="size-3.5" />
            </Button>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  )
}

// ---------- Main view ----------
export function NewsView() {
  const navigate = useAppStore((s) => s.navigate)
  const [activeTab, setActiveTab] = React.useState<string>('ALL')
  const [search, setSearch] = React.useState('')
  const [sort, setSort] = React.useState<'latest' | 'liked' | 'bookmarked'>('latest')
  const [visible, setVisible] = React.useState(9)

  // Fetch all for counts
  const allUrl = '/api/contents?limit=100'
  const { data: allData, loading: allLoading } = useFetch<{ items: ContentItem[] }>(allUrl, [])

  // Fetch by tab (no type filter for ALL)
  const tabUrl = activeTab === 'ALL' ? '/api/contents?limit=100' : `/api/contents?type=${activeTab}&limit=100`
  const { data, loading, refetch } = useFetch<{ items: ContentItem[] }>(tabUrl, [activeTab])

  // Bookmarks & likes
  const bookmarks = useLocalSet('bookmarks')
  const likes = useLocalSet('content-likes')

  // Compute counts per type from allData
  const counts = React.useMemo(() => {
    const map: Record<string, number> = { ALL: 0 }
    for (const t of CONTENT_TYPES) map[t.id] = 0
    if (allData?.items) {
      for (const it of allData.items) {
        map.ALL++
        if (map[it.type] !== undefined) map[it.type]++
      }
    }
    return map
  }, [allData])

  // Filter + sort
  const items = React.useMemo(() => {
    const list = data?.items ? [...data.items] : []
    const filtered = search.trim()
      ? list.filter((it) =>
          it.title.toLowerCase().includes(search.toLowerCase()) ||
          it.excerpt.toLowerCase().includes(search.toLowerCase())
        )
      : list
    filtered.sort((a, b) => {
      if (sort === 'liked') return (b.likes ?? 0) - (a.likes ?? 0)
      if (sort === 'bookmarked') return (b.bookmarks ?? 0) - (a.bookmarks ?? 0)
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    })
    return filtered
  }, [data, search, sort])

  // Reset visible when tab/search/sort changes
  React.useEffect(() => {
    setVisible(9)
  }, [activeTab, search, sort])

  const handleShare = (item: ContentItem) => {
    const url = `${window.location.origin}/?view=news-detail&id=${item.id}`
    if (navigator.clipboard) {
      navigator.clipboard.writeText(url).then(() => toast.success('Link copied!'))
    } else {
      toast.success('Link copied!')
    }
  }

  const TABS = [{ id: 'ALL', label: 'All' }, ...CONTENT_TYPES.map((t) => ({ id: t.id, label: t.label }))]

  return (
    <div className="min-h-screen">
      {/* Hero header */}
      <header className="relative overflow-hidden border-b">
        <div className="absolute inset-0 bg-grid opacity-30" />
        <div className="absolute inset-0 bg-gradient-to-br from-emerald-500/10 via-transparent to-amber-500/10" />
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
          <SectionHeading
            eyebrow="RUPP News Hub"
            title={<span className="text-gradient">News & University Updates</span>}
            description="Stories, announcements, events and research from across campus — curated daily for students, faculty, and partners."
          />

          {/* Stats row */}
          <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-3">
            <StatCard label="Total Stories" value={counts.ALL} loading={allLoading} icon={<Newspaper className="size-4" />} />
            <StatCard label="Events This Week" value={items.filter((i) => i.type === 'EVENT').length} icon={<Clock className="size-4" />} />
            <StatCard label="Bookmarked" value={bookmarks.items.length} icon={<Bookmark className="size-4" />} />
            <StatCard label="Liked" value={likes.items.length} icon={<TrendingUp className="size-4" />} />
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6">
        {/* Search + sort + refresh row */}
        <div className="flex flex-col sm:flex-row gap-3 mb-6">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
            <Input
              placeholder="Search by title or excerpt…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
          <Select value={sort} onValueChange={(v) => setSort(v as typeof sort)}>
            <SelectTrigger className="w-full sm:w-44">
              <SelectValue placeholder="Sort" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="latest">
                <span className="flex items-center gap-2"><Clock className="size-3.5" /> Latest</span>
              </SelectItem>
              <SelectItem value="liked">
                <span className="flex items-center gap-2"><TrendingUp className="size-3.5" /> Most liked</span>
              </SelectItem>
              <SelectItem value="bookmarked">
                <span className="flex items-center gap-2"><Bookmark className="size-3.5" /> Most bookmarked</span>
              </SelectItem>
            </SelectContent>
          </Select>
          <Button variant="outline" size="icon" onClick={() => refetch()} aria-label="Refresh">
            <RefreshCw className={cn('size-4', loading && 'animate-spin')} />
          </Button>
        </div>

        {/* Filter tabs */}
        <div className="relative mb-6 -mx-4 sm:mx-0 px-4 sm:px-0 overflow-x-auto no-scrollbar">
          <div className="flex gap-2 min-w-max pb-1">
            {TABS.map((tab) => {
              const active = activeTab === tab.id
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={cn(
                    'relative inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors',
                    active ? 'text-primary-foreground' : 'text-muted-foreground hover:text-foreground bg-muted hover:bg-muted/80'
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="news-tab-pill"
                      className="absolute inset-0 rounded-full bg-primary"
                      transition={{ type: 'spring', stiffness: 400, damping: 32 }}
                    />
                  )}
                  <span className="relative z-10">{tab.label}</span>
                  <span
                    className={cn(
                      'relative z-10 inline-flex items-center justify-center rounded-full px-1.5 py-0.5 text-[10px] font-semibold tabular-nums',
                      active ? 'bg-primary-foreground/20 text-primary-foreground' : 'bg-background text-muted-foreground'
                    )}
                  >
                    {counts[tab.id] ?? 0}
                  </span>
                </button>
              )
            })}
          </div>
        </div>

        {/* Loading skeleton */}
        {loading && !items.length ? (
          <div className="columns-1 sm:columns-2 lg:columns-3 gap-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="break-inside-avoid mb-4">
                <Card className="overflow-hidden py-0 gap-0">
                  <Skeleton className={cn('w-full', ['h-44', 'h-56', 'h-64'][i % 3])} />
                  <div className="p-4 space-y-3">
                    <Skeleton className="h-3 w-20" />
                    <Skeleton className="h-5 w-3/4" />
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-4 w-2/3" />
                    <div className="flex items-center gap-2 pt-2">
                      <Skeleton className="size-7 rounded-full" />
                      <Skeleton className="h-3 w-24" />
                    </div>
                  </div>
                </Card>
              </div>
            ))}
          </div>
        ) : items.length === 0 ? (
          <EmptyState
            title="No stories found"
            description="Try adjusting your search or switching tabs to see more university updates."
            icon={<Newspaper className="size-12" />}
            action={
              <Button variant="outline" onClick={() => { setSearch(''); setActiveTab('ALL') }}>
                Reset filters
              </Button>
            }
            className="my-12"
          />
        ) : (
          <>
            <div className="columns-1 sm:columns-2 lg:columns-3 gap-4">
              <AnimatePresence mode="popLayout">
                {items.slice(0, visible).map((item, i) => (
                  <NewsCard
                    key={item.id}
                    item={item}
                    index={i}
                    bookmarked={bookmarks.items.includes(item.id)}
                    liked={likes.items.includes(item.id)}
                    onBookmark={() => {
                      bookmarks.toggle(item.id)
                      toast.success(bookmarks.items.includes(item.id) ? 'Removed bookmark' : 'Bookmarked!')
                    }}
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
                <Button
                  variant="outline"
                  size="lg"
                  onClick={() => setVisible((v) => v + 9)}
                >
                  Load more
                  <ChevronDown className="size-4" />
                  <span className="text-xs text-muted-foreground ml-1">
                    ({items.length - visible} more)
                  </span>
                </Button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}

function StatCard({
  label,
  value,
  loading,
  icon,
}: {
  label: string
  value: number
  loading?: boolean
  icon?: React.ReactNode
}) {
  return (
    <Card className="p-4 gap-2">
      <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
        <span className="text-primary">{icon}</span>
        {label}
      </div>
      <div className="text-2xl font-bold tabular-nums">
        {loading ? '—' : <AnimatedCounter value={value} />}
      </div>
    </Card>
  )
}
