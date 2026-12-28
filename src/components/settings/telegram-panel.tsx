'use client'

import * as React from 'react'
import { toast } from 'sonner'
import { useFetch } from '@/hooks/use-fetch'
import { Loading, Panel, Status } from '@/components/blocks'
import { Button } from '@/components/ui/button'

const CHECK_MS = 3000

/** Connect or disconnect the signed-in person's own Telegram. */
export function TelegramPanel() {
  const { data, error, refetch } = useFetch<{ ready: boolean; connected: boolean }>('/api/telegram')
  const [link, setLink] = React.useState<string | null>(null)
  const [busy, setBusy] = React.useState(false)
  const connected = !!data?.connected
  const waiting = !!link && !connected

  // They press Start in Telegram, so this screen has to ask whether it worked.
  React.useEffect(() => {
    if (!waiting) return
    const timer = setInterval(refetch, CHECK_MS)
    // The link stops working after ten minutes.
    const end = setTimeout(() => setLink(null), 10 * 60_000)
    return () => {
      clearInterval(timer)
      clearTimeout(end)
    }
  }, [waiting, refetch])

  async function change(method: 'POST' | 'DELETE') {
    setBusy(true)
    try {
      const res = await fetch('/api/telegram', { method })
      const json = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(json?.error)
      setLink(json.url ?? null)
      if (method === 'DELETE') {
        toast.success('Telegram disconnected')
        refetch()
      }
    } catch (err) {
      toast.error('That did not work', { description: err instanceof Error ? err.message : undefined })
    } finally {
      setBusy(false)
    }
  }

  return (
    <Panel title="Telegram" action={connected && <Status tone="good">Connected</Status>}>
      {!data ? (error ? <p className="text-[17px]">We could not check your Telegram. Reload the page.</p> : <Loading rows={1} />) : connected ? (
        <>
          <p className="text-[17px]">Your ProjectFlow notifications also arrive in Telegram.</p>
          <Button variant="outline" className="w-fit" disabled={busy} onClick={() => change('DELETE')}>Disconnect</Button>
        </>
      ) : !data.ready ? (
        <p className="text-[17px]">Telegram is not set up yet.</p>
      ) : waiting ? (
        <>
          <p className="text-[17px]">Open the bot and press <strong>Start</strong>. This page changes when it is done.</p>
          <Button asChild className="w-fit"><a href={link} target="_blank" rel="noreferrer">Open Telegram</a></Button>
          <p className="text-[15px]">The link is only for you and works for 10 minutes. Do not share it.</p>
        </>
      ) : (
        <>
          <p className="text-[17px]">Get deadlines, decisions and invitations on your phone, also when ProjectFlow is closed.</p>
          <Button className="w-fit" disabled={busy} onClick={() => change('POST')}>{busy ? 'One moment…' : 'Connect Telegram'}</Button>
        </>
      )}
    </Panel>
  )
}
