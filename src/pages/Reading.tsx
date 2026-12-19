import { useMemo, useState, type CSSProperties } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ArrowRight, BookOpen, Heart, Plus, Quote } from 'lucide-react'
import type { Book, BookStatus } from '@/types'
import { BOOK_STATUS } from '@/data/constants'
import { useBooks, useSettings } from '@/hooks/useData'
import { db } from '@/store/db'
import { ratio } from '@/utils/format'
import { openForm } from '@/hooks/useQuickAdd'
import { Button } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/Misc'
import { BookDetail } from '@/components/books/BookDetail'
import { BookDoodle } from '@/components/doodles/Doodles'
import { cn } from '@/lib/cn'

type Shelf = BookStatus | 'favoritos' | 'todos'

/** Paletas das capas ilustradas (projeto da Lovable): fundo, texto e cor do desenho. */
const PALETTES = [
  { bg: '#DCD1F4', fg: '#0C0A0E', art: '#702335', glyph: '∿', big: true },
  { bg: '#292950', fg: '#F6F1E7', art: '#FEFCF7', glyph: '✦' },
  { bg: '#E8B3BD', fg: '#0C0A0E', art: '#FEFCF7', glyph: '✳' },
  { bg: '#C46A43', fg: '#F6F1E7', art: '#FEFCF7', glyph: '✳' },
  { bg: '#D2E5C8', fg: '#0C0A0E', art: '#FEFCF7', glyph: '✳' },
  { bg: '#FAF1DF', fg: '#0C0A0E', art: '#C3AEEC', glyph: '✦' },
]

/** Capa: a foto (se houver) ou uma capa ilustrada, com lombada grossa, borda em tinta e sombra deslocada. */
function StoryCover({ book, hero }: { book: Book; hero?: boolean }) {
  const frame = 'aspect-[2/3] w-full overflow-hidden rounded-[4px_11px_11px_4px] border-2 border-l-[7px] border-ink'
  const shadow: CSSProperties = { boxShadow: hero ? '5px 6px 0 rgba(254,252,247,0.2)' : '4px 4px 0 #0C0A0E' }
  if (book.cover) return <img src={book.cover} alt={book.title} className={cn(frame, 'object-cover')} style={shadow} loading="lazy" />
  const seed = [...book.title].reduce((a, c) => a + c.charCodeAt(0), 0)
  const p = PALETTES[seed % PALETTES.length]
  return (
    <div className={cn(frame, 'relative flex flex-col p-3 text-left', hero && 'p-2.5 sm:p-3.5')} style={{ ...shadow, background: p.bg, color: p.fg }}>
      <span className="text-[8px] leading-normal opacity-60">uma história<br />para sentir.</span>
      <strong className={cn('relative z-10 my-3 font-serif font-bold leading-[1.1] tracking-tight', hero ? 'text-lg sm:text-2xl' : 'text-xl sm:text-2xl')}>{book.title}</strong>
      <span className={cn('mx-auto my-auto font-serif leading-[0.6]', p.big ? '-rotate-[15deg] text-[110px]' : 'text-[80px]')} style={{ color: p.art }} aria-hidden>{p.glyph}</span>
      <small className="relative z-10 mt-auto truncate text-[7px] uppercase tracking-[0.12em]">{book.author || 'literatura & mundo'}</small>
    </div>
  )
}

function BookTile({ book, onOpen }: { book: Book; onOpen: () => void }) {
  const p = Math.round(ratio(book.currentPage, book.pages))
  const status = book.status === 'lendo' || book.status === 'pausado' ? `${BOOK_STATUS[book.status]} · ${p}%` : BOOK_STATUS[book.status]
  return (
    <div className="min-w-0">
      <button type="button" onClick={onOpen} className="w-full transition-transform duration-200 hover:-translate-y-1 hover:-rotate-2" aria-label={`Ver ${book.title}`}>
        <StoryCover book={book} />
      </button>
      <div className="mb-1 mt-4 flex items-start justify-between gap-1">
        <h3 className="line-clamp-2 text-[13px] font-bold leading-snug">{book.title}</h3>
        <button type="button" onClick={() => db.books.update(book.id, { favorite: !book.favorite })} aria-label={book.favorite ? `Tirar ${book.title} dos favoritos` : `Favoritar ${book.title}`} className={cn('shrink-0 pb-1', book.favorite ? 'text-cereja' : 'text-tinta/40 hover:text-cereja')}>
          <Heart size={16} className={book.favorite ? 'fill-cereja' : ''} />
        </button>
      </div>
      <p className="truncate text-xs text-tinta/55">{book.author}</p>
      <span className="mt-2.5 inline-flex rounded-full bg-lavanda-100 px-2.5 py-1 text-[10px] font-semibold">{status}</span>
    </div>
  )
}

export default function Reading() {
  const books = useBooks()
  const { yearlyBooksGoal } = useSettings()
  const [params, setParams] = useSearchParams()
  const [shelf, setShelf] = useState<Shelf>('todos')
  const [slot, setSlot] = useState<string | null>(null)
  const openId = params.get('livro')
  const open = books.find((b) => b.id === openId)

  const year = String(new Date().getFullYear())
  const readYear = useMemo(() => books.filter((b) => b.status === 'lido' && b.finishedAt?.startsWith(year)).length, [books, year])

  const list = books.filter((b) => shelf === 'todos' || (shelf === 'favoritos' ? b.favorite : b.status === shelf))
  const count = (s: Shelf) => books.filter((b) => s === 'todos' || (s === 'favoritos' ? b.favorite : b.status === s)).length
  const shelves: Shelf[] = ['todos', 'lendo', 'quero', 'pausado', 'lido', 'favoritos']
  const shelfLabel = (s: Shelf) => (s === 'todos' ? 'Todos' : s === 'favoritos' ? 'Favoritos' : BOOK_STATUS[s])
  const reading = books.filter((b) => b.status === 'lendo')
  const current = reading.find((b) => b.id === slot) ?? reading[0]
  const quotes = books.flatMap((b) => b.quotes.map((q) => ({ q, b })))

  return (
    <div className="space-y-6">
      {current && (() => {
        const pct = Math.round(ratio(current.currentPage, current.pages))
        return (
          <section className="relative flex items-start gap-5 overflow-hidden rounded-[1.75rem] border-2 border-ink bg-ink px-6 py-7 text-ink-fg sm:min-h-[300px] sm:items-center sm:gap-9 sm:px-10 sm:py-8">
            <button type="button" onClick={() => setParams({ livro: current.id })} className="w-[105px] shrink-0 -rotate-[5deg] self-center transition hover:rotate-0 sm:w-[143px]" aria-label={`Abrir ${current.title}`}>
              <StoryCover book={current} hero />
            </button>
            <div className="relative z-10 min-w-0 flex-1 sm:max-w-[420px]">
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-lavanda">Estou lendo</p>
              <h1 className="my-2 font-serif text-[29px] font-bold leading-tight tracking-tight sm:text-[44px]">{current.title}</h1>
              <p className="text-sm text-ink-fg/75">{current.author}</p>
              <div className="my-4 sm:my-6">
                <div className="h-2 overflow-hidden rounded-full bg-lavanda/20"><div className="h-full rounded-full bg-lavanda transition-[width] duration-500" style={{ width: `${pct}%` }} /></div>
                <p className="mt-2 flex justify-between text-[11px]"><span>Página {current.currentPage} de {current.pages}</span><b className="text-lavanda">{pct}%</b></p>
              </div>
              {reading.length > 1 && (
                <div className="mb-4 flex flex-wrap items-center gap-2">
                  <span className="text-[11px] text-ink-fg/60">Também abertos:</span>
                  {reading.filter((b) => b.id !== current.id).map((b) => (
                    <button key={b.id} type="button" onClick={() => setSlot(b.id)} className="rounded-full border border-ink-fg/30 px-3 py-1 text-[11px] font-semibold transition hover:border-lavanda" aria-label={`Trocar para ${b.title}`}>{b.title}</button>
                  ))}
                </div>
              )}
              <button type="button" onClick={() => setParams({ livro: current.id })} className="inline-flex items-center gap-2 rounded-xl border-[1.5px] border-ink bg-lavanda px-4 py-2.5 text-xs font-semibold text-ink transition hover:-translate-y-0.5">
                <BookOpen size={16} /> Continuar lendo <ArrowRight size={15} className="hidden sm:block" />
              </button>
            </div>
            <span className="pointer-events-none absolute bottom-[70px] right-11 hidden -rotate-[25deg] font-serif text-[300px] leading-[0.5] text-lavanda opacity-25 lg:block" aria-hidden>∿</span>
          </section>
        )
      })()}

      <div className="flex items-center justify-between gap-4 pt-2">
        <h2 className="font-serif text-xl font-bold tracking-tight sm:text-[22px]">Minha estante</h2>
        <span className="hidden text-sm text-tinta/55 sm:block">Histórias que moram em mim.</span>
      </div>
      <div className="flex items-start gap-3">
        <div className="-mx-4 flex min-w-0 flex-1 gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
          {shelves.map((s) => (
            <button key={s} type="button" onClick={() => setShelf(s)} className={cn('shrink-0 rounded-full border px-4 py-2 text-xs transition', shelf === s ? 'border-ink bg-lavanda' : 'border-transparent bg-lavanda-100 hover:bg-lavanda-200')}>
              {shelfLabel(s)} <span className="opacity-60">{count(s)}</span>
            </button>
          ))}
        </div>
        <Button size="sm" className="shrink-0" onClick={() => openForm('book')}><Plus size={14} /> Nova leitura</Button>
      </div>
      {list.length === 0 ? (
        <EmptyState title="Estante vazia por aqui" text="Que tal anotar aquele livro que te indicaram?" doodle={<BookDoodle size={44} />} action={<Button size="sm" onClick={() => openForm('book')}>Adicionar livro</Button>} />
      ) : (
        <div className="grid grid-cols-2 gap-x-5 gap-y-7 md:grid-cols-3 md:gap-x-7 xl:grid-cols-6 xl:gap-x-[22px]">
          {list.map((b) => <BookTile key={b.id} book={b} onOpen={() => setParams({ livro: b.id })} />)}
        </div>
      )}

      <div className="grid gap-6 pt-2 lg:grid-cols-[1.2fr_1fr]">
        <div className="min-w-0 rounded-[1.6rem] border-2 border-ink bg-quente p-6 shadow-pixel">
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-oliva">Meta de {year}</p>
          <h2 className="mt-2 font-serif text-[22px] font-bold tracking-tight">Mais páginas, mais mundos.</h2>
          <p className="my-5 font-serif text-5xl font-bold">{readYear}<span className="ml-1 mr-4 font-sans text-[15px] font-normal text-tinta/55">de {yearlyBooksGoal} livros</span>📚</p>
          <div className="h-2 overflow-hidden rounded-full bg-salvia-200"><div className="h-full rounded-full bg-salvia" style={{ width: `${ratio(readYear, yearlyBooksGoal)}%` }} /></div>
          <p className="mt-4 text-xs text-tinta/55">Não é uma corrida. É um encontro com você.</p>
        </div>
        <div className="min-w-0 rounded-[1.6rem] border-2 border-ink bg-quente p-6 shadow-pixel">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-serif text-[22px] font-bold tracking-tight">Citações guardadas</h2>
            <Quote size={22} />
          </div>
          {quotes.length === 0 ? (
            <p className="mt-4 text-sm text-tinta/55">Guarde trechos que mexeram com você no detalhe de cada livro.</p>
          ) : (
            <>
              <blockquote className="my-4 font-serif text-[23px] leading-normal text-cereja sm:text-[26px]">“{quotes[0].q}”</blockquote>
              <p className="text-xs text-tinta/55">Anotação de leitura · {quotes[0].b.title}</p>
              {quotes.slice(1, 4).map(({ q, b }, i) => (
                <figure key={i} className="mt-4 border-t border-[#e6e1e8] pt-3">
                  <blockquote className="text-sm italic leading-relaxed">“{q}”</blockquote>
                  <figcaption className="mt-1 text-[11px] text-tinta/55">— {b.title}</figcaption>
                </figure>
              ))}
            </>
          )}
        </div>
      </div>
      {open && <BookDetail key={open.id} book={open} onClose={() => setParams({})} />}
    </div>
  )
}
