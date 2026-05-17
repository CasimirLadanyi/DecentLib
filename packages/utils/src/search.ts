import type { SharedBook } from '@decentlib/shared-types'

const normalize = (value: string) => value.trim().toLowerCase()

const levenshtein = (a: string, b: string) => {
  const matrix = Array.from({ length: b.length + 1 }, (_, i) => [i])
  for (let j = 0; j <= a.length; j += 1) {
    matrix[0][j] = j
  }

  for (let i = 1; i <= b.length; i += 1) {
    for (let j = 1; j <= a.length; j += 1) {
      if (b.charAt(i - 1) === a.charAt(j - 1)) {
        matrix[i][j] = matrix[i - 1][j - 1]
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j - 1] + 1,
          matrix[i][j - 1] + 1,
          matrix[i - 1][j] + 1,
        )
      }
    }
  }

  return matrix[b.length][a.length]
}

const fuzzyIncludes = (value: string, query: string) => {
  if (value.includes(query)) {
    return true
  }

  const parts = value.split(/\s+/)
  return parts.some((part) => levenshtein(part, query) <= 2)
}

export const matchesBookQuery = (book: SharedBook, input: string) => {
  const query = normalize(input)
  if (!query) {
    return true
  }

  const fields = [
    book.title,
    book.author,
    book.isbn,
    book.community,
    book.homeLocation,
    book.currentLocation,
    ...book.genres,
  ].map(normalize)

  return fields.some((field) => fuzzyIncludes(field, query))
}
