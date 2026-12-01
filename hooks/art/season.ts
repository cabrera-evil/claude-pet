import type { Draw } from './pixels'

export type Season = 'newyear' | 'heart' | 'clover' | 'easter' | 'liberty' | 'witch' | 'turkey' | 'santa'

type Look = { colors: Record<string, number>; pet: readonly string[]; mini: readonly string[] }

// Each string is one sprite row; its index is the x coordinate and '.' is empty. Rows sit on the head.
const LOOKS: Record<Season, Look> = {
  newyear: {
    colors: { m: 0xd946ef, c: 0x22d3ee, y: 0xfacc15 },
    pet: ['......yy......', '.....mmmm.....', '....mcmcmm....'],
    mini: ['....yy....', '...mmmm...', '..mcmcmm..'],
  },
  easter: {
    colors: { w: 0xf8fafc, p: 0xf9a8d4 },
    pet: ['....ww..ww....', '....wp..pw....', '....wp..pw....'],
    mini: ['..ww..ww..', '..wp..pw..', '..wp..pw..'],
  },
  liberty: {
    colors: { b: 0x1d4ed8, w: 0xf8fafc, r: 0xdc2626 },
    pet: ['....bbbbbb....', '....bwbbwb....', '...rwrwrwrw...'],
    mini: ['...bbbb...', '...bwwb...', '.rwrwrwrw.'],
  },
  turkey: {
    colors: { r: 0xdc2626, o: 0xf97316, y: 0xfacc15, n: 0x78350f },
    pet: ['...r.o..o.r...', '...rooyyoor...', '...nnnnnnnn...'],
    mini: ['..r.oo.r..', '..royyor..', '..nnnnnn..'],
  },
  santa: {
    colors: { r: 0xdc2626, d: 0xa61b1b, w: 0xf8fafc },
    pet: ['......rrrww...', '....rrrrrd....', '..wwwwwwwwww..'],
    mini: ['...rrww...', '..rrrrrd..', '.wwwwwwww.'],
  },
  witch: {
    colors: { p: 0x5b21b6, o: 0xf97316, y: 0xfacc15 },
    pet: ['.......pp.....', '.....poyop....', '.pppppppppppp.'],
    mini: ['....pp....', '...poyop..', 'pppppppppp'],
  },
  heart: {
    colors: { p: 0xf472b6, h: 0xfbcfe8 },
    pet: ['....hp..pp....', '....pppppp....', '.....pppp.....'],
    mini: ['..hp..pp..', '..pppppp..', '...pppp...'],
  },
  clover: {
    colors: { g: 0x22c55e, d: 0x15803d, k: 0x1c1917, y: 0xfacc15 },
    pet: ['....gggggg....', '....kkyykk....', '...dddddddd...'],
    mini: ['...gggg...', '...kyyk...', '.dddddddd.'],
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
  const { colors, ...rows } = LOOKS[season]
  rows[size].forEach((row, y) =>
    [...row].forEach((key, x) => {
      if (colors[key] !== undefined) at(x, y, 1, 1, colors[key])
    }),
  )
}
