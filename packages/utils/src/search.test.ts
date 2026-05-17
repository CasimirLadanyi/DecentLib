import { describe, expect, it } from 'vitest'
import type { SharedBook } from '@decentlib/shared-types'
import { matchesBookQuery } from './search'

const sample: SharedBook = {
  id: '1',
  title: 'The Left Hand of Darkness',
  author: 'Ursula K. Le Guin',
  isbn: '9780441478125',
  genres: ['science fiction'],
  ownerName: 'Sam',
  community: 'District 7',
  homeLocation: 'North Shelf',
  currentLocation: 'North Shelf',
  availability: 'available',
}

describe('matchesBookQuery', () => {
  it('matches by title', () => {
    expect(matchesBookQuery(sample, 'left hand')).toBe(true)
  })

  it('matches by ISBN', () => {
    expect(matchesBookQuery(sample, '9780441478125')).toBe(true)
  })

  it('supports fuzzy typos', () => {
    expect(matchesBookQuery(sample, 'ursla')).toBe(true)
  })

  it('returns false for unrelated terms', () => {
    expect(matchesBookQuery(sample, 'gardening')).toBe(false)
  })
})
