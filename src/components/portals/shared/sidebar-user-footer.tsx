'use client'

import * as React from 'react'
import {
  ChevronLeft, ChevronRight, LogOut, User as UserIcon, KeyRound, Settings,
} from 'lucide-react'
import { toast } from 'sonner'
import { useAppStore, ROLE_LABELS, type ViewId } from '@/lib/store'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuLabel, DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu'

/**
 * The account/profile block pinned to the bottom of a portal sidebar —
 * identical behavior in both portals (view profile, settings, switch
 * account, sign out, collapse toggle), only the surrounding sidebar chrome
 * differs. Shared here so neither portal duplicates this logic.
 */
export function SidebarUserFooter({
  collapsed,
  onToggleCollapsed,
  homeView,
}: {
  collapsed: boolean
  onToggleCollapsed: () => void
  /** View to jump to from the "Dashboard" quick action — differs per portal. */
  homeView: ViewId
}) {
  const { navigate, user, logout } = useAppStore()

  const go = (id: ViewId) => user && navigate(id, id === 'student-profile' ? { id: user.id } : undefined)

  const handleLogout = () => {
    fetch('/api/auth/logout', { method: 'POST' }).catch(() => {})
    logout()
    toast.success('Signed out successfully')
    navigate('landing')
  }

  if (collapsed) {
    return (
      <div className="p-2 flex flex-col items-center gap-1">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="p-1">
              <Avatar className="h-7 w-7"><AvatarImage src={user?.avatar} /><AvatarFallback>{user?.name?.[0] ?? '?'}</AvatarFallback></Avatar>
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" side="top" className="w-48">
            <DropdownMenuItem onClick={() => go('student-profile')}>
              <UserIcon className="h-4 w-4 mr-2" /> My profile
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => go('settings')}>
              <Settings className="h-4 w-4 mr-2" /> Settings
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => navigate('login')}>
              <KeyRound className="h-4 w-4 mr-2" /> Switch account
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={handleLogout} className="text-destructive">
              <LogOut className="h-4 w-4 mr-2" /> Sign out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8 shrink-0 text-destructive hover:bg-destructive/10 hover:text-destructive"
          onClick={handleLogout}
          title="Sign out"
        >
          <LogOut className="h-4 w-4" />
        </Button>
        <Button variant="ghost" size="icon" className="hidden md:flex h-8 w-8 shrink-0" onClick={onToggleCollapsed}>
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>
    )
  }

  return (
    <div className="p-3 space-y-2">
      <button
        onClick={() => go('student-profile')}
        className="flex items-center gap-2 text-xs min-w-0 w-full text-left hover:opacity-80 transition-opacity p-1"
      >
        <Avatar className="h-8 w-8 shrink-0">
          {user?.avatar && <AvatarImage src={user.avatar} />}
          <AvatarFallback>{user?.name?.[0] ?? '?'}</AvatarFallback>
        </Avatar>
        <div className="min-w-0 flex-1">
          <div className="font-medium text-foreground truncate">{user?.name ?? 'Guest'}</div>
          <div className="truncate text-muted-foreground">{user ? `${ROLE_LABELS[user.role]} · ${user.departmentId || ''}` : 'Not signed in'}</div>
        </div>
      </button>
      <div className="flex items-center gap-1">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="sm" className="h-8 flex-1 text-xs justify-start">
              <UserIcon className="h-3.5 w-3.5 mr-1.5" /> Account
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" side="top" className="w-56">
            <DropdownMenuLabel className="flex items-center gap-2">
              <Avatar className="h-8 w-8"><AvatarImage src={user?.avatar} /><AvatarFallback>{user?.name?.[0]}</AvatarFallback></Avatar>
              <div className="min-w-0">
                <div className="text-sm font-medium truncate">{user?.name}</div>
                <div className="text-xs text-muted-foreground truncate">{user?.email}</div>
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => go('student-profile')}>
              <UserIcon className="h-4 w-4 mr-2" /> My profile
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => go(homeView)}>
              <Settings className="h-4 w-4 mr-2" /> Dashboard
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => go('settings')}>
              <Settings className="h-4 w-4 mr-2" /> Settings
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => navigate('login')} className="text-muted-foreground">
              <KeyRound className="h-4 w-4 mr-2" /> Switch account
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8 shrink-0 text-destructive hover:bg-destructive/10 hover:text-destructive"
          onClick={handleLogout}
          title="Sign out"
        >
          <LogOut className="h-4 w-4" />
        </Button>
        <Button variant="ghost" size="icon" className="hidden md:flex h-8 w-8 shrink-0" onClick={onToggleCollapsed}>
          <ChevronLeft className="h-4 w-4" />
        </Button>
      </div>
    </div>
  )
}
