import Link from 'next/link'
import { RichText } from './RichText'
import { Wordmark } from './Wordmark'
import { formatShort, formatWeekday } from '@/lib/date'
import { paragraphsToBlocks } from '@/lib/portable-text'
import { archiveIntro, dayPath, homeIntro, homeTagline, roman } from '@/lib/site'
import type { Entry, Season, Week } from '@/lib/types'

const PARTS = [
  ['A hymn', 'Sing or read a hymn of the Church, with a recording to listen along.'],
  ['Scripture', 'A short reading from the Bible, printed right on the page.'],
  ['A reflection', 'A few paragraphs from Fr. Thom on the hymn and the reading.'],
  ['The tradition', 'A word from the saints and teachers of the Church.'],
  ['A question', 'Something to think about through the rest of the day.'],
  ['The collect', 'The prayer for the week from the Book of Common Prayer.'],
] as const

/** Christmastide runs from Christmas Day to January 5. */
function isChristmastide(today: string) {
  const md = today.slice(5)
  return md >= '12-25' || md <= '01-05'
}

/**
 * Home page once the season is over: an evergreen front door that introduces
 * the devotional and lists every day and hymn, so new readers can start at Day 1.
 */
export function SeasonHome({ season, entries, weeks, today }: { season: Season; entries: Entry[]; weeks: Week[]; today: string }) {
  const intro = season.intro?.length ? season.intro : paragraphsToBlocks(homeIntro, 'intro')
  const total = entries.length
  const byWeek = [1, 2, 3, 4]
    .map((n) => ({ n, week: weeks.find((w) => w.number === n), days: entries.filter((e) => e.week?.number === n) }))
    .filter((w) => w.days.length)
  const first = entries[0]

  return (
    <div className="flex flex-col">
      <section aria-labelledby="home-heading" className="border-b border-rule bg-paper-raised">
        <div className="wide grid gap-10 py-12 sm:py-16 lg:grid-cols-[1fr_400px] lg:gap-[72px]">
          <div className="flex flex-col gap-8">
            <p className="label label-rubric">
              {isChristmastide(today) ? 'A blessed Christmas · ' : ''}A hymn a day · Advent {roman(season.year)}
            </p>
            <h1 id="home-heading" className="flex flex-col gap-1">
              <span className="sr-only">Journey to Advent: a daily Advent devotional with hymns</span>
              <span aria-hidden="true">
                <Wordmark size="lg" />
              </span>
            </h1>
            <div className="flex items-center gap-3.5">
              <div className="h-0.5 w-12 bg-rubric" />
              <p className="text-[19px] italic sm:text-[22px]">{homeTagline}</p>
            </div>
            <RichText value={intro} className="reading max-w-[560px]" />
            <p className="reading max-w-[560px]">{archiveIntro(total)}</p>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
              {first && (
                <Link href={dayPath(season.year, first.dayNumber)} className="btn-rubric">
                  Begin with Day 1
                </Link>
              )}
              <Link href="/hymns" className="text-[19px]">
                Browse the hymns
              </Link>
              <Link href="/about" className="text-[19px]">
                About the devotional
              </Link>
            </div>
          </div>

          <aside aria-labelledby="each-day-heading" className="flex flex-col gap-5 self-start border border-rule bg-paper px-7 py-8 sm:px-9">
            <h2 id="each-day-heading" className="label label-rubric">
              Each day, about ten minutes
            </h2>
            <ul className="flex flex-col gap-4">
              {PARTS.map(([name, text]) => (
                <li key={name} className="flex flex-col">
                  <span className="text-[21px] font-medium italic leading-tight">{name}</span>
                  <span className="text-[17px] leading-snug text-ink-muted">{text}</span>
                </li>
              ))}
            </ul>
          </aside>
        </div>
      </section>

      <section aria-labelledby="days-heading" className="wide flex flex-col gap-10 pb-4 pt-12 sm:pt-16">
        <header className="flex max-w-[680px] flex-col gap-3">
          <p className="label label-rubric">The hymns of Advent</p>
          <h2 id="days-heading" className="text-[36px] font-medium leading-[1.05] sm:text-[48px]">
            All {total} days
          </h2>
          <p className="reading text-ink-muted">
            Open any day to read it, or choose &ldquo;About the hymn&rdquo; to learn where it came from.
          </p>
        </header>

        {byWeek.map(({ n, week, days }) => (
          <section key={n} aria-labelledby={`home-week-${n}`} className="flex flex-col gap-2">
            <h3 id={`home-week-${n}`} className="flex flex-wrap items-baseline gap-x-3 border-b border-rule pb-2">
              <span className="label label-rubric">Week {n}</span>
              {week?.title && <span className="text-[26px] font-medium italic">{week.title}</span>}
            </h3>
            <ol className="flex flex-col">
              {days.map((e) => (
                <li key={e._id} className="grid grid-cols-[52px_1fr] gap-x-4 border-b border-rule py-3.5 sm:grid-cols-[64px_1fr_auto] sm:items-baseline">
                  <span className="text-[28px] font-medium leading-none text-rubric">{e.dayNumber}</span>
                  <div className="flex flex-col gap-0.5">
                    <Link href={dayPath(e.year, e.dayNumber)} className="text-[21px] leading-snug text-ink no-underline hover:text-rubric">
                      {e.hymn.title}
                    </Link>
                    <span className="text-[16px] italic text-ink-muted">
                      {[`${formatWeekday(e.date)} ${formatShort(e.date)}`, e.liturgicalLabel, e.scriptureRef].filter(Boolean).join(' · ')}
                    </span>
                  </div>
                  <Link href={`/hymns/${e.hymn.slug}`} className="col-start-2 mt-1 text-[16px] sm:col-start-3 sm:mt-0">
                    About the hymn
                  </Link>
                </li>
              ))}
            </ol>
          </section>
        ))}

        <p className="text-[18px] text-ink-muted">
          <Link href={`/${season.year}`}>See the calendar</Link> · <Link href="/hymns">All the hymns, A to Z</Link> · <Link href="/feed.xml">RSS feed</Link>
        </p>
      </section>
    </div>
  )
}
