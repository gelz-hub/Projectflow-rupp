'use client'

import * as React from 'react'
import { ChevronsUpDown, KeyRound, LayoutDashboard, LogOut, Settings, User as UserIcon } from 'lucide-react'
import { toast } from 'sonner'
import { useAppStore, ROLE_LABELS, type ViewId } from '@/lib/store'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu'
import { initials } from '@/components/blocks'
import { cn } from '@/lib/utils'

/** The signed-in person at the bottom of a portal menu, with their account actions. */
export function SidebarUserFooter({
  collapsed,
  homeView,
  onNavigate,
}: {
  collapsed: boolean
  /** Where "Dashboard" goes. It differs per portal. */
  homeView: ViewId
  onNavigate?: () => void
}) {
  const { navigate, user, logout } = useAppStore()

  const go = (id: ViewId) => {
    onNavigate?.()
    navigate(id, id === 'student-profile' && user ? { id: user.id } : undefined)
  }

  const signOut = () => {
    onNavigate?.()
    fetch('/api/auth/logout', { method: 'POST' }).catch(() => {})
    logout()
    toast.success('Signed out')
    navigate('landing')
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          aria-label={`Account menu for ${user?.name ?? 'guest'}`}
          className={cn('flex w-full items-center gap-3 px-4 py-4 text-left hover:bg-accent', collapsed && 'justify-center px-0')}
        >
          <Avatar>
            <AvatarImage src={user?.avatar || undefined} alt="" />
            <AvatarFallback>{initials(user?.name)}</AvatarFallback>
          </Avatar>
          {!collapsed && (
            <>
              <span className="min-w-0 flex-1">
                <span className="line-clamp-2 text-[17px] leading-[1.3] font-bold break-words">{user?.name ?? 'Guest'}</span>
                <span className="block truncate text-[15px]">{user ? ROLE_LABELS[user.role] : 'Not signed in'}</span>
              </span>
              <ChevronsUpDown className="size-5 shrink-0" />
            </>
          )}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" side="top" className="w-60">
        <DropdownMenuItem onClick={() => go('student-profile')}><UserIcon /> My profile</DropdownMenuItem>
        <DropdownMenuItem onClick={() => go(homeView)}><LayoutDashboard /> Dashboard</DropdownMenuItem>
        <DropdownMenuItem onClick={() => go('settings')}><Settings /> Settings</DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => go('login')}><KeyRound /> Switch account</DropdownMenuItem>
        <DropdownMenuItem onClick={signOut}><LogOut /> Sign out</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
