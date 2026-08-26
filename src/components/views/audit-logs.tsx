'use client'

import * as React from 'react'
import { motion } from 'framer-motion'
import { History } from 'lucide-react'
import { EmptyState } from '@/components/ui-shared'
import { Card, CardContent } from '@/components/ui/card'

/**
 * Admin Portal placeholder — no audit-log schema/endpoint exists yet
 * (nothing in the app currently records who-changed-what-when as a durable,
 * queryable trail). Shown honestly as "coming in a future update" rather
 * than fabricated log rows, matching the existing convention used by
 * Project Detail's Discussion/Files tabs.
 */
export function AuditLogsView() {
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 lg:py-12">
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
        <div className="flex items-center gap-2 text-xs text-muted-foreground mb-3">
          <History className="h-3.5 w-3.5 text-muted-foreground" />
          <span>Admin Portal</span>
        </div>
        <h1 className="saas-page-title">Audit Logs</h1>
        <p className="mt-2 text-muted-foreground max-w-2xl">
          A record of administrative and system actions across ProjectFlow.
        </p>
      </motion.div>

      <Card className="mt-8">
        <CardContent className="p-6">
          <EmptyState
            icon={<History className="size-12" />}
            title="No audit trail yet"
            description="Audit logging is coming in a future update — there is currently no schema or endpoint recording administrative actions."
            className="border-0 p-6"
          />
        </CardContent>
      </Card>
    </div>
  )
}
