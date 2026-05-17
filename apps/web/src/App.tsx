import { useEffect, useMemo, useRef, useState } from 'react'
import type { NewBookInput, SharedBook } from '@decentlib/shared-types'
import { SectionCard } from '@decentlib/shared-ui'
import { matchesBookQuery } from '@decentlib/utils'
import './index.css'

type Barcode = { rawValue?: string }
type BarcodeDetectorInstance = { detect: (source: ImageBitmapSource) => Promise<Barcode[]> }
type BarcodeDetectorCtor = new (options?: { formats?: string[] }) => BarcodeDetectorInstance

type ExtendedWindow = Window & { BarcodeDetector?: BarcodeDetectorCtor }

const initialBooks: SharedBook[] = [
  {
    id: 'seed-1',
    title: 'Clean Code',
    author: 'Robert C. Martin',
    isbn: '9780132350884',
    publisher: 'Prentice Hall',
    year: 2008,
    genres: ['software', 'craft'],
    ownerName: 'Maya',
    community: 'Riverside',
    homeLocation: 'Riverside Block B',
    currentLocation: 'Riverside Block B',
    availability: 'available',
  },
  {
    id: 'seed-2',
    title: 'The Dispossessed',
    author: 'Ursula K. Le Guin',
    isbn: '9780061054884',
    genres: ['science fiction'],
    ownerName: 'Ali',
    community: 'Riverside',
    homeLocation: 'Elm Street 2',
    currentLocation: 'Borrowed by Nora',
    availability: 'borrowed',
    borrowStatus: {
      borrowedBy: 'Nora',
      borrowedAt: '2026-05-10',
      dueAt: '2026-05-24',
    },
  },
]

const defaultForm: NewBookInput = {
  isbn: '',
  title: '',
  author: '',
  genres: '',
  community: 'Riverside',
  ownerName: 'Community Member',
  homeLocation: '',
}

async function lookupByIsbn(isbn: string) {
  const response = await fetch(`https://openlibrary.org/search.json?isbn=${isbn}&limit=1`)
  if (!response.ok) {
    throw new Error('ISBN lookup failed')
  }

  const payload = (await response.json()) as { docs?: Array<Record<string, unknown>> }
  const entry = payload.docs?.[0]

  if (!entry) {
    throw new Error('No book metadata found for ISBN')
  }

  return {
    title: String(entry.title ?? ''),
    author: String((entry.author_name as string[] | undefined)?.[0] ?? ''),
    publisher: String((entry.publisher as string[] | undefined)?.[0] ?? ''),
    year: Number((entry.first_publish_year as number | undefined) ?? NaN),
  }
}

function App() {
  const [books, setBooks] = useState<SharedBook[]>(initialBooks)
  const [query, setQuery] = useState('')
  const [form, setForm] = useState<NewBookInput>(defaultForm)
  const [statusMessage, setStatusMessage] = useState('')
  const [isScannerOpen, setIsScannerOpen] = useState(false)
  const [isbnLookupPending, setIsbnLookupPending] = useState(false)

  const videoRef = useRef<HTMLVideoElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const frameRef = useRef<number | null>(null)

  const filteredBooks = useMemo(
    () => books.filter((book) => matchesBookQuery(book, query)),
    [books, query],
  )

  const stopScanner = () => {
    if (frameRef.current) {
      cancelAnimationFrame(frameRef.current)
      frameRef.current = null
    }

    streamRef.current?.getTracks().forEach((track) => track.stop())
    streamRef.current = null
    setIsScannerOpen(false)
  }

  useEffect(() => stopScanner, [])

  const startScanner = async () => {
    const BarcodeDetector = (window as ExtendedWindow).BarcodeDetector
    if (!BarcodeDetector) {
      setStatusMessage('Camera scan needs BarcodeDetector support. Use manual ISBN input.')
      return
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
      })
      streamRef.current = stream
      setIsScannerOpen(true)

      if (!videoRef.current) {
        return
      }

      videoRef.current.srcObject = stream
      await videoRef.current.play()

      const detector = new BarcodeDetector({ formats: ['ean_13', 'ean_8'] })

      const scan = async () => {
        if (!videoRef.current) {
          return
        }

        const results = await detector.detect(videoRef.current)
        const detected = results.find((item) => item.rawValue)?.rawValue

        if (detected) {
          const cleaned = detected.replace(/\D/g, '')
          setForm((current) => ({ ...current, isbn: cleaned }))
          setStatusMessage(`Scanned ISBN: ${cleaned}`)
          stopScanner()
          return
        }

        frameRef.current = requestAnimationFrame(() => {
          void scan()
        })
      }

      await scan()
    } catch {
      setStatusMessage('Unable to access camera. Please use manual ISBN entry.')
      stopScanner()
    }
  }

  const onFieldChange = (field: keyof NewBookInput, value: string) => {
    setForm((current) => ({ ...current, [field]: value }))
  }

  const autofillFromIsbn = async () => {
    const isbn = form.isbn.replace(/\D/g, '')
    if (!isbn) {
      setStatusMessage('Please enter an ISBN first.')
      return
    }

    setIsbnLookupPending(true)
    try {
      const metadata = await lookupByIsbn(isbn)
      setForm((current) => ({
        ...current,
        isbn,
        title: metadata.title || current.title,
        author: metadata.author || current.author,
        publisher: metadata.publisher || current.publisher,
        year: Number.isNaN(metadata.year) ? current.year : metadata.year,
      }))
      setStatusMessage('Book metadata loaded from ISBN.')
    } catch {
      setStatusMessage('No metadata found. You can still add the book manually.')
    } finally {
      setIsbnLookupPending(false)
    }
  }

  const addBook = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (!form.title || !form.author || !form.isbn || !form.homeLocation) {
      setStatusMessage('Please provide title, author, ISBN, and home location.')
      return
    }

    const newBook: SharedBook = {
      id: `book-${Date.now()}`,
      title: form.title,
      author: form.author,
      isbn: form.isbn,
      publisher: form.publisher,
      year: form.year,
      genres: form.genres
        .split(',')
        .map((genre) => genre.trim())
        .filter(Boolean),
      ownerName: form.ownerName,
      community: form.community,
      homeLocation: form.homeLocation,
      currentLocation: form.homeLocation,
      availability: 'available',
    }

    setBooks((current) => [newBook, ...current])
    setForm(defaultForm)
    setStatusMessage('Book added to the neighborhood catalog.')
  }

  return (
    <main className="layout">
      <header>
        <p className="eyebrow">Decentralized Neighborhood Library</p>
        <h1>Share books. Discover nearby reads.</h1>
        <p className="subtle">
          MVP trust mode: everyone can add and edit entries for the community registry.
        </p>
      </header>

      <div className="grid">
        <SectionCard>
          <h2>Add a book</h2>
          <form onSubmit={addBook} className="stack">
            <div className="inline">
              <input
                value={form.isbn}
                onChange={(event) => onFieldChange('isbn', event.target.value)}
                placeholder="ISBN"
              />
              <button type="button" onClick={() => void autofillFromIsbn()} disabled={isbnLookupPending}>
                {isbnLookupPending ? 'Looking up...' : 'Lookup ISBN'}
              </button>
              <button type="button" onClick={() => void startScanner()}>
                Scan camera
              </button>
            </div>
            {isScannerOpen ? (
              <video className="scanner" ref={videoRef} autoPlay playsInline muted />
            ) : null}
            <input
              value={form.title}
              onChange={(event) => onFieldChange('title', event.target.value)}
              placeholder="Title"
            />
            <input
              value={form.author}
              onChange={(event) => onFieldChange('author', event.target.value)}
              placeholder="Author"
            />
            <input
              value={form.genres}
              onChange={(event) => onFieldChange('genres', event.target.value)}
              placeholder="Genres (comma separated)"
            />
            <div className="inline">
              <input
                value={form.community}
                onChange={(event) => onFieldChange('community', event.target.value)}
                placeholder="Community"
              />
              <input
                value={form.ownerName}
                onChange={(event) => onFieldChange('ownerName', event.target.value)}
                placeholder="Owner name"
              />
            </div>
            <input
              value={form.homeLocation}
              onChange={(event) => onFieldChange('homeLocation', event.target.value)}
              placeholder="Home location"
            />
            <button type="submit">Add to catalog</button>
          </form>
          <p className="subtle" role="status">
            {statusMessage}
          </p>
        </SectionCard>

        <SectionCard>
          <h2>Community catalog</h2>
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search title, author, ISBN, genre, location..."
          />
          <p className="subtle">{filteredBooks.length} books visible</p>
          <ul className="catalog">
            {filteredBooks.map((book) => (
              <li key={book.id}>
                <h3>{book.title}</h3>
                <p>{book.author}</p>
                <p>ISBN: {book.isbn}</p>
                <p>Community: {book.community}</p>
                <p>Home: {book.homeLocation}</p>
                <p>Current: {book.currentLocation}</p>
                <p>Owner: {book.ownerName}</p>
                <p>
                  Status:{' '}
                  <strong>{book.availability === 'available' ? 'Available' : 'Borrowed'}</strong>
                </p>
              </li>
            ))}
          </ul>
        </SectionCard>
      </div>
    </main>
  )
}

export default App
