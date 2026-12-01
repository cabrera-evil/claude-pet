import type { Draw } from './pixels'

export type Season = 'newyear' | 'heart' | 'clover' | 'easter' | 'liberty' | 'witch' | 'turkey' | 'santa'

type Outfit = { colors: Record<string, number>; rows: readonly string[] }
type Look = { pet: Outfit; mini: Outfit }

const SANTA = { r: 0xdc2626, d: 0xa61b1b, w: 0xf8fafc }
const GOLD = 0xfacc15

// Each string is one sprite row; its index is the x coordinate and '.' is empty. Rows sit on the head.
// The main pet and the subagents wear different outfits for the same season.
const LOOKS: Record<Season, Look> = {
  santa: {
    pet: { colors: SANTA, rows: ['......rrrww...', '....rrrrrd....', '..wwwwwwwwww..'] },
    mini: { colors: { g: 0x16a34a, d: 0x166534, r: 0xdc2626, y: GOLD }, rows: ['...ggy....', '..gggggd..', '.rrrrrrrr.'] },
  },
  newyear: {
    pet: { colors: { m: 0xd946ef, c: 0x22d3ee, y: GOLD }, rows: ['......yy......', '.....mmmm.....', '....mcmcmm....'] },
    mini: { colors: { y: GOLD, r: 0xdc2626 }, rows: ['..y.yy.y..', '..yyyyyy..', '..yryyry..'] },
  },
  heart: {
    pet: { colors: { p: 0xf472b6, h: 0xfbcfe8 }, rows: ['....hp..pp....', '....pppppp....', '.....pppp.....'] },
    mini: { colors: { y: 0xfde047 }, rows: ['...yyyy...', '..y....y..', '...yyyy...'] },
  },
  clover: {
    pet: { colors: { g: 0x22c55e, d: 0x15803d, k: 0x1c1917, y: GOLD }, rows: ['....gggggg....', '....kkyykk....', '...dddddddd...'] },
    mini: { colors: { r: 0xef4444, o: 0xf97316, y: GOLD }, rows: ['...rrrr...', '..roooor..', '.royyyyor.'] },
  },
  easter: {
    pet: { colors: { w: 0xf8fafc, p: 0xf9a8d4 }, rows: ['....ww..ww....', '....wp..pw....', '....wp..pw....'] },
    mini: { colors: { l: 0xc4b5fd, y: GOLD, p: 0xf9a8d4 }, rows: ['....ll....', '...lyyl...', '..lppppl..'] },
  },
  liberty: {
    pet: { colors: { b: 0x1d4ed8, w: 0xf8fafc, r: 0xdc2626 }, rows: ['....bbbbbb....', '....bwbbwb....', '...rwrwrwrw...'] },
    mini: { colors: { b: 0x1e3a8a, w: 0xf8fafc, y: GOLD }, rows: ['..........', '..bbwwbb..', '.yyyyyyyy.'] },
  },
  witch: {
    pet: { colors: { p: 0x5b21b6, o: 0xf97316, y: GOLD }, rows: ['.......pp.....', '.....poyop....', '.pppppppppppp.'] },
    mini: { colors: { o: 0xf97316, k: 0x1c1917, g: 0x22c55e }, rows: ['....gg....', '..okooko..', '.oooooooo.'] },
  },
  turkey: {
    pet: { colors: { r: 0xdc2626, o: 0xf97316, y: GOLD, n: 0x78350f }, rows: ['...r.o..o.r...', '...rooyyoor...', '...nnnnnnnn...'] },
    mini: { colors: { k: 0x292524, y: GOLD }, rows: ['...kkkk...', '...kyyk...', '.kkkkkkkk.'] },
  },
}

const on = (year: number, month: number, day: number) => new Date(year, month - 1, day)
const shift = (date: Date, days: number) => on(date.getFullYear(), date.getMonth() + 1, date.getDate() + days)

// Anonymous Gregorian algorithm.
const easter = (y: number) => {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100
  const g = Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3)
  const h = (19 * a + b - Math.floor(b / 4) - g + 15) % 30
  const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7
  const m = Math.floor((a + 11 * h + 22 * l) / 451)
  const n = h + l - 7 * m + 114
  return on(y, Math.floor(n / 31), (n % 31) + 1)
}

// Fourth Thursday of November.
const thanksgiving = (y: number) => on(y, 11, 1 + ((4 - on(y, 11, 1).getDay() + 7) % 7) + 21)

// First match wins, so New Year's sits ahead of winter. Set CLAUDE_PET_SEASON to a season name to force one, or "off" to disable.
const windows = (y: number): readonly (readonly [Season, Date, Date])[] => [
  ['newyear', on(y, 12, 31), on(y, 12, 31)],
  ['newyear', on(y, 1, 1), on(y, 1, 2)],
  ['santa', on(y, 12, 1), on(y, 12, 30)],
  ['santa', on(y, 1, 3), on(y, 1, 6)],
  ['heart', on(y, 2, 7), on(y, 2, 14)],
  ['clover', on(y, 3, 10), on(y, 3, 17)],
  ['easter', shift(easter(y), -7), shift(easter(y), 1)],
  ['liberty', on(y, 7, 1), on(y, 7, 7)],
  ['witch', on(y, 10, 20), on(y, 11, 2)],
  ['turkey', shift(thanksgiving(y), -6), thanksgiving(y)],
]

export const seasonOf = (date = new Date(), force = globalThis.process?.env?.CLAUDE_PET_SEASON): Season | null => {
  if (force === 'off') return null
  if (force && force in LOOKS) return force as Season
  const today = on(date.getFullYear(), date.getMonth() + 1, date.getDate()).getTime()
  return windows(date.getFullYear()).find(([, from, to]) => today >= from.getTime() && today <= to.getTime())?.[0] ?? null
}

export const drawSeason = (at: Draw, season: Season | null, size: 'pet' | 'mini') => {
  if (!season) return
  const { colors, rows } = LOOKS[season][size]
  rows.forEach((row, y) =>
    [...row].forEach((key, x) => {
      if (colors[key] !== undefined) at(x, y, 1, 1, colors[key])
    }),
  )
}
