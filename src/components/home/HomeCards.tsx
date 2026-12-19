import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight, BookOpen, Calendar, Cloud, CloudRain, ExternalLink,
  GraduationCap, Home as HomeIcon, KeyRound, Layers, ShoppingBag, Sun,
} from 'lucide-react'
import { useBooks, useIncome, useMoveNotes, useSettings, useStudyWeek, useVault } from '@/hooks/useData'
import { itemEmoji, useTrousseau } from '@/hooks/useTrousseau'
import { useWeather, weatherKind } from '@/hooks/useWeather'
import { daysBetween, fromISODate, today } from '@/utils/date'
import { money, ratio } from '@/utils/format'
import { cn } from '@/lib/cn'

/** Card padrão do projeto de referência: creme, borda de 2px em tinta e sombra deslocada. */
export const card = 'min-w-0 rounded-3xl border-2 border-ink bg-quente p-6 shadow-pixel'

function IconBtn({ children, label, onClick, to }: { children: ReactNode; label: string; onClick?: () => void; to?: string }) {
  const cls = 'grid h-9 w-9 shrink-0 place-items-center rounded-full border-2 border-ink bg-quente text-ink transition hover:bg-lavanda'
  if (to) return <Link to={to} className={cls} aria-label={label}>{children}</Link>
  return <button type="button" onClick={onClick} className={cls} aria-label={label}>{children}</button>
}

/** Barra fina com contorno em tinta. */
function Bar({ value, className }: { value: number; className?: string }) {
  return (
    <div className={cn('h-2 overflow-hidden rounded-full border border-ink bg-quente', className)} role="progressbar" aria-valuenow={Math.round(value)} aria-valuemin={0} aria-valuemax={100}>
      <div className="h-full rounded-full bg-ink transition-[width] duration-700" style={{ width: `${Math.min(100, Math.max(0, value))}%` }} />
    </div>
  )
}

/** Capa escura: "Olá, Gabi!", o convite, a data e o clima (sem ilustração, a pedido da Gabi). */
export function HeroCard() {
  const { name } = useSettings()
  return (
    <div className="flex flex-col gap-6 rounded-[2rem] border-2 border-ink bg-ink p-7 text-ink-fg sm:p-10 lg:flex-row lg:items-end lg:justify-between">
      <div className="min-w-0">
        <p className="text-xs uppercase tracking-[0.3em] text-lavanda">mova*</p>
        <h1 className="mt-3 font-serif text-5xl font-extrabold leading-none">Olá, {name}!</h1>
        <p className="mt-4 text-ink-fg/80">Que tal dar mais um passo em direção aos seus objetivos hoje?</p>
      </div>
      <DateWeather />
    </div>
  )
}

/** Data de hoje e o clima de Fortaleza. */
export function DateWeather() {
  const w = useWeather()
  const d = fromISODate(today())
  const date = d.toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' })
  const wd = d.toLocaleDateString('pt-BR', { weekday: 'long' }).replace('-feira', '')
  const weekday = wd.charAt(0).toUpperCase() + wd.slice(1)
  const kind = w ? weatherKind(w.code) : null
  const WIcon = kind === 'sol' ? Sun : kind === 'chuva' ? CloudRain : Cloud
  return (
    <div className="flex flex-wrap items-center gap-3 lg:flex-col lg:items-end">
      <span className="flex items-center gap-2 rounded-full border-2 border-ink-fg/80 px-4 py-2 text-sm font-medium text-ink-fg">
        <Calendar size={16} /> {date}
      </span>
      <span className="flex items-center gap-1.5 text-sm text-ink-fg/70">
        {weekday} {w && <><WIcon size={16} /> {w.temp}°C</>}
      </span>
    </div>
  )
}

/** Sair de casa: quanto já tem no cofre, a parcela do mês e se está no ritmo (a aba de Finanças foi removida). */
export function VaultCard() {
  const v = useVault()
  const moveDate = v.targetDate
  const inc = useIncome()
  const need = v.neededPerMonth
  const done = v.remaining <= 0 && v.target > 0
  const status = done ? { label: 'Meta batida', cls: 'bg-salvia' } : v.onTrack === null ? { label: 'Quanto guardar?', cls: 'bg-lavanda-100' } : v.onTrack ? { label: v.mode === 'valor' ? 'Parcela ✓' : 'No ritmo', cls: 'bg-salvia' } : v.mode === 'valor' ? { label: 'Guardar este mês', cls: 'bg-lavanda-100' } : { label: 'Fora do ritmo', cls: 'bg-[#F6D6DC] text-cereja' }
  const parcelLeft = need ? Math.max(0, need - Math.max(0, v.thisMonth)) : 0
  const r0 = (n: number) => money(Math.round(n)).replace(',00', '')
  return (
    <div className={card}>
      <div className="flex items-center justify-between">
        <h2 className="flex items-center gap-2 font-serif text-xl font-bold"><HomeIcon size={20} /> Sair de casa</h2>
        <IconBtn label="Abrir Sair de casa" to="/sair-de-casa"><ArrowRight size={16} /></IconBtn>
      </div>
      {moveDate && !done && (() => {
        // contagem regressiva até o dia da mudança (data do cofre)
        const days = Math.max(0, daysBetween(today(), moveDate))
        const when = fromISODate(moveDate).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' })
        return (
          <div className="mt-4 flex items-center justify-between gap-4 rounded-2xl border-2 border-ink bg-ink px-5 py-4 text-ink-fg">
            <div className="min-w-0">
              <p className="font-serif text-4xl font-bold leading-none text-lavanda sm:text-5xl">{days.toLocaleString('pt-BR')} <span className="text-2xl sm:text-3xl">{days === 1 ? 'dia' : 'dias'}</span></p>
              <p className="mt-1.5 text-sm text-ink-fg/75">para sair de casa · {when}</p>
            </div>
            <span className="text-4xl" aria-hidden>🔑</span>
          </div>
        )
      })()}
      <div className="mt-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.15em] text-tinta/60">No cofre</p>
          <p className="font-serif text-4xl font-bold">{money(v.saved)}</p>
          <p className="text-sm text-tinta/60">de {r0(v.target)} · {Math.round(v.progress)}%</p>
        </div>
        <span className={cn('rounded-full border-2 border-ink px-3 py-1 text-sm font-semibold', status.cls)}>{status.label}</span>
      </div>
      <Bar value={v.progress} className="mt-4 bg-nevoa" />
      <div className="mt-5 grid grid-cols-2 gap-3">
        <div className="rounded-2xl border-2 border-ink bg-lavanda-100 px-4 py-3">
          <p className="text-xs text-tinta/60">Guardar por mês</p>
          <p className="font-serif text-xl font-bold">{need !== null ? r0(need) : '—'}</p>
          <p className="text-xs text-tinta/55">{need !== null && v.targetDate ? `sai em ${new Date(`${v.targetDate}T12:00:00`).toLocaleDateString('pt-BR', { month: 'short', year: 'numeric' }).replace('.', '')} 🔑` : 'quanto consigo guardar?'}{need !== null && inc.total ? ` · ${Math.round((need / inc.total) * 100)}% da renda` : ''}</p>
        </div>
        <div className="rounded-2xl border-2 border-ink bg-salvia/50 px-4 py-3">
          <p className="text-xs text-tinta/60">Neste mês</p>
          <p className="font-serif text-xl font-bold">{r0(Math.max(0, v.thisMonth))}</p>
          <p className="text-xs text-tinta/55">{need ? (parcelLeft > 0 ? `faltam ${r0(parcelLeft)}` : 'parcela batida ✓') : 'guardado no mês'}</p>
        </div>
      </div>
    </div>
  )
}

/** Minha próxima casa: a casa favorita da pesquisa (Planejamento), com valor por mês e link do anúncio. */
export function HouseCard() {
  const v = useVault()
  const inc = useIncome()
  const notes = useMoveNotes().filter((n) => n.kind === 'casa' && n.status !== 'descartado')
  const fav = notes.filter((n) => n.status === 'favorito')
  const house = fav.find((n) => Math.abs((n.total ?? n.price ?? 0) - v.rent) < 1) ?? fav[0] ?? notes[0]
  const r0 = (n: number) => money(Math.round(n)).replace(',00', '')
  if (!house) return (
    <div className={cn(card, 'flex flex-col')}>
      <h2 className="flex items-center gap-2 font-serif text-xl font-bold"><KeyRound size={20} /> Minha próxima casa</h2>
      <div className="flex flex-1 flex-col items-center justify-center gap-2 py-6 text-center">
        <span className="text-4xl">🏡</span>
        <p className="text-sm text-tinta/65">Salve a casa que você gostou na pesquisa e marque como ♥ favorita.</p>
        <Link to="/sair-de-casa?aba=planejamento" className="text-sm font-semibold text-cereja hover:underline">Abrir Planejamento →</Link>
      </div>
    </div>
  )
  const monthly = house.total ?? house.price ?? 0
  const place = house.text.split('\n')[0]
  const need3x = monthly * 3
  return (
    <div className={cn(card, 'flex flex-col overflow-hidden p-0')}>
      {house.photos[0] ? (
        <img src={house.photos[0]} alt="" className="h-36 w-full border-b-2 border-ink object-cover" />
      ) : (
        <div className="relative grid h-36 place-items-center overflow-hidden border-b-2 border-ink bg-lavanda-100">
          <span className="absolute -left-6 -top-6 h-28 w-28 rounded-full bg-lavanda/60" />
          <span className="absolute -bottom-10 right-6 h-28 w-28 rounded-full bg-salvia/60" />
          <span className="relative text-6xl">🏡</span>
        </div>
      )}
      <div className="flex flex-1 flex-col p-6">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-[0.15em] text-tinta/55">Minha próxima casa {house.status === 'favorito' && '♥'}</p>
            <h2 className="mt-1 font-serif text-xl font-bold leading-snug">{house.title}</h2>
            {place && <p className="mt-0.5 truncate text-sm text-tinta/60">{place}</p>}
          </div>
          <IconBtn label="Abrir pesquisa de casas" to="/sair-de-casa?aba=planejamento"><ArrowRight size={16} /></IconBtn>
        </div>
        <p className="mt-4 font-serif text-3xl font-bold text-cereja">{r0(monthly)}<span className="font-sans text-sm font-normal text-tinta/55">/mês com tudo</span></p>
        <p className={cn('mt-1 text-xs', inc.total >= need3x ? 'text-oliva-600' : 'text-tinta/60')}>
          {inc.total >= need3x ? 'sua renda passa na regra de 3x ✓' : `regra de 3x: ${r0(need3x)} · faltam ${r0(need3x - inc.total)} (caução ou seguro-fiança resolvem)`}
        </p>
        {house.links[0] && (
          <a href={house.links[0]} target="_blank" rel="noreferrer" className="mt-auto inline-flex w-fit items-center gap-1.5 pt-4 text-sm font-semibold text-ink hover:underline">
            Ver anúncio <ExternalLink size={14} />
          </a>
        )}
      </div>
    </div>
  )
}

/** Enxoval: total guardado nas caixinhas e as próximas da fila (no estilo das caixinhas). */
export function TrousseauCard() {
  const t = useTrousseau()
  const r0 = (n: number) => money(Math.round(n)).replace(',00', '')
  const TINTS = ['#F6E3BE', '#D6E2F8', '#E6D8FA', '#F8D9CC', '#F6D6F2', '#F5D4DD']
  return (
    <div className={cn(card, 'flex flex-col')}>
      <div className="flex items-center justify-between">
        <h2 className="flex items-center gap-2 font-serif text-xl font-bold"><ShoppingBag size={20} /> Enxoval</h2>
        <IconBtn label="Abrir enxoval" to="/sair-de-casa?aba=enxoval"><ArrowRight size={16} /></IconBtn>
      </div>
      {t.rows.length === 0 && t.bought.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-2 py-6 text-center">
          <span className="text-4xl">🛍️</span>
          <p className="text-sm text-tinta/65">Crie caixinhas para o que você quer levar na mudança.</p>
          <Link to="/sair-de-casa?aba=enxoval" className="text-sm font-semibold text-cereja hover:underline">Criar caixinhas →</Link>
        </div>
      ) : (
        <>
          <p className="mt-4 text-xs font-semibold uppercase tracking-[0.15em] text-tinta/60">Total nas caixinhas</p>
          <p className="font-serif text-4xl font-bold">{money(t.totalSaved)}</p>
          <p className="text-sm text-tinta/60">de {r0(t.totalPrice)}{t.plan.allDone && t.totalNeed > 0 ? ` · tudo comprado até ${new Date(`${t.plan.lastMonth}-15`).toLocaleDateString('pt-BR', { month: 'short', year: 'numeric' }).replace('.', '')}` : ''}</p>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-ink/10"><div className="h-full rounded-full" style={{ width: `${t.progress}%`, background: '#820AD1' }} /></div>
          <ul className="mt-5 space-y-3">
            {t.rows.slice(0, 3).map((r, i) => (
              <li key={r.item.id} className="flex items-center gap-3">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl text-lg" style={{ background: TINTS[i % TINTS.length] }}>{itemEmoji(r.item.name)}</span>
                <span className="min-w-0 flex-1">
                  <span className="flex justify-between gap-2 text-sm"><span className="truncate font-medium">{r.item.name}</span><span className="shrink-0 tabular-nums text-tinta/60">{r0(r.saved)}</span></span>
                  <span className="mt-1 block h-1 overflow-hidden rounded-full bg-ink/10"><span className="block h-full rounded-full" style={{ width: `${r.progress}%`, background: r.ready ? '#376139' : '#820AD1' }} /></span>
                </span>
              </li>
            ))}
          </ul>
          {t.rows.length > 3 && <Link to="/sair-de-casa?aba=enxoval" className="mt-auto pt-4 text-sm font-semibold hover:underline">+ {t.rows.length - 3} {t.rows.length - 3 === 1 ? 'caixinha' : 'caixinhas'} →</Link>}
        </>
      )}
    </div>
  )
}

/** Em andamento: Estudos e Leitura (Sair de casa tem o card próprio acima). */
export function InProgress() {
  const study = useStudyWeek()
  const book = useBooks().find((b) => b.status === 'lendo')
  const items = [
    { label: 'Estudos', icon: GraduationCap, value: study.progress, to: '/estudos' },
    { label: 'Leitura', icon: BookOpen, value: book ? ratio(book.currentPage, book.pages) : 0, to: '/leitura' },
  ]
  return (
    <section>
      <h2 className="mb-3 flex items-center gap-2 font-serif text-xl font-bold"><Layers size={18} /> Em andamento</h2>
      <div className="grid gap-4">
        {items.map(({ label, icon: I, value, to }) => (
          <Link key={label} to={to} className="group flex items-center gap-4 rounded-3xl border-2 border-ink bg-quente px-5 py-4 shadow-pixel transition hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-lift">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-lavanda-100"><I size={20} /></span>
            <span className="min-w-0 flex-1">
              <span className="flex items-baseline justify-between gap-3">
                <span className="font-serif text-lg font-bold">{label}</span>
                <span className="text-sm font-semibold tabular-nums text-tinta/60">{Math.round(value)}%</span>
              </span>
              <Bar value={value} className="mt-2 bg-nevoa" />
            </span>
            <ArrowRight size={16} className="shrink-0 text-tinta/40 transition group-hover:text-ink" />
          </Link>
        ))}
      </div>
    </section>
  )
}
