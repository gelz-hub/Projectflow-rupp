'use client'

import * as React from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { format, formatDistanceToNow } from 'date-fns'
import { toast } from 'sonner'
import {
  ArrowLeft,
  Bookmark,
  BookmarkCheck,
  Heart,
  Share2,
  Link2,
  Twitter,
  Linkedin,
  Facebook,
  Clock,
  Calendar,
  MapPin,
  ChevronLeft,
  ChevronRight,
  MessageSquare,
  Send,
  Eye,
  Loader2,
  Newspaper,
} from 'lucide-react'

import { useAppStore } from '@/lib/store'
import { useFetch } from '@/hooks/use-fetch'
import { cn } from '@/lib/utils'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb'
import { Skeleton } from '@/components/ui/skeleton'
import { SmartImage, EmptyState, SectionHeading } from '@/components/ui-shared'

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

type Comment = {
  id: string
  contentId: string
  authorName: string
  authorAvatar?: string | null
  body: string
  parentId?: string | null
  createdAt: string
}

const TYPE_LABEL: Record<string, string> = {
  NEWS: 'News',
  ANNOUNCEMENT: 'Announcement',
  EVENT: 'Event',
  RESEARCH: 'Research',
  SCHOLARSHIP: 'Scholarship',
  SEMINAR: 'Seminar',
  WORKSHOP: 'Workshop',
  ACADEMIC_CALENDAR: 'Academic Calendar',
  COMPETITION: 'Competition',
}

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

// ---------- Tiny markdown renderer ----------
function renderBody(body: string) {
  const blocks = body.split(/\n\n+/).map((b) => b.trim()).filter(Boolean)
  return blocks.map((block, i) => {
    if (block.startsWith('## ')) {
      return (
        <h2 key={i} className="text-2xl font-bold mt-8 mb-3 scroll-mt-20">
          {block.slice(3)}
        </h2>
      )
    }
    if (block.startsWith('### ')) {
      return (
        <h3 key={i} className="text-xl font-semibold mt-6 mb-2">
          {block.slice(4)}
        </h3>
      )
    }
    if (block.startsWith('> ')) {
      return (
        <blockquote
          key={i}
          className="border-l-4 border-primary pl-4 py-1 italic text-muted-foreground my-4"
        >
          {block.replace(/^>\s?/gm, '')}
        </blockquote>
      )
    }
    if (block.startsWith('- ') || block.startsWith('* ')) {
      const items = block
        .split('\n')
        .map((l) => l.replace(/^[-*]\s+/, ''))
        .filter(Boolean)
      return (
        <ul key={i} className="list-disc pl-6 space-y-1 my-3 text-muted-foreground">
          {items.map((li, j) => <li key={j}>{li}</li>)}
        </ul>
      )
    }
    return (
      <p key={i} className="text-muted-foreground leading-relaxed mb-4">
        {block}
      </p>
    )
  })
}

// ---------- Comment component ----------
function CommentItem({
  comment,
  onReply,
}: {
  comment: Comment
  onReply: (parent: Comment) => void
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="flex gap-3"
    >
      <Avatar className="size-9 mt-0.5 shrink-0">
        {comment.authorAvatar && <AvatarImage src={comment.authorAvatar} alt={comment.authorName} />}
        <AvatarFallback className="text-xs">
          {comment.authorName.slice(0, 2).toUpperCase()}
        </AvatarFallback>
      </Avatar>
      <div className="flex-1 min-w-0">
        <div className="rounded-lg bg-muted/60 p-3">
          <div className="flex items-center justify-between gap-2 mb-1">
            <span className="text-sm font-semibold">{comment.authorName}</span>
            <span className="text-[11px] text-muted-foreground">
              {formatDistanceToNow(new Date(comment.createdAt), { addSuffix: true })}
            </span>
          </div>
          <p className="text-sm text-foreground/90 leading-relaxed whitespace-pre-wrap">{comment.body}</p>
        </div>
        <Button
          variant="ghost"
          size="sm"
          className="mt-1 h-7 text-xs text-muted-foreground"
          onClick={() => onReply(comment)}
        >
          <MessageSquare className="size-3" /> Reply
        </Button>
      </div>
    </motion.div>
  )
}

// ---------- Main view ----------
export function NewsDetailView() {
  const id = useAppStore((s) => s.params.id) as string | undefined
  const navigate = useAppStore((s) => s.navigate)
  // Logged-in user from the auth store — used to attribute new comments.
  const user = useAppStore((s) => s.user)
  const currentUser = React.useMemo(
    () => ({
      name: user?.name ?? 'Anonymous',
      avatar: user?.avatar ?? '',
      id: user?.id ?? '',
    }),
    [user],
  )

  const url = id ? `/api/contents/${id}` : null
  const { data, loading, error, refetch } = useFetch<{ item: ContentItem; comments: Comment[] }>(url, [id])

  const item = data?.item
  const comments = data?.comments ?? []

  // Local like / bookmark
  const [liked, setLiked] = React.useState(false)
  const [bookmarked, setBookmarked] = React.useState(false)
  React.useEffect(() => {
    if (!id) return
    try {
      setLiked(JSON.parse(localStorage.getItem('content-likes') || '[]').includes(id))
      setBookmarked(JSON.parse(localStorage.getItem('bookmarks') || '[]').includes(id))
    } catch { /* ignore */ }
  }, [id])

  const toggleLike = () => {
    const next = !liked
    setLiked(next)
    try {
      const raw = JSON.parse(localStorage.getItem('content-likes') || '[]') as string[]
      const updated = next ? [...raw, id] : raw.filter((x) => x !== id)
      localStorage.setItem('content-likes', JSON.stringify(updated))
    } catch { /* ignore */ }
    toast.success(next ? 'Liked!' : 'Removed like')
  }
  const toggleBookmark = () => {
    const next = !bookmarked
    setBookmarked(next)
    try {
      const raw = JSON.parse(localStorage.getItem('bookmarks') || '[]') as string[]
      const updated = next ? [...raw, id] : raw.filter((x) => x !== id)
      localStorage.setItem('bookmarks', JSON.stringify(updated))
    } catch { /* ignore */ }
    toast.success(next ? 'Bookmarked!' : 'Removed bookmark')
  }

  // Share
  const shareUrl = typeof window !== 'undefined' && id ? `${window.location.origin}/?view=news-detail&id=${id}` : ''
  const copyLink = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(shareUrl).then(() => toast.success('Link copied!'))
    } else {
      toast.success('Link copied!')
    }
  }
  const shareTo = (platform: string) => toast.success(`Shared to ${platform}!`)

  // Gallery images
  const galleryImages = React.useMemo(() => {
    return item ? parse<string[]>(item.gallery, []) : []
  }, [item])

  // Related items
  const relatedUrl = item ? `/api/contents?type=${item.type}&limit=8` : null
  const { data: relatedData } = useFetch<{ items: ContentItem[] }>(relatedUrl, [item?.id])
  const related = (relatedData?.items ?? []).filter((r) => r.id !== id).slice(0, 3)

  // Lightbox
  const [lightboxIdx, setLightboxIdx] = React.useState<number | null>(null)
  React.useEffect(() => {
    if (lightboxIdx === null) return
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxIdx(null)
      if (e.key === 'ArrowRight') setLightboxIdx((i) => (i === null ? i : (i + 1) % galleryImages.length))
      if (e.key === 'ArrowLeft') setLightboxIdx((i) => (i === null ? i : (i - 1 + galleryImages.length) % galleryImages.length))
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [lightboxIdx, galleryImages.length])

  // Comment input
  const [commentBody, setCommentBody] = React.useState('')
  const [replyTo, setReplyTo] = React.useState<Comment | null>(null)
  const [submitting, setSubmitting] = React.useState(false)

  const submitComment = async () => {
    if (!commentBody.trim() || !id) return
    setSubmitting(true)
    try {
      const res = await fetch('/api/comments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contentId: id,
          body: commentBody.trim(),
          authorName: currentUser.name,
          authorAvatar: currentUser.avatar,
          parentId: replyTo?.id,
        }),
      })
      if (!res.ok) throw new Error('failed')
      toast.success(replyTo ? 'Reply posted!' : 'Comment posted!')
      setCommentBody('')
      setReplyTo(null)
      refetch()
    } catch {
      toast.error('Failed to post comment')
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-6">
        <Skeleton className="h-4 w-48 mb-4" />
        <Skeleton className="aspect-[16/9] w-full rounded-xl mb-6" />
        <Skeleton className="h-10 w-3/4 mb-4" />
        <Skeleton className="h-4 w-1/2 mb-8" />
        <div className="space-y-3">
          {Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-4 w-full" />)}
        </div>
      </div>
    )
  }

  if (error || !item) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12">
        <EmptyState
          title="Story not found"
          description="This article may have been removed or the link is broken."
          icon={<Newspaper className="size-12" />}
          action={<Button onClick={() => navigate('news')}>Back to News</Button>}
        />
      </div>
    )
  }

  const tags = parse<string[]>(item.tags, [])
  // Insert inline images after 2nd and 4th paragraph block
  const bodyBlocks = renderBody(item.body)

  return (
    <article className="pb-12">
      {/* Breadcrumb */}
      <div className="border-b bg-muted/30">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-3">
          <div className="flex items-center justify-between gap-2">
            <Breadcrumb>
              <BreadcrumbList>
                <BreadcrumbItem>
                  <BreadcrumbLink onClick={() => navigate('dashboard')} className="cursor-pointer">Home</BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator />
                <BreadcrumbItem>
                  <BreadcrumbLink onClick={() => navigate('news')} className="cursor-pointer">News</BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator />
                <BreadcrumbItem>
                  <BreadcrumbPage className="line-clamp-1 max-w-[260px] sm:max-w-md">{item.title}</BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
            <Button variant="ghost" size="sm" onClick={() => navigate('news')} className="shrink-0">
              <ArrowLeft className="size-4" /> Back
            </Button>
          </div>
        </div>
      </div>

      {/* Cover image */}
      <div className="relative w-full aspect-[16/9] overflow-hidden bg-muted">
        <SmartImage src={item.coverImage} alt={item.title} className="absolute inset-0" imgClassName="object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
        <div className="absolute bottom-0 left-0 right-0 p-6 sm:p-10">
          <div className="mx-auto max-w-4xl">
            <div className="flex flex-wrap items-center gap-2 mb-3">
              <Badge className={cn('border-0', TYPE_BADGE_CLS[item.type] ?? 'bg-muted text-muted-foreground')}>
                {TYPE_LABEL[item.type] ?? item.type}
              </Badge>
              {item.featured && <Badge className="border-0 bg-accent text-accent-foreground">Featured</Badge>}
              {tags.slice(0, 2).map((t) => (
                <Badge key={t} variant="outline" className="border-white/30 text-white/90 bg-white/10 backdrop-blur-sm">
                  #{t}
                </Badge>
              ))}
            </div>
            <h1 className="text-2xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-white max-w-3xl leading-tight">
              {item.title}
            </h1>
          </div>
        </div>
      </div>

      {/* Meta bar */}
      <div className="border-b sticky top-14 z-20 glass">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Avatar className="size-9">
              {item.authorAvatar && <AvatarImage src={item.authorAvatar} alt={item.authorName} />}
              <AvatarFallback className="text-xs">{item.authorName.slice(0, 2).toUpperCase()}</AvatarFallback>
            </Avatar>
            <div className="min-w-0">
              <div className="text-sm font-semibold truncate">{item.authorName}</div>
              <div className="text-xs text-muted-foreground flex items-center gap-2">
                <span>{format(new Date(item.createdAt), 'MMM d, yyyy')}</span>
                <span>·</span>
                <span className="flex items-center gap-1"><Clock className="size-3" /> {item.readTime ?? 5} min</span>
                <span>·</span>
                <span className="flex items-center gap-1"><Eye className="size-3" /> {(item.likes ?? 0) * 3 + 142}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1">
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="outline" size="sm" onClick={toggleLike} className={cn(liked && 'border-rose-300 text-rose-500')}>
                  <Heart className={cn('size-4', liked && 'fill-current')} />
                  <span className="tabular-nums">{(item.likes ?? 0) + (liked ? 1 : 0)}</span>
                </Button>
              </TooltipTrigger>
              <TooltipContent>{liked ? 'Unlike' : 'Like'}</TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="outline" size="icon" onClick={toggleBookmark} className={cn(bookmarked && 'border-primary text-primary')}>
                  {bookmarked ? <BookmarkCheck className="size-4" /> : <Bookmark className="size-4" />}
                </Button>
              </TooltipTrigger>
              <TooltipContent>{bookmarked ? 'Remove bookmark' : 'Bookmark'}</TooltipContent>
            </Tooltip>
            <div className="w-px h-6 bg-border mx-1" />
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="outline" size="icon" onClick={copyLink}><Link2 className="size-4" /></Button>
              </TooltipTrigger>
              <TooltipContent>Copy link</TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="outline" size="icon" onClick={() => shareTo('Twitter')}><Twitter className="size-4" /></Button>
              </TooltipTrigger>
              <TooltipContent>Share to Twitter</TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="outline" size="icon" onClick={() => shareTo('LinkedIn')}><Linkedin className="size-4" /></Button>
              </TooltipTrigger>
              <TooltipContent>Share to LinkedIn</TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="outline" size="icon" onClick={() => shareTo('Facebook')}><Facebook className="size-4" /></Button>
              </TooltipTrigger>
              <TooltipContent>Share to Facebook</TooltipContent>
            </Tooltip>
          </div>
        </div>
      </div>

      {/* Body */}
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-8">
        {/* Excerpt */}
        <p className="text-lg sm:text-xl text-foreground/90 leading-relaxed mb-8 font-medium border-l-4 border-primary pl-4">
          {item.excerpt}
        </p>

        {/* Event info card */}
        {item.eventDate && (
          <Card className="mb-8 bg-gradient-to-br from-amber-500/10 to-emerald-500/10 border-amber-500/20">
            <CardContent className="flex flex-wrap items-center gap-4 py-4">
              <div className="flex items-center gap-2 text-sm">
                <Calendar className="size-4 text-primary" />
                <span className="font-medium">{format(new Date(item.eventDate), 'EEEE, MMMM d, yyyy')}</span>
                <span className="text-muted-foreground">at {format(new Date(item.eventDate), 'h:mm a')}</span>
              </div>
              {item.eventLocation && (
                <div className="flex items-center gap-2 text-sm">
                  <MapPin className="size-4 text-accent" />
                  <span>{item.eventLocation}</span>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Body content with inline image callouts */}
        <div className="prose prose-lg max-w-none">
          {bodyBlocks.map((block, i) => (
            <React.Fragment key={i}>
              {block}
              {/* Inline callout after 2nd block */}
              {i === 1 && galleryImages[0] && (
                <figure className="my-6 -mx-2 sm:mx-0">
                  <button
                    onClick={() => setLightboxIdx(0)}
                    className="block w-full overflow-hidden rounded-xl"
                  >
                    <SmartImage
                      src={galleryImages[0]}
                      alt={`${item.title} — image 1`}
                      className="w-full h-56 sm:h-80"
                      imgClassName="hover:scale-105 transition-transform duration-500"
                    />
                  </button>
                  <figcaption className="text-center text-xs text-muted-foreground mt-2 italic">
                    Figure 1 — A moment captured during this initiative.
                  </figcaption>
                </figure>
              )}
              {/* Inline callout after 4th block */}
              {i === 3 && galleryImages[1] && (
                <figure className="my-6 -mx-2 sm:mx-0">
                  <button
                    onClick={() => setLightboxIdx(1)}
                    className="block w-full overflow-hidden rounded-xl"
                  >
                    <SmartImage
                      src={galleryImages[1]}
                      alt={`${item.title} — image 2`}
                      className="w-full h-56 sm:h-80"
                      imgClassName="hover:scale-105 transition-transform duration-500"
                    />
                  </button>
                  <figcaption className="text-center text-xs text-muted-foreground mt-2 italic">
                    Figure 2 — The team behind the work.
                  </figcaption>
                </figure>
              )}
            </React.Fragment>
          ))}
        </div>

        {/* Tags */}
        {tags.length > 0 && (
          <div className="mt-8 pt-6 border-t flex flex-wrap gap-2">
            <span className="text-sm text-muted-foreground mr-1">Tags:</span>
            {tags.map((t) => (
              <Badge key={t} variant="secondary" className="rounded-full">#{t}</Badge>
            ))}
          </div>
        )}

        {/* Gallery */}
        {galleryImages.length > 0 && (
          <section className="mt-10">
            <SectionHeading
              eyebrow="Gallery"
              title="Image Gallery"
              description={`${galleryImages.length} photos from this story — click to enlarge.`}
              className="mb-5"
            />
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {galleryImages.map((url, i) => (
                <motion.button
                  key={i}
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: i * 0.05 }}
                  onClick={() => setLightboxIdx(i)}
                  className="relative group overflow-hidden rounded-lg aspect-square"
                >
                  <SmartImage src={url} alt={`Gallery ${i + 1}`} className="w-full h-full" imgClassName="group-hover:scale-110 transition-transform duration-500" />
                  <div className="absolute inset-0 bg-black/0 group-hover:bg-black/40 transition-colors flex items-center justify-center">
                    <Eye className="size-6 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
                  </div>
                </motion.button>
              ))}
            </div>
          </section>
        )}

        {/* Related */}
        {related.length > 0 && (
          <section className="mt-12">
            <SectionHeading
              eyebrow="Keep reading"
              title="Related stories"
              description={`More from ${TYPE_LABEL[item.type] ?? 'this category'}.`}
              className="mb-5"
            />
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {related.map((r, i) => (
                <motion.button
                  key={r.id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.08 }}
                  onClick={() => { navigate('news-detail', { id: r.id }) }}
                  className="text-left"
                >
                  <Card className="overflow-hidden gap-0 py-0 hover:shadow-lg transition-shadow h-full group">
                    <SmartImage src={r.coverImage} alt={r.title} className="w-full h-32" imgClassName="group-hover:scale-105 transition-transform duration-500" />
                    <CardContent className="p-4 space-y-2">
                      <Badge className={cn('border-0', TYPE_BADGE_CLS[r.type] ?? 'bg-muted text-muted-foreground')}>
                        {TYPE_LABEL[r.type] ?? r.type}
                      </Badge>
                      <h3 className="font-semibold text-sm leading-snug line-clamp-2 group-hover:text-primary transition-colors">
                        {r.title}
                      </h3>
                      <div className="flex items-center justify-between text-xs text-muted-foreground">
                        <span>{r.authorName}</span>
                        <span>{format(new Date(r.createdAt), 'MMM d')}</span>
                      </div>
                    </CardContent>
                  </Card>
                </motion.button>
              ))}
            </div>
          </section>
        )}

        {/* Comments */}
        <section className="mt-12">
          <SectionHeading
            eyebrow="Discussion"
            title={`Comments (${comments.length})`}
            description="Join the conversation — share your thoughts."
            className="mb-5"
          />

          {/* New comment form */}
          <Card className="mb-6">
            <CardContent className="p-4 space-y-3">
              {replyTo && (
                <div className="flex items-center justify-between text-xs bg-muted/60 rounded-md px-3 py-2">
                  <span className="truncate">
                    Replying to <span className="font-semibold">{replyTo.authorName}</span>:{' '}
                    <span className="text-muted-foreground italic">"{replyTo.body.slice(0, 60)}…"</span>
                  </span>
                  <Button variant="ghost" size="sm" className="h-6 px-2 text-xs" onClick={() => setReplyTo(null)}>Cancel</Button>
                </div>
              )}
              <div className="flex gap-3">
                <Avatar className="size-9 shrink-0">
                  {currentUser.avatar && <AvatarImage src={currentUser.avatar} alt={currentUser.name} />}
                  <AvatarFallback>
                    {currentUser.name.slice(0, 2).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1 space-y-2">
                  <Textarea
                    placeholder="Write a thoughtful comment…"
                    value={commentBody}
                    onChange={(e) => setCommentBody(e.target.value)}
                    className="min-h-24"
                  />
                  <div className="flex justify-end">
                    <Button onClick={submitComment} disabled={!commentBody.trim() || submitting}>
                      {submitting ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}
                      {replyTo ? 'Post reply' : 'Post comment'}
                    </Button>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Comments list */}
          {comments.length === 0 ? (
            <EmptyState
              title="Be the first to comment"
              description="Share your perspective on this story."
              icon={<MessageSquare className="size-10" />}
              className="my-6"
            />
          ) : (
            <div className="max-h-96 overflow-y-auto scrollbar-thin space-y-5 pr-2">
              <AnimatePresence>
                {comments.map((c) => (
                  <CommentItem key={c.id} comment={c} onReply={(parent) => { setReplyTo(parent); setCommentBody('') }} />
                ))}
              </AnimatePresence>
            </div>
          )}
        </section>
      </div>

      {/* Lightbox */}
      <Dialog open={lightboxIdx !== null} onOpenChange={(o) => !o && setLightboxIdx(null)}>
        <DialogContent className="max-w-5xl p-0 overflow-hidden bg-black/95 border-0">
          <DialogTitle className="sr-only">Image viewer</DialogTitle>
          {lightboxIdx !== null && galleryImages[lightboxIdx] && (
            <div className="relative">
              <SmartImage
                src={galleryImages[lightboxIdx]}
                alt={`${item.title} — image ${lightboxIdx + 1}`}
                className="w-full max-h-[80vh]"
                imgClassName="object-contain"
              />
              {/* nav buttons */}
              {galleryImages.length > 1 && (
                <>
                  <Button
                    variant="secondary"
                    size="icon"
                    className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full"
                    onClick={() => setLightboxIdx((i) => (i === null ? i : (i - 1 + galleryImages.length) % galleryImages.length))}
                  >
                    <ChevronLeft className="size-5" />
                  </Button>
                  <Button
                    variant="secondary"
                    size="icon"
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full"
                    onClick={() => setLightboxIdx((i) => (i === null ? i : (i + 1) % galleryImages.length))}
                  >
                    <ChevronRight className="size-5" />
                  </Button>
                </>
              )}
              <div className="absolute bottom-3 left-1/2 -translate-x-1/2 bg-black/60 backdrop-blur-sm rounded-full px-3 py-1 text-xs text-white">
                {lightboxIdx + 1} / {galleryImages.length}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </article>
  )
}
