'use client'

import { Analytics } from '@vercel/analytics/next'

// Vercel Web Analytics: cookieless page views, shown on the project's Analytics
// tab in Vercel. Skips the Studio so editing doesn't count as visits.
export function VercelAnalytics() {
  return <Analytics beforeSend={(event) => (new URL(event.url).pathname.startsWith('/studio') ? null : event)} />
}
