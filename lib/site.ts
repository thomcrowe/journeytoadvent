export const site = {
  name: 'Journey to Advent',
  url: (process.env.NEXT_PUBLIC_SITE_URL || 'https://journeytoadvent.com').replace(/\/$/, ''),
  tagline: 'A hymn a day from the First Sunday of Advent to Christmas Eve',
  description:
    'A daily Advent devotional: one hymn a day, with Scripture, a short reflection, a word from the Christian tradition, something to think about, and the collect for the week.',
  author: 'The Rev. Thom Crowe',
  byline: 'Written by the Rev. Thom Crowe',
}

/** Home page welcome, shown under the wordmark. Used when the season in Sanity has no welcome text of its own. */
export const homeTagline = 'Pray the hymns of the Church this Advent.'
export const homeIntro = [
  'For twenty-six days, from the First Sunday of Advent through Christmas Eve, we’ll spend time with a hymn of the Church as we prepare to celebrate the birth of Christ. Join me in reading the Scriptures, reflecting, and learning from the Christian tradition. Each day you’ll get a question to focus on throughout the day, and we’ll close with the collect for the week.',
  'It takes about ten minutes. Feel free to sing if you like, I know I will.',
]

/** Home page, after the season ends: shown under the welcome text. */
export const archiveIntro = (days: number) =>
  `All ${days} days are here to read whenever you like, in Advent or any time of year. Start at the beginning, or find a hymn you love below.`

/** Search and social description for the home page once the season is over. */
export const archiveDescription =
  'A free 26-day Advent devotional by the Rev. Thom Crowe. Each day pairs a classic Advent or Christmas hymn with a Scripture reading, a short reflection, a word from the Christian tradition, and the collect for the week.'

export function absoluteUrl(path: string) {
  return `${site.url}${path.startsWith('/') ? path : `/${path}`}`
}

/** Required notice wherever NRSV text is quoted (NCC gratis-use terms: up to 500 verses). */
export const NRSV_NOTICE =
  'Scripture quotations are from the New Revised Standard Version Bible, copyright © 1989 the National Council of the Churches of Christ in the United States of America. Used by permission. All rights reserved worldwide.'

export function dayPath(year: number, day: number) {
  return `/${year}/day/${day}`
}

export function formatDuration(seconds?: number) {
  if (!seconds || seconds <= 0) return undefined
  const m = Math.floor(seconds / 60)
  const s = Math.round(seconds % 60)
  return `${m}:${String(s).padStart(2, '0')}`
}

const ROMAN: [number, string][] = [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']]
export function roman(n: number) {
  let out = ''
  for (const [v, r] of ROMAN) while (n >= v) { out += r; n -= v }
  return out
}

const WORDS = ['no', 'one', 'two', 'three', 'four']
export const numberWord = (n: number) => WORDS[n] ?? String(n)
