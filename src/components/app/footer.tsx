'use client'

import * as React from 'react'
import Link from 'next/link'
import { Sparkles, Github, Twitter, Linkedin, Youtube } from 'lucide-react'
import { useAppStore, type ViewId } from '@/lib/store'

const cols: { title: string; links: { label: string; view?: ViewId; href?: string }[] }[] = [
  {
    title: 'Product',
    links: [
      { label: 'Dashboard', view: 'dashboard' },
      { label: 'Projects', view: 'projects' },
      { label: 'Analytics', view: 'analytics' },
      { label: 'Calendar', view: 'calendar' },
    ],
  },
  {
    title: 'Content',
    links: [
      { label: 'News & Updates', view: 'news' },
      { label: 'Gallery', view: 'gallery' },
      { label: 'Departments', view: 'departments' },
      { label: 'Students', view: 'students' },
    ],
  },
  {
    title: 'Resources',
    links: [
      { label: 'Documentation', href: '#' },
      { label: 'API Reference', href: '#' },
      { label: 'Community', href: '#' },
      { label: 'Status', href: '#' },
    ],
  },
  {
    title: 'Company',
    links: [
      { label: 'About', href: '#' },
      { label: 'Careers', href: '#' },
      { label: 'Privacy', href: '#' },
      { label: 'Terms', href: '#' },
    ],
  },
]

export function Footer() {
  const { navigate } = useAppStore()
  return (
    <footer className="mt-auto border-t border-border bg-muted/30">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
        <div className="grid gap-10 lg:grid-cols-6">
          <div className="lg:col-span-2">
            <button onClick={() => navigate('landing')} className="flex items-center gap-2 mb-4">
              <div className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-primary to-accent text-primary-foreground">
                <Sparkles className="h-5 w-5" />
              </div>
              <span className="font-bold text-lg">RUPP ProjectFlow</span>
            </button>
            <p className="text-sm text-muted-foreground max-w-xs">
              The collaboration platform built exclusively for the Royal University of Phnom Penh — connecting all 8 faculties, institutes, students, and researchers.
            </p>
            <div className="flex gap-2 mt-4">
              {[Github, Twitter, Linkedin, Youtube].map((Icon, i) => (
                <a key={i} href="#" className="h-9 w-9 grid place-items-center rounded-lg border border-border hover:bg-background hover:border-primary/30 transition-colors">
                  <Icon className="h-4 w-4" />
                </a>
              ))}
            </div>
          </div>

          {cols.map((col) => (
            <div key={col.title}>
              <h4 className="text-sm font-semibold mb-3">{col.title}</h4>
              <ul className="space-y-2">
                {col.links.map((l) => (
                  <li key={l.label}>
                    {l.view ? (
                      <button onClick={() => navigate(l.view!)} className="text-sm text-muted-foreground hover:text-foreground transition-colors">
                        {l.label}
                      </button>
                    ) : (
                      <Link href={l.href || '#'} className="text-sm text-muted-foreground hover:text-foreground transition-colors">
                        {l.label}
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-10 pt-6 border-t border-border flex flex-col sm:flex-row items-center justify-between gap-3">
          <p className="text-xs text-muted-foreground">© {new Date().getFullYear()} Royal University of Phnom Penh · RUPP ProjectFlow. Built for the RUPP community.</p>
          <div className="flex items-center gap-4 text-xs text-muted-foreground">
            <span>All systems operational</span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-success animate-pulse" />
              v2.4.0
            </span>
          </div>
        </div>
      </div>
    </footer>
  )
}
