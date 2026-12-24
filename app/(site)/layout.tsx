import { VisualEditing } from 'next-sanity/visual-editing'
import { DraftBanner } from '@/components/DraftBanner'
import { SiteFooter } from '@/components/SiteFooter'
import { SiteHeader } from '@/components/SiteHeader'
import { SubscribeBand } from '@/components/SubscribeBand'
import { getCurrentSeason, getToday, isDraftMode } from '@/lib/content'
import { seasonPhase, totalDays } from '@/lib/season'

export default async function SiteLayout({ children }: LayoutProps<'/'>) {
  const [season, draft, today] = await Promise.all([getCurrentSeason(), isDraftMode(), getToday()])
  const total = totalDays(season)
  return (
    <div className="flex min-h-dvh flex-col">
      {draft && <DraftBanner />}
      <SiteHeader year={season?.year} totalDays={total} homeLabel={season && seasonPhase(season, today) === 'during' ? 'Today' : 'Home'} />
      <main id="main" className="flex-1">
        {children}
      </main>
      <SubscribeBand />
      <SiteFooter />
      {draft && <VisualEditing />}
    </div>
  )
}
