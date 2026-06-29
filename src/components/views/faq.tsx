'use client'

import * as React from 'react'
import { motion } from 'framer-motion'
import {
  HelpCircle, ChevronDown, ArrowRight, Mail, MessageSquare, Sparkles,
} from 'lucide-react'
import { useAppStore } from '@/lib/store'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import {
  Accordion, AccordionContent, AccordionItem, AccordionTrigger,
} from '@/components/ui/accordion'
import { MarketingShell } from '@/components/app/marketing-shell'
import { SectionHeading } from '@/components/ui-shared'

const FAQ_GROUPS = [
  {
    category: 'Getting started',
    items: [
      { q: 'Who can use RUPP ProjectFlow?', a: 'Every student, lecturer, and staff member at the Royal University of Phnom Penh. One account gives you access to news, projects, departments, events, and analytics across all faculties.' },
      { q: 'Which faculties and institutes are included?', a: 'All eight: IT Engineering (ITE), Institute for International Studies and Public Policy (IISPP), Institute of Foreign Languages (IFL), Faculty of Science (FOS), Faculty of Engineering (FOE), Faculty of Development Studies (FDS), Faculty of Education, and Faculty of Social Science and Humanities (FSSH).' },
      { q: 'How do I sign in?', a: 'Use your RUPP account through the university single sign-on. Most students and lecturers are pre-loaded — just sign in with your campus credentials and your profile will be ready.' },
      { q: 'Can I access RUPP ProjectFlow from my phone?', a: 'Yes. The entire platform is mobile-responsive and works in any modern browser on iOS, Android, Windows, and macOS. There is no app to install — just visit the URL and sign in.' },
    ],
  },
  {
    category: 'Integration & rollout',
    items: [
      { q: 'Does it work with the systems RUPP already uses?', a: 'Yes. RUPP ProjectFlow connects to the university\u2019s existing Moodle and student information systems, so news, projects, and records stay in sync without double entry.' },
      { q: 'How is it rolled out across faculties?', a: 'Faculties are onboarded one at a time, with the campus IT team handling accounts, single sign-on, and short training sessions for staff and students.' },
      { q: 'How do I get my faculty or project on the platform?', a: 'Contact your department office or the RUPP IT office. Most faculty members are pre-loaded; you can claim your profile by signing in. New projects and news can be submitted from the dashboard.' },
      { q: 'Does it support Khmer language?', a: 'Yes. The interface, content, and search support both Khmer and English. You can post news, projects, and comments in either language, and the platform handles Khmer Unicode throughout.' },
    ],
  },
  {
    category: 'Data, security & cost',
    items: [
      { q: 'Is my data safe?', a: 'All data stays within RUPP\u2019s control, with role-based access and encryption in transit and at rest, following the university\u2019s IT and data-protection policies.' },
      { q: 'Who can see my profile and projects?', a: 'Your profile is visible to the RUPP community. Project visibility depends on the project settings — supervisors can mark projects as public, faculty-only, or private.' },
      { q: 'Is there training for lecturers and students?', a: 'Yes \u2014 live sessions, short video tutorials, an in-product onboarding flow, and a dedicated contact in the campus IT team.' },
      { q: 'How much does it cost to use?', a: 'Nothing. RUPP ProjectFlow is free for all RUPP students, lecturers, and staff \u2014 it is an internal university platform, not a paid subscription.' },
    ],
  },
]

const CONTACT_OPTIONS = [
  {
    icon: Mail,
    title: 'Email the IT team',
    desc: 'For account issues, sign-in problems, or technical questions.',
    action: 'it@rupp.edu.kh',
    href: 'mailto:it@rupp.edu.kh',
  },
  {
    icon: MessageSquare,
    title: 'Visit the IT office',
    desc: 'Drop by the campus IT office during business hours for in-person help.',
    action: 'Campus IT, Building A',
  },
  {
    icon: HelpCircle,
    title: 'Browse the dashboard',
    desc: 'Explore the platform directly — most answers are one click away.',
    action: 'Open dashboard',
    view: 'dashboard' as const,
  },
]

export function FaqView() {
  const { navigate } = useAppStore()
  return (
    <MarketingShell>
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-grid opacity-50 [mask-image:radial-gradient(ellipse_at_center,black,transparent_70%)]" />
        <div className="absolute top-1/4 -left-32 h-72 w-72 rounded-full bg-primary/20 blur-3xl animate-float" />
        <div className="absolute top-1/3 -right-32 h-80 w-80 rounded-full bg-accent/20 blur-3xl animate-float" style={{ animationDelay: '1s' }} />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 pt-12 pb-12 lg:pt-20 lg:pb-16">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="inline-flex items-center gap-2 rounded-full liquid-glass px-3 py-1 text-xs font-medium text-muted-foreground mb-6"
          >
            <HelpCircle className="h-3 w-3 text-primary" />
            FAQ
          </motion.div>
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.05 }}
            className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight leading-[1.05] max-w-3xl"
          >
            Questions, <span className="text-gradient">answered.</span>
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.15 }}
            className="mt-6 text-lg sm:text-xl text-muted-foreground max-w-2xl leading-relaxed"
          >
            Everything you need to know about RUPP ProjectFlow — from sign-in and faculty rollout to data security and training.
          </motion.p>
        </div>
      </section>

      {/* FAQ groups */}
      <div className="max-w-4xl mx-auto px-4 sm:px-6 pb-20 space-y-12">
        {FAQ_GROUPS.map((group, gi) => (
          <motion.section
            key={group.category}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: gi * 0.08 }}
          >
            <div className="flex items-center gap-2 mb-4">
              <span className="h-1.5 w-1.5 rounded-full bg-primary" />
              <h2 className="text-xs font-semibold uppercase tracking-wider text-primary">{group.category}</h2>
            </div>
            <Card className="liquid-glass">
              <CardContent className="p-2">
                <Accordion type="single" collapsible>
                  {group.items.map((f, i) => (
                    <AccordionItem key={i} value={`${gi}-${i}`} className="border-border/40 last:border-0">
                      <AccordionTrigger className="text-left text-base px-4 py-4 hover:no-underline">
                        {f.q}
                      </AccordionTrigger>
                      <AccordionContent className="text-muted-foreground leading-relaxed px-4 pb-4">
                        {f.a}
                      </AccordionContent>
                    </AccordionItem>
                  ))}
                </Accordion>
              </CardContent>
            </Card>
          </motion.section>
        ))}
      </div>

      {/* Contact options */}
      <section className="py-20 bg-muted/30 border-y border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <SectionHeading
            align="center"
            eyebrow="Still have questions?"
            title="We're here to help"
            description="The RUPP IT team is available to help you get the most out of ProjectFlow."
          />
          <div className="mt-12 grid sm:grid-cols-3 gap-5 max-w-4xl mx-auto">
            {CONTACT_OPTIONS.map((c, i) => (
              <motion.div
                key={c.title}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: i * 0.06 }}
              >
                <Card className="liquid-glass liquid-glass-hover h-full">
                  <CardContent className="p-6 text-center">
                    <div className="h-12 w-12 rounded-xl bg-primary/10 text-primary grid place-items-center mx-auto mb-4">
                      <c.icon className="h-5 w-5" />
                    </div>
                    <h3 className="font-semibold mb-1">{c.title}</h3>
                    <p className="text-sm text-muted-foreground mb-4 leading-relaxed">{c.desc}</p>
                    {c.href ? (
                      <a href={c.href} className="text-sm text-primary font-medium hover:underline">{c.action} <ArrowRight className="h-3 w-3 inline" /></a>
                    ) : c.view ? (
                      <button onClick={() => navigate(c.view!)} className="text-sm text-primary font-medium hover:underline">{c.action} <ArrowRight className="h-3 w-3 inline" /></button>
                    ) : (
                      <div className="text-sm text-foreground font-medium">{c.action}</div>
                    )}
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="relative overflow-hidden rounded-3xl liquid-glass-primary p-10 sm:p-16 text-center">
            <div className="absolute -top-20 -right-20 h-64 w-64 rounded-full glass-orb blur-2xl opacity-60 animate-float" />
            <div className="relative max-w-2xl mx-auto">
              <Sparkles className="h-8 w-8 text-primary mx-auto mb-4" />
              <h2 className="text-3xl sm:text-4xl font-bold tracking-tight">Ready to explore?</h2>
              <p className="mt-4 text-muted-foreground text-lg">
                Open the dashboard and see everything RUPP ProjectFlow has to offer.
              </p>
              <div className="mt-8 flex flex-col sm:flex-row gap-3 justify-center">
                <Button size="lg" onClick={() => navigate('dashboard')} className="h-12 px-6 text-base bg-primary text-primary-foreground">
                  Open dashboard <ArrowRight className="h-4 w-4 ml-2" />
                </Button>
                <Button size="lg" variant="outline" onClick={() => navigate('features')} className="h-12 px-6 text-base">
                  See all features
                </Button>
              </div>
            </div>
          </div>
        </div>
      </section>
    </MarketingShell>
  )
}
