'use client'

import { Empty, PageBody, PageHeader } from '@/components/blocks'

/** The app does not record admin actions yet, so this page says so instead of showing invented rows. */
export function AuditLogsView() {
  return (
    <>
      <PageHeader title="Audit logs" subtitle="Who changed what, and when" />
      <PageBody>
        <Empty title="Nothing is recorded yet" description="ProjectFlow does not keep a record of admin actions yet." />
      </PageBody>
    </>
  )
}
