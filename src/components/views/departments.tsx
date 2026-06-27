'use client'

import * as React from 'react'
import { motion } from 'framer-motion'
import { Building2, Users, FolderKanban, FileText, ArrowRight, Search, Mail, MapPin } from 'lucide-react'
import { useAppStore } from '@/lib/store'
import { useFetch } from '@/hooks/use-fetch'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { AnimatedCounter, SmartImage, SectionHeading } from '@/components/ui-shared'

interface Dept {
  id: string; name: string; slug: string; coverImage: string
  description: string; mission: string; studentCount: number
  projectCount: number; publicationCount: number
}

export function DepartmentsView() {
  const { navigate } = useAppStore()
  const { data, loading } = useFetch<{ items: Dept[] }>('/api/departments')
  const [q, setQ] = React.useState('')
  const items = (data?.items ?? []).filter((d) => d.name.toLowerCase().includes(q.toLowerCase()))

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 lg:py-12">
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
        <div className="flex items-center gap-2 text-xs text-muted-foreground mb-3">
          <span>Home</span><span>/</span><span className="text-foreground">Faculties</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">Faculties & Institutes</h1>
        <p className="mt-2 text-muted-foreground max-w-2xl">
          Explore the 8 faculties and institutes of the Royal University of Phnom Penh — driving research, teaching, and innovation across Cambodia.
        </p>
        <div className="mt-6 relative max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search faculties…"
            className="pl-9"
          />
        </div>
      </motion.div>

      <div className="mt-8 grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {loading && Array.from({ length: 6 }).map((_, i) => (
          <Card key={i} className="overflow-hidden">
            <div className="aspect-[16/9] animate-shimmer" />
            <CardContent className="p-5">
              <div className="h-5 w-2/3 bg-muted rounded animate-shimmer mb-3" />
              <div className="h-3 w-full bg-muted rounded animate-shimmer" />
            </CardContent>
          </Card>
        ))}
        {items.map((d, i) => (
          <motion.button
            key={d.id}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: i * 0.06 }}
            onClick={() => navigate('department-detail', { id: d.id })}
            className="text-left group"
          >
            <Card className="overflow-hidden h-full hover:shadow-lg hover:-translate-y-1 transition-all duration-300 border-border/60">
              <div className="relative">
                <SmartImage src={d.coverImage} alt={d.name} className="aspect-[16/9]" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/0 to-black/0" />
                <div className="absolute bottom-3 left-4 right-4">
                  <h3 className="text-lg font-semibold text-white">{d.name}</h3>
                </div>
              </div>
              <CardContent className="p-5">
                <p className="text-sm text-muted-foreground line-clamp-2 mb-4">{d.description}</p>
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div>
                    <div className="flex items-center justify-center text-primary mb-1"><Users className="h-3.5 w-3.5" /></div>
                    <div className="text-sm font-semibold">{d.studentCount.toLocaleString()}</div>
                    <div className="text-[10px] text-muted-foreground uppercase">Students</div>
                  </div>
                  <div>
                    <div className="flex items-center justify-center text-primary mb-1"><FolderKanban className="h-3.5 w-3.5" /></div>
                    <div className="text-sm font-semibold">{d.projectCount}</div>
                    <div className="text-[10px] text-muted-foreground uppercase">Projects</div>
                  </div>
                  <div>
                    <div className="flex items-center justify-center text-primary mb-1"><FileText className="h-3.5 w-3.5" /></div>
                    <div className="text-sm font-semibold">{d.publicationCount}</div>
                    <div className="text-[10px] text-muted-foreground uppercase">Papers</div>
                  </div>
                </div>
                <div className="mt-4 flex items-center gap-1 text-sm text-primary font-medium opacity-0 group-hover:opacity-100 transition-opacity">
                  View faculty <ArrowRight className="h-3.5 w-3.5" />
                </div>
              </CardContent>
            </Card>
          </motion.button>
        ))}
      </div>
    </div>
  )
}
