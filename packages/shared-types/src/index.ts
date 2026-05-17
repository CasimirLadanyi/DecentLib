export type AvailabilityStatus = 'available' | 'borrowed'

export type BorrowStatus = {
  borrowedBy?: string
  borrowedAt?: string
  dueAt?: string
}

export type SharedBook = {
  id: string
  title: string
  author: string
  isbn: string
  publisher?: string
  year?: number
  genres: string[]
  coverUrl?: string
  ownerName: string
  community: string
  homeLocation: string
  currentLocation: string
  availability: AvailabilityStatus
  borrowStatus?: BorrowStatus
}

export type NewBookInput = {
  isbn: string
  title: string
  author: string
  genres: string
  community: string
  ownerName: string
  homeLocation: string
  publisher?: string
  year?: number
}
