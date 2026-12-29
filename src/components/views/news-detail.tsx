'use client'

import * as React from 'react'
import { toast } from 'sonner'
import { useAppStore } from '@/lib/store'
import { useFetch } from '@/hooks/use-fetch'
import { useSavedNews } from '@/hooks/use-saved-news'
import { SharedScreen } from '@/components/app/marketing-shell'
import { Empty, Loading, Panel, Person, dateParts } from '@/components/blocks'
import { SmartImage } from '@/components/ui-shared'
import { ImageViewer } from '@/components/image-viewer'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { longDate } from '@/components/views/news'
import { shortWhen } from '@/lib/dates'
import { parseJson } from '@/lib/utils'

interface Story {
  id: string; type: string; title: string; excerpt: string; body: string; coverImage: string
  gallery: string | null; authorName: string; eventDate: string | null; eventLocation: string | null; createdAt: string
}
interface Comment { id: string; authorName: string; authorAvatar: string | null; body: string; createdAt: string }

/** The small part of Markdown that stories use: headings, quotes, lists and paragraphs. */
function StoryBody({ text }: { text: string }) {
  return text.split(/\n\n+/).map((b) => b.trim()).filter(Boolean).map((block, i) => {
    if (/^#{2,3} /.test(block)) return <h2 key={i} className="display-s mt-4">{block.replace(/^#+ /, '')}</h2>
    if (block.startsWith('> ')) return <blockquote key={i} className="body-l border-l-6 border-accent pl-5">{block.replace(/^>\s?/gm, '')}</blockquote>
    if (/^[-*] /.test(block)) {
      return (
        <ul key={i} className="flex list-[square] flex-col gap-1 pl-6 text-[17px]">
          {block.split('\n').map((line, j) => <li key={j}>{line.replace(/^[-*]\s+/, '')}</li>)}
        </ul>
      )
    }
    return <p key={i} className="text-[17px]">{block}</p>
  })
}

function Comments({ storyId, comments, onPosted }: { storyId: string; comments: Comment[]; onPosted: () => void }) {
  const { user, navigate } = useAppStore()
  const [text, setText] = React.useState('')
  const [sending, setSending] = React.useState(false)

  async function post() {
    if (!user || !text.trim()) return
    setSending(true)
    try {
      const res = await fetch('/api/comments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contentId: storyId, body: text.trim(), authorName: user.name, authorAvatar: user.avatar }),
      })
      if (!res.ok) throw new Error()
      setText('')
      onPosted()
    } catch {
      toast.error('Could not post your comment. Please try again.')
    } finally {
      setSending(false)
    }
  }

  return (
    <Panel title="Comments">
      {comments.length === 0 && <p className="text-[17px]">Nobody has written a comment yet.</p>}
      {comments.length > 0 && (
        <ul className="divide-y-3 divide-foreground border-y-3 border-foreground">
          {comments.map((c) => (
            <li key={c.id} className="flex flex-col gap-2 py-4">
              <Person name={c.authorName} avatar={c.authorAvatar} detail={shortWhen(c.createdAt)} />
              <p className="text-[17px] whitespace-pre-wrap">{c.body}</p>
            </li>
          ))}
        </ul>
      )}
      {user ? (
        <>
          <Label htmlFor="story-comment">Your comment</Label>
          <Textarea id="story-comment" rows={3} value={text} onChange={(e) => setText(e.target.value)} />
          <Button className="w-fit" onClick={post} disabled={sending || !text.trim()}>{sending ? 'Posting…' : 'Post comment'}</Button>
        </>
      ) : (
        <Button variant="outline" className="w-fit" onClick={() => navigate('login')}>Sign in to comment</Button>
      )}
    </Panel>
  )
}

export function NewsDetailView() {
  const { params, navigate } = useAppStore()
  const id = params.id
  const url = id ? `/api/contents/${id}` : null
  const { data, loading, error, refetch } = useFetch<{ item: Story; comments: Comment[] }>(url, [url])
  const more = useFetch<{ items: Story[] }>('/api/contents?limit=8')
  const { saved, toggle } = useSavedNews()
  const [picture, setPicture] = React.useState<number | null>(null)

  const item = data?.item
  if (!item || item.id !== id) {
    return (
      <SharedScreen title="News">
        {loading && !error ? <Loading rows={5} /> : <Empty title="We could not find this story" action={<Button onClick={() => navigate('news')}>See all news</Button>} />}
      </SharedScreen>
    )
  }

  const pictures = parseJson<string[]>(item.gallery, []).map((src, i) => ({ src, title: `${item.title}, picture ${i + 1}` }))
  const event = item.eventDate ? dateParts(item.eventDate) : null
  const others = (more.data?.items ?? []).filter((n) => n.id !== item.id).slice(0, 5)

  const copyLink = () =>
    navigator.clipboard.writeText(`${window.location.origin}/?view=news-detail&id=${item.id}`)
      .then(() => toast.success('Link copied'))
      .catch(() => toast.error('Could not copy the link'))

  return (
    <SharedScreen title={item.title} eyebrow={longDate(item.createdAt)} actions={<Button variant="outline" onClick={() => navigate('news')}>All news</Button>}>
      <div className="grid items-start gap-10 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <article className="flex min-w-0 flex-col gap-5">
          <SmartImage src={item.coverImage} alt="" className="h-[220px] w-full border-6 border-foreground md:h-[380px]" />
          {event && (
            <p className="flex flex-wrap items-stretch border-3 border-foreground text-[17px] font-bold">
              <span className="grow bg-accent px-5 py-3 text-accent-foreground sm:grow-0">{event.weekday} {event.day} {event.monthLong} {event.year}, {event.time}</span>
              {item.eventLocation && <span className="grow px-5 py-3">{item.eventLocation}</span>}
            </p>
          )}
          <p className="body-l font-semibold">{item.excerpt}</p>
          <StoryBody text={item.body} />
          {pictures.length > 0 && (
            <div className="mt-2 grid grid-cols-2 gap-4 md:grid-cols-4">
              {pictures.map((p, i) => (
                <button key={p.src + i} onClick={() => setPicture(i)} aria-label={`Open picture ${i + 1}`} className="border-3 border-foreground">
                  <SmartImage src={p.src} alt="" className="aspect-square w-full" />
                </button>
              ))}
            </div>
          )}
          <p className="text-[15px]">Written by {item.authorName}</p>
          <div className="flex flex-wrap items-center gap-5">
            <button className="link min-h-11" onClick={() => navigate('news')}>Back to all news</button>
            <button className="link min-h-11" aria-pressed={saved.includes(item.id)} onClick={() => toggle(item.id)}>{saved.includes(item.id) ? 'Remove from saved' : 'Save for later'}</button>
            <button className="link min-h-11" onClick={copyLink}>Copy link</button>
          </div>
          <Comments storyId={item.id} comments={data.comments} onPosted={refetch} />
        </article>
        {others.length > 0 && (
          <aside className="flex flex-col gap-4">
            <h2 className="display-s">More news</h2>
            <ul className="divide-y-3 divide-foreground border-t-3 border-foreground">
              {others.map((n) => (
                <li key={n.id} className="py-4">
                  <button className="group text-left" onClick={() => navigate('news-detail', { id: n.id })}>
                    <span className="block text-[17px] leading-[1.3] font-bold group-hover:underline">{n.title}</span>
                    <span className="text-[15px]">{longDate(n.createdAt)}</span>
                  </button>
                </li>
              ))}
            </ul>
          </aside>
        )}
      </div>
      <ImageViewer pictures={pictures} index={picture} onChange={setPicture} />
    </SharedScreen>
  )
}
