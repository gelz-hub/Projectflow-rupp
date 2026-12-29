'use client'

import * as React from 'react'
import { toast } from 'sonner'
import { useFetch } from '@/hooks/use-fetch'
import { Loading, Panel, Status } from '@/components/blocks'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

const CHECK_MS = 3000

/** Connect or disconnect the signed-in person's own Telegram. */
export function TelegramPanel() {
  const { data, error, refetch } = useFetch<{ ready: boolean; connected: boolean }>('/api/telegram')
  const [link, setLink] = React.useState<string | null>(null)
  const [busy, setBusy] = React.useState(false)
  const [password, setPassword] = React.useState('')
  const [wrong, setWrong] = React.useState<string | null>(null)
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
    setWrong(null)
    try {
      const res = await fetch('/api/telegram', {
        method,
        ...(method === 'POST' && { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password }) }),
      })
      const json = await res.json().catch(() => ({}))
      if (json?.field === 'password') return setWrong(json.error)
      if (!res.ok) throw new Error(json?.error)
      setPassword('')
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
        <form className="flex flex-col gap-4" onSubmit={(e) => { e.preventDefault(); void change('POST') }}>
          <p className="text-[17px]">Get deadlines, decisions and invitations on your phone, also when ProjectFlow is closed. If you forget your password, the code for a new one goes there too.</p>
          <div className="flex flex-col gap-2">
            <Label htmlFor="tg-password">Your password</Label>
            <Input
              id="tg-password" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)}
              aria-invalid={!!wrong} aria-describedby={wrong ? 'tg-password-error' : 'tg-password-hint'}
            />
            {wrong
              ? <p id="tg-password-error" role="alert" className="text-[15px] font-bold">{wrong}</p>
              : <p id="tg-password-hint" className="text-[15px]">So nobody else can connect their Telegram to your account.</p>}
          </div>
          <Button type="submit" className="w-fit" disabled={busy}>{busy ? 'One moment…' : 'Connect Telegram'}</Button>
        </form>
      )}
    </Panel>
  )
}
