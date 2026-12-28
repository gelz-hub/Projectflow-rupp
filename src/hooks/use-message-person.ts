'use client'

import * as React from 'react'
import { toast } from 'sonner'
import { useAppStore } from '@/lib/store'

/** Opens the conversation with one person, starting it if there is none yet. */
export function useMessagePerson() {
  const { user, openConversation } = useAppStore()
  const [opening, setOpening] = React.useState(false)

  const messagePerson = React.useCallback(
    async (person: { id: string; name: string; avatar?: string | null; role: string }) => {
      if (!user) return
      setOpening(true)
      try {
        const res = await fetch('/api/conversations', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            type: 'DIRECT',
            participants: [user, person].map((p) => ({ id: p.id, name: p.name, avatar: p.avatar ?? '', role: p.role })),
          }),
        })
        if (!res.ok) throw new Error()
        const { item } = (await res.json()) as { item: { id: string } }
        openConversation(item.id)
      } catch {
        toast.error('Could not open the conversation. Please try again.')
      } finally {
        setOpening(false)
      }
    },
    [user, openConversation]
  )

  return { messagePerson, opening }
}
