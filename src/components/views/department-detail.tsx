'use client'

import * as React from 'react'
import { motion } from 'framer-motion'
import {
  ArrowLeft, Mail, Users, FolderKanban, FileText, Quote, ChevronRight,
} from 'lucide-react'
import { useAppStore } from '@/lib/store'
import { useFetch } from '@/hooks/use-fetch'
import { FACULTY_ROLE_LABEL } from '@/lib/constants'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { ProgressRing, StatusPill, SmartImage, SectionHeading, AnimatedCounter } from '@/components/ui-shared'

interface DeptDetail {
  item: {
    id: string; name: string; coverImage: string; description: string
    mission: string; studentCount: number; projectCount: number; publicationCount: number
  }
  faculty: any[]
  students: any[]
  projects: any[]
  news: any[]
}

export function DepartmentDetailView() {
  const { params, navigate } = useAppStore()
  const id = (params.id as string) || 'computer-science'
  const { data, loading } = useFetch<DeptDetail>(`/api/departments/${id}`)
  const d = data?.item

  if (loading || !d) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
        <div className="aspect-[16/9] animate-shimmer rounded-2xl" />
      </div>
    )
  }

  return (
    <div>
      {/* Cover */}
      <div className="relative h-[340px] sm:h-[400px] overflow-hidden">
        <SmartImage src={d.coverImage} alt={d.name} className="absolute inset-0 h-full w-full" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-black/30" />
        <div className="absolute inset-0 flex flex-col justify-end">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 pb-8 w-full">
            <Button variant="ghost" size="sm" onClick={() => navigate('departments')} className="text-white/80 hover:text-white hover:bg-white/10 mb-3">
              <ArrowLeft className="h-4 w-4 mr-1" /> All faculties
            </Button>
            <h1 className="text-3xl sm:text-5xl font-bold text-white tracking-tight">{d.name}</h1>
            <p className="mt-2 text-white/80 max-w-2xl">{d.description}</p>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-12">
        {/* Stats */}
        <div className="grid grid-cols-3 gap-4">
          {[
            { label: 'Students', value: d.studentCount, icon: Users },
            { label: 'Projects', value: d.projectCount, icon: FolderKanban },
            { label: 'Publications', value: d.publicationCount, icon: FileText },
          ].map((s, i) => (
            <motion.div
              key={s.label}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: i * 0.08 }}
            >
              <Card>
                <CardContent className="p-5 flex items-center gap-4">
                  <div className="h-11 w-11 rounded-xl bg-primary/10 text-primary grid place-items-center">
                    <s.icon className="h-5 w-5" />
                  </div>
                  <div>
                    <AnimatedCounter value={s.value} className="text-2xl font-bold" />
                    <div className="text-xs text-muted-foreground uppercase tracking-wider">{s.label}</div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>

        {/* Description + Mission */}
        <div className="grid lg:grid-cols-3 gap-6">
          <Card className="lg:col-span-2">
            <CardContent className="p-6">
              <h2 className="text-xl font-semibold mb-3">About this faculty</h2>
              <p className="text-muted-foreground leading-relaxed">{d.description}</p>
              <p className="mt-3 text-muted-foreground leading-relaxed">
                Our faculty and students work at the intersection of theory and practice, producing research with real-world impact and educating the next generation of leaders.
              </p>
            </CardContent>
          </Card>
          <Card className="bg-gradient-to-br from-primary/5 to-accent/5 border-primary/20">
            <CardContent className="p-6">
              <Quote className="h-6 w-6 text-primary/40 mb-2" />
              <div className="text-xs font-semibold uppercase tracking-wider text-primary mb-2">Mission</div>
              <p className="text-foreground leading-relaxed font-medium">{d.mission}</p>
            </CardContent>
          </Card>
        </div>

        {/* Lecturers (FACULTY role) */}
        {data?.faculty && data.faculty.length > 0 && (
          <section>
            <SectionHeading eyebrow="People" title={`${FACULTY_ROLE_LABEL}s`} />
            <div className="mt-6 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
              {data.faculty.map((f, i) => (
                <motion.div
                  key={f.id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3, delay: i * 0.04 }}
                  onClick={() => navigate('student-profile', { id: f.id })}
                  role="button"
                  tabIndex={0}
                  className="text-left group cursor-pointer"
                >
                  <Card className="hover:shadow-md hover:-translate-y-0.5 transition-all">
                    <CardContent className="p-5 text-center">
                      <Avatar className="h-16 w-16 mx-auto mb-3"><AvatarImage src={f.avatar} /><AvatarFallback>{f.name[0]}</AvatarFallback></Avatar>
                      <div className="font-semibold text-sm group-hover:text-primary transition-colors">{f.name}</div>
                      <div className="text-xs text-muted-foreground mt-0.5">{f.title}</div>
                      <Button size="sm" variant="ghost" className="mt-3 h-7 text-xs" onClick={(e) => e.stopPropagation()}>
                        <Mail className="h-3 w-3 mr-1" /> Contact
                      </Button>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>
          </section>
        )}

        {/* Featured Projects */}
        {data?.projects && data.projects.length > 0 && (
          <section>
            <div className="flex items-end justify-between mb-6">
              <SectionHeading eyebrow="Research" title="Featured projects" />
              <Button variant="ghost" onClick={() => navigate('projects')} className="shrink-0">
                View all <ChevronRight className="h-4 w-4 ml-1" />
              </Button>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {data.projects.slice(0, 3).map((p, i) => (
                <motion.div
                  key={p.id}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4, delay: i * 0.06 }}
                  onClick={() => navigate('project-detail', { id: p.id })}
                  role="button"
                  tabIndex={0}
                  className="text-left group cursor-pointer"
                >
                  <Card className="overflow-hidden h-full hover:shadow-lg hover:-translate-y-1 transition-all">
                    <div className="relative">
                      <SmartImage src={p.coverImage} alt={p.title} className="aspect-[16/10]" />
                      <div className="absolute bottom-3 right-3 rounded-full bg-background/90 backdrop-blur p-1">
                        <ProgressRing value={p.progress} size={44} stroke={4} />
                      </div>
                    </div>
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between mb-2">
                        <StatusPill status={p.status} />
                      </div>
                      <h3 className="font-semibold leading-snug line-clamp-2 group-hover:text-primary transition-colors">{p.title}</h3>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>
          </section>
        )}

        {/* Latest News */}
        {data?.news && data.news.length > 0 && (
          <section>
            <SectionHeading eyebrow="Stay informed" title="Latest from this faculty" />
            <div className="mt-6 grid md:grid-cols-2 gap-5">
              {data.news.slice(0, 4).map((n, i) => (
                <motion.div
                  key={n.id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4, delay: i * 0.05 }}
                  onClick={() => navigate('news-detail', { id: n.id })}
                  role="button"
                  tabIndex={0}
                  className="text-left group cursor-pointer"
                >
                  <Card className="overflow-hidden flex hover:shadow-md transition-all">
                    <SmartImage src={n.coverImage} alt={n.title} className="w-32 sm:w-40 shrink-0" />
                    <CardContent className="p-4 flex-1 min-w-0">
                      <Badge variant="secondary" className="mb-2 bg-primary/10 text-primary">{n.category}</Badge>
                      <h3 className="font-semibold text-sm leading-snug line-clamp-2 group-hover:text-primary transition-colors">{n.title}</h3>
                      <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{n.excerpt}</p>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  )
}
