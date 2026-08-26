'use client'

import * as React from 'react'
import { cn } from '@/lib/utils'

/**
 * Shared brand-mark button used at the top of both portal sidebars.
 * `title`/`subtitle` differentiate the two portals ("RUPP ProjectFlow" vs.
 * "ProjectFlow Admin") while reusing the same layout/behavior.
 */
export function PortalLogo({
  title,
  subtitle,
  icon,
  onClick,
  collapsed = false,
  iconClassName,
}: {
  title: string
  subtitle: string
  icon: React.ReactNode
  onClick: () => void
  collapsed?: boolean
  iconClassName?: string
}) {
  return (
    <button onClick={onClick} className="flex items-center gap-2 min-w-0 flex-1">
      <div className={cn('grid h-8 w-8 place-items-center rounded-lg text-primary-foreground shadow-sm shrink-0', iconClassName)}>
        {icon}
      </div>
      {!collapsed && (
        <div className="leading-tight min-w-0">
          <div className="font-bold text-sm tracking-tight truncate">{title}</div>
          <div className="text-[10px] text-muted-foreground uppercase tracking-wider truncate">{subtitle}</div>
        </div>
      )}
    </button>
  )
}
