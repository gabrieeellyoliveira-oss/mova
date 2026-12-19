import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Heart, Plus } from 'lucide-react'
import type { Book, BookStatus } from '@/types'
import { BOOK_STATUS } from '@/data/constants'
import { useBooks, useSettings } from '@/hooks/useData'
import { ratio } from '@/utils/format'
import { MONTHS_SHORT } from '@/utils/date'
import { openForm } from '@/hooks/useQuickAdd'
import { Button } from '@/components/ui/Button'
import { Chip } from '@/components/ui/Chip'
import { Card, CardHeader } from '@/components/ui/Card'
import { Progress } from '@/components/ui/Progress'
import { EmptyState, StarRating } from '@/components/ui/Misc'
import { BookCover } from '@/components/books/BookCover'
import { BookDetail } from '@/components/books/BookDetail'
import { BookDoodle } from '@/components/doodles/Doodles'

type Shelf = BookStatus | 'favoritos' | 'todos'

function BookTile({ book, onOpen }: { book: Book; onOpen: () => void }) {
  const p = ratio(book.currentPage, book.pages)
  return (
    <button onClick={onOpen} className="group self-start text-left">
      <div className="relative transition-transform duration-300 group-hover:-translate-y-1.5 group-hover:-rotate-1">
        <BookCover book={book} />
        {book.favorite && <Heart size={18} className="absolute right-2 top-2 fill-rosa text-rosa drop-shadow" />}
      </div>
      <p className="mt-3 line-clamp-2 text-sm font-bold leading-snug text-vinho">{book.title}</p>
      <p className="truncate text-xs text-vinho/55">{book.author}</p>
      {book.status === 'lendo' || book.status === 'pausado' ? (
        <div className="mt-1.5 flex items-center gap-2"><Progress value={p} height={5} className="flex-1" /><span className="text-[11px] font-bold text-cereja">{Math.round(p)}%</span></div>
      ) : book.status === 'lido' && book.rating ? (
        <div className="mt-1"><StarRating value={book.rating} size={12} /></div>
      ) : null}
    </button>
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
  const stats = useMemo(() => {
    const readYear = books.filter((b) => b.status === 'lido' && b.finishedAt?.startsWith(year))
    const pages = books.reduce((a, b) => a + (b.startedAt?.startsWith(year) || b.finishedAt?.startsWith(year) ? b.currentPage : 0), 0)
    const monthsElapsed = new Date().getMonth() + 1
    const perMonth = MONTHS_SHORT.slice(0, monthsElapsed).map((m, i) => ({ m, n: readYear.filter((b) => Number(b.finishedAt!.slice(5, 7)) === i + 1).length }))
    return { readYear: readYear.length, pages, avg: readYear.length / monthsElapsed, perMonth }
  }, [books, year])

  const list = books.filter((b) => shelf === 'todos' || (shelf === 'favoritos' ? b.favorite : b.status === shelf))
  const count = (s: Shelf) => books.filter((b) => s === 'todos' || (s === 'favoritos' ? b.favorite : b.status === s)).length
  const shelves: Shelf[] = ['todos', 'lendo', 'quero', 'pausado', 'lido', 'favoritos']
  const shelfLabel = (s: Shelf) => (s === 'todos' ? 'Todos' : s === 'favoritos' ? 'Favoritos' : BOOK_STATUS[s])
  const reading = books.filter((b) => b.status === 'lendo')
  const current = reading.find((b) => b.id === slot) ?? reading[0]
  const maxMonth = Math.max(1, ...stats.perMonth.map((x) => x.n))

  return (
    <div className="space-y-8">
      {current && (
        <section className="flex flex-col gap-6 rounded-[2rem] border-2 border-ink bg-ink p-6 text-ink-fg sm:flex-row sm:items-center sm:p-8">
          <button onClick={() => setParams({ livro: current.id })} className="w-28 shrink-0 self-start rounded-md border-2 border-ink-fg/20 p-1 transition hover:border-lavanda sm:w-32" aria-label={`Abrir ${current.title}`}>
            <BookCover book={current} small />
          </button>
          <div className="min-w-0 flex-1">
            <p className="text-xs uppercase tracking-[0.3em] text-lavanda">estou lendo</p>
            <p className="mt-2 font-serif text-3xl font-bold leading-tight sm:text-4xl">{current.title}</p>
            <p className="mt-1 text-ink-fg/70">{current.author}</p>
            <div className="mt-4 flex max-w-lg items-center gap-3">
              <Progress value={ratio(current.currentPage, current.pages)} color="#C3AEEC" track="rgba(246,241,231,0.14)" height={8} className="flex-1" />
              <span className="text-sm font-semibold">{Math.round(ratio(current.currentPage, current.pages))}%</span>
            </div>
            <p className="mt-1 text-sm text-ink-fg/70">Página {current.currentPage} de {current.pages}</p>
            {reading.length > 1 && (
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <span className="text-xs text-ink-fg/60">Também abertos:</span>
                {reading.filter((b) => b.id !== current.id).map((b) => (
                  <button key={b.id} onClick={() => setSlot(b.id)} className="rounded-full border-2 border-ink-fg/30 px-3 py-1 text-xs font-semibold transition hover:border-lavanda" aria-label={`Trocar para ${b.title}`}>{b.title}</button>
                ))}
              </div>
            )}
          </div>
          <div className="flex shrink-0 flex-wrap gap-2 sm:flex-col sm:items-end">
            <button onClick={() => setParams({ livro: current.id })} className="inline-flex h-11 items-center gap-1.5 rounded-full bg-lavanda px-5 font-semibold text-ink transition hover:brightness-105">Continuar lendo</button>
          </div>
        </section>
      )}
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <section className="min-w-0">
          <div className="mb-6 flex items-start gap-3">
            <div className="-mx-4 flex min-w-0 flex-1 gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
              {shelves.map((s) => (
                <Chip key={s} active={shelf === s} onClick={() => setShelf(s)}>{shelfLabel(s)} <span className="opacity-60">{count(s)}</span></Chip>
              ))}
            </div>
            <Button size="sm" className="shrink-0" onClick={() => openForm('book')}><Plus size={14} /> Nova leitura</Button>
          </div>
          {list.length === 0 ? (
            <EmptyState title="Estante vazia por aqui" text="Que tal anotar aquele livro que te indicaram?" doodle={<BookDoodle size={44} />} action={<Button size="sm" onClick={() => openForm('book')}>Adicionar livro</Button>} />
          ) : (
            <div className="relative grid grid-cols-2 gap-x-5 gap-y-8 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5">
              {list.map((b) => <BookTile key={b.id} book={b} onOpen={() => setParams({ livro: b.id })} />)}
            </div>
          )}
        </section>
        <aside className="space-y-6">
          <Card>
            <CardHeader title={`Meta de ${year}`} subtitle={`${stats.readYear} de ${yearlyBooksGoal} livros`} />
            <Progress value={ratio(stats.readYear, yearlyBooksGoal)} height={10} color="#376139" />
            <div className="mt-5 flex h-24 items-end gap-1">
              {stats.perMonth.map((x) => (
                <div key={x.m} className="flex flex-1 flex-col items-center gap-1">
                  <div className="w-full rounded-md bg-queimado" style={{ height: `${(x.n / maxMonth) * 64 + 4}px`, opacity: x.n ? 1 : 0.2 }} title={`${x.n} livro(s)`} />
                  <span className="text-[9px] font-bold uppercase text-vinho/50">{x.m[0]}</span>
                </div>
              ))}
            </div>
          </Card>
          <Card tone="rosa">
            <CardHeader title="Citações guardadas" />
            {books.flatMap((b) => b.quotes.map((q) => ({ q, b }))).slice(0, 4).map(({ q, b }, i) => (
              <figure key={i} className="mb-3 last:mb-0">
                <blockquote className="text-[15px] italic leading-relaxed">“{q}”</blockquote>
                <figcaption className="text-xs opacity-70">— {b.title}</figcaption>
              </figure>
            ))}
          </Card>
        </aside>
      </div>
      {open && <BookDetail key={open.id} book={open} onClose={() => setParams({})} />}
    </div>
  )
}
