import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight, ArrowUpRight, BookOpen, Cloud, CloudRain, GraduationCap, Home as HomeIcon,
  KeyRound, Linkedin, MapPin, Sparkles, Sun, Undo2,
} from 'lucide-react'
import { useBooks, useDegrees, useIncome, useMoveNotes, useSettings, useStudyWeek, useVault } from '@/hooks/useData'
import { itemEmoji, useTrousseau } from '@/hooks/useTrousseau'
import { useWeather, weatherKind } from '@/hooks/useWeather'
import { linkedinStore } from '@/store/db'
import { useStore } from '@/store/createStore'
import { logLinkedInPost, postingAdvice, undoLinkedInPost } from '@/components/integrations/linkedin'
import { HouseArt, Petals } from '@/components/ui/Petals'
import { daysBetween, fromISODate, today } from '@/utils/date'
import { money, ratio } from '@/utils/format'
import { cn } from '@/lib/cn'

/** Card do projeto de referência: creme, borda de 2px em tinta, sombra deslocada e um leve "levantar" no hover. */
export const card = 'min-w-0 rounded-[1.6rem] border-2 border-ink bg-quente p-[22px] shadow-pixel transition duration-200 hover:-translate-y-0.5'

const r0 = (n: number) => money(Math.round(n)).replace(',00', '')
const monthShort = (iso: string) => fromISODate(iso).toLocaleDateString('pt-BR', { month: 'short', year: '2-digit' }).replace('.', '').replace(' de ', '/')

/** Cabeçalho dos cards: ícone num quadradinho pastel, título e o que vier à direita. */
function Heading({ icon, tint, title, right, className }: { icon: ReactNode; tint: string; title: string; right?: ReactNode; className?: string }) {
  return (
    <div className={cn('flex min-w-0 items-center gap-2.5', className)}>
      <span className={cn('grid h-8 w-8 shrink-0 place-items-center rounded-[10px] border border-ink text-base', tint)}>{icon}</span>
      <h2 className="truncate font-sans text-[15px] font-bold tracking-tight">{title}</h2>
      {right && <span className="ml-auto shrink-0">{right}</span>}
    </div>
  )
}

function Chip({ children, className }: { children: ReactNode; className?: string }) {
  return <span className={cn('inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-lavanda-200 px-2.5 py-1 text-[11px] font-semibold', className)}>{children}</span>
}

function Corner({ to, label }: { to: string; label: string }) {
  return <Link to={to} aria-label={label} className="grid h-8 w-8 place-items-center rounded-full transition hover:bg-lavanda-100"><ArrowUpRight size={18} /></Link>
}

/** Barra fina: lavanda, ou sálvia (verde). */
function Bar({ value, green, className }: { value: number; green?: boolean; className?: string }) {
  return (
    <div className={cn('h-2 w-full overflow-hidden rounded-full', green ? 'bg-salvia-200' : 'bg-lavanda-100', className)} role="progressbar" aria-valuenow={Math.round(value)} aria-valuemin={0} aria-valuemax={100}>
      <div className={cn('h-full rounded-full transition-[width] duration-500', green ? 'bg-salvia' : 'bg-lavanda')} style={{ width: `${Math.min(100, Math.max(0, value))}%` }} />
    </div>
  )
}

/** Link do rodapé do card, separado por uma linha. */
function BottomLink({ to, href, children }: { to?: string; href?: string; children: ReactNode }) {
  const cls = 'mt-auto flex items-center justify-between border-t border-[#e6e1e8] pt-4 text-[13px] font-semibold hover:text-cereja'
  return (
    <div className="mt-5 flex flex-1 flex-col">
      {href ? <a href={href} target="_blank" rel="noreferrer" className={cls}>{children}<ArrowUpRight size={17} /></a> : <Link to={to ?? '/'} className={cls}>{children}<ArrowRight size={17} /></Link>}
    </div>
  )
}

/** Capa escura: "Olá, Gabi!", o convite, a data e o clima de Fortaleza. */
export function HeroCard() {
  const { name } = useSettings()
  return (
    <section className="relative flex flex-col gap-5 overflow-hidden rounded-[1.75rem] border-2 border-ink bg-ink px-6 py-7 text-ink-fg sm:flex-row sm:items-center sm:justify-between sm:px-9 sm:py-9">
      <div className="relative z-10 min-w-0">
        <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-lavanda">Bom ter você por aqui</p>
        <h1 className="mt-2 font-serif text-4xl font-bold tracking-tight sm:text-5xl">Olá, {name}!</h1>
        <p className="mt-3 max-w-md text-sm leading-relaxed text-ink-fg/75">Que tal dar mais um passo em direção aos seus objetivos hoje?</p>
      </div>
      <Petals className="pointer-events-none absolute -bottom-20 right-6 h-32 w-32 rotate-[15deg] text-lavanda opacity-[0.17] sm:-bottom-24 sm:right-[19rem] sm:h-40 sm:w-40" />
      <DateWeather />
    </section>
  )
}

/** Data de hoje e o clima de Fortaleza. */
export function DateWeather() {
  const w = useWeather()
  const d = fromISODate(today())
  const label = d.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }).replace('-feira', '')
  const kind = w ? weatherKind(w.code) : null
  const WIcon = kind === 'sol' ? Sun : kind === 'chuva' ? CloudRain : Cloud
  const mood = kind === 'sol' ? 'Sol e boas possibilidades' : kind === 'chuva' ? 'Dia de chuva, vai com calma' : 'Céu com nuvens'
  return (
    <div className="relative z-10 shrink-0 sm:min-w-[230px] sm:border-l sm:border-ink-fg/20 sm:pl-9">
      <p className="text-[10px] font-semibold uppercase tracking-[0.15em] text-lavanda">{label}</p>
      <div className="mt-3 flex items-center gap-3">
        {w && <><WIcon size={24} className="text-px-gold-soft" /><strong className="font-serif text-3xl">{w.temp}°</strong></>}
        <span className="text-xs text-ink-fg/80">Fortaleza, CE{w && <small className="mt-0.5 block text-[10px] text-ink-fg/55">{mood}</small>}</span>
      </div>
    </div>
  )
}

/** Título de seção da Início. */
export function SectionTitle({ title, aside }: { title: string; aside?: string }) {
  return (
    <div className="flex items-center justify-between gap-4 pt-2">
      <h2 className="font-serif text-xl font-bold tracking-tight sm:text-[22px]">{title}</h2>
      {aside && <span className="hidden text-sm text-tinta/55 sm:block">{aside}</span>}
    </div>
  )
}

/** Sair de casa: contagem até a mudança, o cofre, a parcela do mês. */
export function VaultCard() {
  const v = useVault()
  const moveDate = v.targetDate
  const need = v.neededPerMonth
  const done = v.remaining <= 0 && v.target > 0
  const parcelLeft = need ? Math.max(0, need - Math.max(0, v.thisMonth)) : 0
  const days = moveDate ? Math.max(0, daysBetween(today(), moveDate)) : null
  return (
    <div className={cn(card, 'flex flex-col')}>
      <Heading icon={<KeyRound size={16} />} tint="bg-lavanda-200" title="Sair de casa" right={<Corner to="/financeiro" label="Abrir Sair de casa" />} />
      <div className="mt-4 flex items-center justify-between gap-3 rounded-[19px] bg-ink px-5 py-5 text-ink-fg">
        <div className="min-w-0">
          <p className="text-[9px] font-bold uppercase tracking-[0.16em] text-lavanda">Meu próximo capítulo</p>
          {done ? (
            <p className="my-1 font-serif text-4xl font-bold text-lavanda">Meta batida!</p>
          ) : days !== null ? (
            <p className="my-1 font-serif text-6xl font-bold leading-[1.1] tracking-tighter text-lavanda sm:text-[66px]">{days.toLocaleString('pt-BR')}<span className="ml-2 font-sans text-base tracking-normal">{days === 1 ? 'dia' : 'dias'}</span></p>
          ) : (
            <p className="my-1 font-serif text-3xl font-bold text-lavanda">Sem data ainda</p>
          )}
          <p className="text-xs">{done ? 'é só escolher o dia 🔑' : 'para sair de casa 🔑'}</p>
          {moveDate && !done && <p className="mt-2 text-[11px] text-lavanda-200">{fromISODate(moveDate).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' })}</p>}
        </div>
        <Petals className="h-14 w-14 shrink-0 rotate-12 text-lavanda sm:h-16 sm:w-16" />
      </div>
      <div className="mb-2 mt-5 flex items-center justify-between text-xs">
        <span>No meu cofre</span>
        <Chip>{Math.round(v.progress)}%</Chip>
      </div>
      <p className="mb-3 flex flex-wrap items-baseline gap-2">
        <strong className="font-serif text-[27px] font-bold tracking-tight">{money(v.saved)}</strong>
        <span className="text-xs text-tinta/55">de {r0(v.target)}</span>
      </p>
      <Bar value={v.progress} />
      <div className="mb-3 mt-4 flex items-center justify-between text-xs">
        <span>Guardar por mês{need !== null && moveDate ? <span className="text-tinta/55"> · sai em {monthShort(moveDate)}</span> : ''}</span>
        <b className="text-[13px]">{need !== null ? r0(need) : '—'}</b>
      </div>
      {need ? (
        parcelLeft > 0 ? (
          <p className="flex items-center gap-2 rounded-[10px] bg-lavanda-100 px-3 py-2.5 text-[11px]">💜 Neste mês {r0(Math.max(0, v.thisMonth))} · faltam <b>{r0(parcelLeft)}</b></p>
        ) : (
          <p className="flex items-center gap-2 rounded-[10px] bg-salvia-200 px-3 py-2.5 text-[11px] text-oliva">✓ Neste mês {r0(Math.max(0, v.thisMonth))} · parcela batida!</p>
        )
      ) : (
        <p className="rounded-[10px] bg-px-gold-soft px-3 py-2.5 text-[11px]">Escolha quanto guardar por mês no Financeiro.</p>
      )}
      <BottomLink to="/financeiro">Meu plano de liberdade</BottomLink>
    </div>
  )
}

/** Minha próxima casa: a casa favorita da pesquisa (Planejamento), com o valor por mês e a regra de 3x. */
export function HouseCard() {
  const v = useVault()
  const inc = useIncome(v.targetDate?.slice(0, 7))
  const notes = useMoveNotes().filter((n) => n.kind === 'casa' && n.status !== 'descartado')
  const fav = notes.filter((n) => n.status === 'favorito')
  const house = fav.find((n) => Math.abs((n.total ?? n.price ?? 0) - v.rent) < 1) ?? fav[0] ?? notes[0]
  const homeIcon = <HomeIcon size={16} />
  if (!house) return (
    <div className={cn(card, 'flex flex-col')}>
      <Heading icon={homeIcon} tint="bg-salvia-200" title="Minha próxima casa" right={<Chip>no radar</Chip>} />
      <HouseArt className="mx-auto mt-2 h-36 w-full" />
      <h3 className="font-serif text-lg font-bold">Um cantinho para chamar de meu.</h3>
      <p className="mt-2 text-sm text-tinta/60">Salve a casa que você gostou na pesquisa e marque como ♥ favorita.</p>
      <BottomLink to="/financeiro?aba=planejamento">Abrir Planejamento</BottomLink>
    </div>
  )
  const monthly = house.total ?? house.price ?? 0
  const place = house.text.split('\n')[0]
  const need3x = monthly * 3
  const passes = inc.total >= need3x
  return (
    <div className={cn(card, 'flex flex-col')}>
      <Heading icon={homeIcon} tint="bg-salvia-200" title="Minha próxima casa" right={<Chip>{house.status === 'favorito' ? '♥ no radar' : 'no radar'}</Chip>} />
      {house.photos[0] ? (
        <img src={house.photos[0]} alt="" className="mb-2 mt-4 h-36 w-full rounded-2xl border-2 border-ink object-cover sm:h-[139px]" />
      ) : (
        <HouseArt className="mx-auto mb-1 mt-1 h-44 w-full sm:h-[139px]" />
      )}
      <h3 className="font-serif text-lg font-bold tracking-tight sm:text-[18px]">Um cantinho para chamar de meu.</h3>
      <p className="my-2 text-[13px] leading-snug">{house.title}</p>
      {place && <p className="flex items-center gap-1 text-[11px] text-tinta/55"><MapPin size={12} className="shrink-0" /><span className="truncate">{place}</span></p>}
      <div className="my-3.5 flex items-center justify-between">
        <strong className="font-serif text-[27px] tracking-tight text-cereja">{r0(monthly)}<span className="font-sans text-xs tracking-normal">/mês</span></strong>
        <span className="text-[11px] text-tinta/55">com tudo ♡</span>
      </div>
      <div className="flex items-start gap-2 rounded-xl border border-cereja/10 bg-px-gold-soft px-3 py-3 text-[11px] leading-relaxed">
        <span>💡</span>
        {passes ? (
          <p>Sua renda passa na regra de 3x ✓<small className="block text-[11px] text-tinta/55">{r0(inc.total)} de renda contra {r0(need3x)} pedidos.</small></p>
        ) : (
          <p>Regra de 3x: {r0(need3x)} · faltam {r0(need3x - inc.total)}<small className="block text-[11px] text-tinta/55">Caução ou seguro-fiança resolvem.</small></p>
        )}
      </div>
      {house.links[0] ? <BottomLink href={house.links[0]}>Ver anúncio</BottomLink> : <BottomLink to="/financeiro?aba=planejamento">Ver pesquisa</BottomLink>}
    </div>
  )
}

/** Enxoval: total guardado nas caixinhas e as próximas da fila. */
export function TrousseauCard() {
  const t = useTrousseau()
  const TINTS = ['bg-lavanda-100', 'bg-salvia-200', 'bg-px-gold-soft']
  const more = t.rows.length - 3
  return (
    <div className={cn(card, 'flex h-full flex-col')}>
      <Heading icon="🛍️" tint="bg-px-gold-soft" title="Enxoval" right={<Corner to="/financeiro?aba=enxoval" label="Abrir enxoval" />} />
      <p className="mt-1 pl-[42px] text-xs text-tinta/55">Aos pouquinhos, vai virando lar.</p>
      {t.rows.length === 0 && t.bought.length === 0 ? (
        <>
          <div className="flex flex-1 flex-col items-center justify-center gap-2 py-6 text-center">
            <span className="text-4xl">🛍️</span>
            <p className="text-sm text-tinta/65">Crie caixinhas para o que você quer levar na mudança.</p>
          </div>
          <BottomLink to="/financeiro?aba=enxoval">Criar caixinhas</BottomLink>
        </>
      ) : (
        <>
          <div className="mb-4 mt-5 flex flex-col gap-1">
            <span className="text-xs">Total nas caixinhas</span>
            <strong className="font-serif text-[32px] font-bold tracking-tight text-cereja">{money(t.totalSaved)}</strong>
            <small className="text-[11px] text-tinta/55">de {money(t.totalPrice)}{t.plan.allDone && t.totalNeed > 0 ? ` · tudo comprado até ${monthShort(`${t.plan.lastMonth}-15`)}` : ''}</small>
          </div>
          <Bar value={t.progress} green />
          <ul className="mb-1 mt-3 md:grid md:grid-cols-3 md:gap-5 xl:block">
            {t.rows.slice(0, 3).map((r, i) => (
              <li key={r.item.id} className="flex items-center gap-2.5 border-b border-[#e6e1e8] py-3 last:border-0 md:border-0 xl:border-b xl:last:border-0">
                <span className={cn('grid h-10 w-10 shrink-0 place-items-center rounded-xl text-xl', TINTS[i % 3])}>{itemEmoji(r.item.name)}</span>
                <div className="min-w-0 flex-1">
                  <div className="mb-1.5 flex items-center justify-between gap-2 text-xs">
                    <b className="truncate">{r.item.name}</b>
                    <strong className="shrink-0 tabular-nums text-cereja">{r0(r.saved)}</strong>
                  </div>
                  <Bar value={r.progress} green={r.ready} className="h-[5px]" />
                  <small className="mt-1 block text-[10px] text-tinta/55">de {r0(r.item.price)}{r.ready ? ' · pronta ✓' : r.doneAt ? ` · pago em ${monthShort(`${r.doneAt}-15`)}` : ''}</small>
                </div>
              </li>
            ))}
          </ul>
          <BottomLink to="/financeiro?aba=enxoval">{more > 0 ? `Todas as caixinhas (+${more})` : 'Todas as caixinhas'}</BottomLink>
        </>
      )}
    </div>
  )
}

/** LinkedIn na Início: o perfil e a análise de quando postar (sem contar posts). */
export function LinkedInCard() {
  const d = useStore(linkedinStore)
  const advice = postingAdvice(d.posts)
  const postedToday = d.posts.includes(today())
  const handle = d.profileUrl?.replace(/^https:\/\/www\.linkedin\.com\/(in|company)\//, '').replace(/\/$/, '')
  return (
    <div className={cn(card, 'flex flex-col')}>
      <Heading icon={<Linkedin size={16} />} tint="bg-lavanda-200" title="Seu futuro também é profissional." right={<Chip className="bg-lavanda-100">LinkedIn</Chip>} className="mb-5 [&_h2]:whitespace-normal" />
      <div className="grid gap-5 sm:grid-cols-2">
        <div className="min-w-0">
          {d.profileUrl ? (
            <>
              <p className="truncate text-[15px] font-semibold">{d.name ?? handle}</p>
              {d.headline && <p className="mt-1 line-clamp-2 text-xs text-tinta/60">{d.headline}</p>}
              <p className="mt-3 text-xs text-tinta/70">
                <b className="font-serif text-lg">{d.followers?.toLocaleString('pt-BR') ?? '—'}</b> seguidores · <b className="font-serif text-lg">{d.connections?.toLocaleString('pt-BR') ?? '—'}</b> conexões
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <button type="button" onClick={logLinkedInPost} className="inline-flex items-center rounded-xl border-[1.5px] border-ink px-3 py-2 text-xs font-semibold transition hover:-translate-y-0.5 hover:shadow-pixel-sm">Publiquei hoje</button>
                <a href={d.profileUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs font-semibold hover:text-cereja">Abrir perfil <ArrowUpRight size={14} /></a>
                {postedToday && <button type="button" onClick={undoLinkedInPost} className="inline-flex items-center gap-1 text-xs text-tinta/55 hover:text-ink"><Undo2 size={12} /> desfazer</button>}
              </div>
            </>
          ) : (
            <>
              <p className="text-[15px] font-semibold">Faça sua trajetória ser vista.</p>
              <p className="mt-1.5 text-xs leading-relaxed text-tinta/60">Conecte seu perfil para acompanhar seus números e saber o melhor dia para postar.</p>
              <Link to="/perfil?secao=conexoes" className="mt-4 inline-flex items-center rounded-xl border-[1.5px] border-ink px-3 py-2 text-xs font-semibold transition hover:-translate-y-0.5 hover:shadow-pixel-sm">Conectar meu perfil</Link>
            </>
          )}
        </div>
        <div className="min-w-0 border-t border-[#e6e1e8] pt-4 sm:border-l sm:border-t-0 sm:pl-6 sm:pt-0">
          <p className="text-[9px] font-bold uppercase tracking-[0.16em] text-tinta/55">Seu próximo post</p>
          <p className="mt-2.5 font-serif text-xl font-bold">{advice.when} <span className="font-sans text-xs font-semibold text-tinta/55">· 8h–10h</span></p>
          <p className="mt-1.5 text-xs leading-relaxed text-tinta/75">{advice.reason}</p>
          {advice.rhythm && <p className="mt-2 text-[11px] text-cereja">{advice.rhythm}</p>}
        </div>
      </div>
    </div>
  )
}

/** Em andamento: a graduação (semana de estudos) e o livro aberto. */
export function InProgress() {
  const study = useStudyWeek()
  const degree = useDegrees().find((x) => !x.done)
  const book = useBooks().find((b) => b.status === 'lendo')
  const items = [
    { label: 'Estudos', sub: degree ? `${degree.name} · ${degree.institution}` : 'semana de estudos', icon: GraduationCap, value: study.progress, to: '/estudos', green: false },
    { label: 'Leitura', sub: book ? `${book.title} · ${book.author}` : 'nenhum livro aberto', icon: BookOpen, value: book ? ratio(book.currentPage, book.pages) : 0, to: '/leitura', green: true },
  ]
  return (
    <div className={cn(card, 'flex flex-col')}>
      <Heading icon={<Sparkles size={16} />} tint="bg-salvia-200" title="Em andamento" className="mb-2" />
      {items.map(({ label, sub, icon: I, value, to, green }, i) => (
        <Link key={label} to={to} className={cn('group flex items-center gap-3 py-3.5', i > 0 && 'border-t border-[#e6e1e8]')}>
          <I size={20} className="shrink-0 text-tinta/50" />
          <div className="min-w-0 flex-1">
            <b className="block text-[13px]">{label}</b>
            <small className="mb-2 mt-1 block truncate text-[11px] text-tinta/55">{sub}</small>
            <Bar value={value} green={green} className="h-[5px]" />
          </div>
          <strong className="font-serif text-sm tabular-nums">{Math.round(value)}%</strong>
          <ArrowUpRight size={17} className="shrink-0 text-tinta/40 transition group-hover:text-ink" />
        </Link>
      ))}
    </div>
  )
}

/** Recadinho do fim da Início. */
export function DailyNote() {
  return (
    <div className="flex items-center justify-center gap-3 py-4 sm:gap-5">
      <Petals className="h-7 w-7 shrink-0 rotate-12 text-lavanda" />
      <p className="text-center text-xs leading-relaxed text-tinta/55">Você não precisa ter tudo resolvido.<br /><strong className="font-medium text-ink">Só precisa continuar se movendo.</strong></p>
      <span className="text-2xl text-cereja" aria-hidden>♡</span>
    </div>
  )
}

/** Rodapé da Início. */
export function HomeFooter() {
  return (
    <footer className="flex items-center justify-between gap-3 border-t border-[#e6e1e8] pt-5 text-[11px] text-tinta/55">
      <span className="font-serif text-2xl font-extrabold tracking-tight text-ink">mova<span className="text-lavanda">*</span></span>
      <p className="hidden sm:block">Pequenos passos. Grandes recomeços.</p>
      <span className="flex items-center gap-2">feito para o seu próximo capítulo <Petals className="h-4 w-4 text-lavanda" /></span>
    </footer>
  )
}
