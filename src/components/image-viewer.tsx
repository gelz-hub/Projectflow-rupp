'use client'

import * as React from 'react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'

export interface Picture { src: string; title: string; detail?: string }

/** One picture at a time, with the arrow keys or the buttons. `index` null = closed. */
export function ImageViewer({
  pictures,
  index,
  onChange,
  actions,
}: {
  pictures: Picture[]
  index: number | null
  onChange: (index: number | null) => void
  actions?: React.ReactNode
}) {
  const picture = index === null ? undefined : pictures[index]
  const step = (by: number) => index !== null && onChange((index + by + pictures.length) % pictures.length)

  return (
    <Dialog open={!!picture} onOpenChange={(open) => !open && onChange(null)}>
      <DialogContent
        className="sm:max-w-4xl"
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight') step(1)
          if (e.key === 'ArrowLeft') step(-1)
        }}
      >
        {picture && index !== null && (
          <>
            <DialogTitle className="pr-12">{picture.title}</DialogTitle>
            <DialogDescription className={picture.detail ? 'text-[17px]' : 'sr-only'}>{picture.detail || `Picture ${index + 1} of ${pictures.length}`}</DialogDescription>
            <img src={picture.src} alt={picture.title} className="max-h-[60vh] w-full border-3 border-foreground object-contain" />
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                {pictures.length > 1 && (
                  <>
                    <Button variant="outline" onClick={() => step(-1)}>Back</Button>
                    <Button variant="outline" onClick={() => step(1)}>Next</Button>
                    <span className="text-[17px]">{index + 1} of {pictures.length}</span>
                  </>
                )}
              </div>
              {actions}
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}
