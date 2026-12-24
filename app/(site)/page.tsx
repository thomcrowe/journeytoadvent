import type { Metadata } from 'next'
import Link from 'next/link'
import { DayEntry } from '@/components/DayEntry'
import { Landing } from '@/components/Landing'
import { SeasonHome } from '@/components/SeasonHome'
import { getAllEntries, getCurrentSeason, getEntry, getSeason, getToday } from '@/lib/content'
import { chicagoMidnight, daysBetween } from '@/lib/date'
import { fallback } from '@/lib/fallback-data'
import { loadDay, seasonPhase } from '@/lib/season'
import { absoluteUrl, archiveDescription, dayPath, site } from '@/lib/site'

export async function generateMetadata(): Promise<Metadata> {
  const [current, today] = await Promise.all([getCurrentSeason(), getToday()])
  const after = current && seasonPhase(current, today) === 'after'
  const title = after ? `${site.name}: A Daily Advent Devotional with Hymns` : undefined
  const description = after ? archiveDescription : site.description
  return {
    ...(title ? { title: { absolute: title } } : {}),
    description,
    alternates: { canonical: '/' },
    openGraph: { type: 'website', url: '/', title: title ?? `${site.name} · A hymn a day for Advent`, description },
  }
}

export default async function Home() {
  const [current, today] = await Promise.all([getCurrentSeason(), getToday()])
  if (!current) {
    // No season published in the CMS yet. Before launch, still show the
    // countdown using the season dates from the built-in lineup.
    const planned = fallback()
    const season = planned.seasons[0]
    if (season && seasonPhase(season, today) === 'before') {
      return <Landing season={season} sample={null} weeks={planned.weeks} today={today} />
    }
    return (
      <div className="measure py-20">
        <p className="reading">Journey to Advent is being prepared. Please check back soon.</p>
      </div>
    )
  }
  const season = (await getSeason(current.year))!
  const phase = seasonPhase(season, today)

  if (phase === 'before') {
    const sample = await getEntry(season.year, 1)
    return <Landing season={season} sample={sample} weeks={season.weeks} today={today} />
  }

  if (phase === 'after') {
    const entries = await getAllEntries(season.year)
    const jsonLd = {
      '@context': 'https://schema.org',
      '@graph': [
        { '@type': 'WebSite', '@id': `${site.url}/#website`, name: site.name, url: site.url, description: archiveDescription, inLanguage: 'en-US' },
        {
          '@type': 'CreativeWorkSeries',
          '@id': `${site.url}/#series`,
          name: `${site.name} ${season.year}`,
          description: archiveDescription,
          url: site.url,
          author: { '@type': 'Person', name: site.author },
          publisher: { '@type': 'Organization', name: site.name, url: site.url },
          startDate: season.startDate,
          endDate: season.endDate,
          genre: 'Advent devotional',
          inLanguage: 'en-US',
          isAccessibleForFree: true,
          hasPart: entries.map((e) => ({
            '@type': 'Article',
            headline: `Day ${e.dayNumber}: ${e.hymn.title}`,
            url: absoluteUrl(dayPath(e.year, e.dayNumber)),
            datePublished: chicagoMidnight(e.date).toISOString(),
          })),
          datePublished: chicagoMidnight(season.startDate).toISOString(),
        },
      ],
    }
    return (
      <>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
        <SeasonHome season={season} entries={entries} weeks={season.weeks} today={today} />
      </>
    )
  }

  const day = daysBetween(season.startDate, today) + 1
  const entry = await getEntry(season.year, day)
  if (!entry) {
    return (
      <div className="measure py-20">
        <p className="reading">
          Today&rsquo;s entry isn&rsquo;t ready yet. In the meantime, <Link href={`/${season.year}`}>see all the days so far</Link>.
        </p>
      </div>
    )
  }
  const data = await loadDay(season.year, day)
  return (
    <>
      <div className="border-b border-rule bg-paper-raised">
        <p className="measure py-3 text-[17px] text-ink-muted">
          You&rsquo;re on <span className="text-ink">Day {day}</span> of {data.total}.{' '}
          {day > 1 && (
            <>
              Missed a day? <Link href={`/${season.year}`}>See all {data.total} days</Link>.
            </>
          )}
        </p>
      </div>
      <DayEntry entry={data.entry} totalDays={data.total} weeks={season.weeks} prev={data.prev} next={data.next} today={today} />
    </>
  )
}
