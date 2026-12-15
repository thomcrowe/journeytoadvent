import 'server-only'
import { render } from 'react-email'
import DailyEmail, { type DailyEmailProps } from '@/emails/DailyEmail'
import { attribution } from '@/components/DayEntry'
import { pickStanzas } from '@/components/Stanzas'
import { getSeason } from '@/lib/content'
import { formatLong } from '@/lib/date'
import { totalDays } from '@/lib/season'
import { absoluteUrl, dayPath, site } from '@/lib/site'
import type { Blocks, Entry } from '@/lib/types'
import { LITERAL_STAR } from '@/emails/DailyEmail'

function blocksToParagraphs(blocks?: Blocks): string[] {
  if (!blocks) return []
  return blocks
    .filter((b) => b._type === 'block')
    .map((b) =>
      ((b as { children?: { text?: string; marks?: string[] }[] }).children ?? [])
        .map((c) => {
          // A literal "*" in the text (e.g. chant pointing) must not be read as an italics marker.
          const t = (c.text ?? '').replaceAll('*', LITERAL_STAR)
          return c.marks?.includes('em') ? `*${t}*` : t
        })
        .join(''),
    )
    .filter(Boolean)
}

export async function buildDailyEmail(entry: Entry) {
  const season = await getSeason(entry.year)
  const total = totalDays(season)
  // Tagged so Google Analytics counts visits that come from the daily email.
  const url = `${absoluteUrl(dayPath(entry.year, entry.dayNumber))}?utm_source=daily-email&utm_medium=email&utm_campaign=journey-to-advent-${entry.year}`
  const recording = entry.recordingOverride?.youtubeId || entry.hymn.defaultRecording?.youtubeId
  const props: DailyEmailProps = {
    siteUrl: site.url,
    dayUrl: url,
    dayLabel: [`Day ${entry.dayNumber} of ${total}`, entry.liturgicalLabel].filter(Boolean).join(' · '),
    dateLabel: formatLong(entry.date),
    hymnTitle: entry.hymn.title,
    attribution: attribution(entry.hymn) || undefined,
    antiphon: entry.antiphon,
    stanzas: [
      ...(entry.secondaryHymn ? pickStanzas(entry.secondaryHymn.stanzas, entry.secondaryStanzas) : []),
      ...pickStanzas(entry.hymn.stanzas, entry.featuredStanzas),
    ],
    scriptureRef: entry.scriptureRef,
    // The reading lives on the day page, never another site.
    scriptureUrl: entry.scriptureRef ? url : undefined,
    scriptureText: entry.scriptureText,
    reflection: blocksToParagraphs(entry.reflection),
    guestWriter: entry.guestWriter?.name ? { name: entry.guestWriter.name, bio: entry.guestWriter.bio, url: entry.guestWriter.url, linkText: entry.guestWriter.linkText } : undefined,
    quote: entry.traditionQuote,
    question: entry.question,
    collect: (entry.collectOverride?.text || entry.week?.collect?.text)?.replace(/\s*Amen\.?\s*$/i, ''),
    hasRecording: Boolean(recording),
  }
  const element = DailyEmail(props)
  const [html, text] = await Promise.all([render(element), render(element, { plainText: true })])
  return {
    subject: `Day ${entry.dayNumber}: ${entry.hymn.title}`,
    previewText: entry.question ?? entry.hymn.title,
    html,
    text,
  }
}
