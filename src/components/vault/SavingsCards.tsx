import { useState, type ReactNode } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Home as HomeIcon, Maximize2, Pencil, PiggyBank, Plus, ShoppingBag } from 'lucide-react'
import { vaultSettingsStore } from '@/store/db'
import { SAVE_CAP, useVault } from '@/hooks/useData'
import { itemEmoji, useTrousseau } from '@/hooks/useTrousseau'
import { money, moneyInput, parseMoney } from '@/utils/format'
import { cn } from '@/lib/cn'

const r0 = (n: number) => money(Math.round(n * 100) / 100).replace(',00', '')
const monthTiny = (k?: string | null) => { if (!k) return '—'; const [y, m] = k.split('-').map(Number); return new Date(y, m - 1, 1).toLocaleDateString('pt-BR', { month: 'short', year: '2-digit' }).replace('. de ', '/').replace('.', '') }
/** Cores pastel da referência da Gabi (âmbar, azul, lilás, pêssego, rosa, rosé). */
const COLORS = ['#F2CF95', '#A9C4F0', '#C9A8F2', '#F0B39A', '#EDAEE6', '#EBA7BA']

function MoneyCard({ color, icon, label, value, caption, onOpen, extra, wide }: { color: string; icon: ReactNode; label: string; value: string; caption: ReactNode; onOpen?: () => void; extra?: ReactNode; wide?: boolean }) {
  return (
    <div onClick={(e) => { if (onOpen && window.innerWidth < 640 && !(e.target as HTMLElement).closest('button,input')) onOpen() }}
      className={cn('flex min-h-[132px] min-w-0 flex-col rounded-[1.5rem] p-4 text-ink sm:min-h-[168px] sm:rounded-[1.75rem] sm:p-5', wide && 'col-span-2 sm:col-span-1', onOpen && 'cursor-pointer sm:cursor-auto')} style={{ background: color }}>
      <div className="flex items-start gap-2 sm:items-center sm:gap-3">
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-white/55 text-base sm:h-9 sm:w-9 sm:text-lg">{icon}</span>
        <span className="line-clamp-2 min-w-0 flex-1 text-sm font-medium leading-tight sm:truncate sm:text-base">{label}</span>
        {onOpen && <button onClick={onOpen} className="hidden h-9 w-9 shrink-0 place-items-center rounded-full bg-white/45 transition hover:bg-white/70 sm:grid" aria-label={`Abrir ${label}`}><Maximize2 size={15} /></button>}
      </div>
      <p className="mt-auto pt-4 font-serif text-2xl font-bold tabular-nums sm:pt-6 sm:text-3xl">{value}</p>
      <div className="mt-1 flex items-center gap-2 text-xs text-ink/80 sm:text-sm">{caption}{extra}</div>
    </div>
  )
}

/**
 * Minhas caixinhas (Financeiro): um cartão para cada lugar onde a Gabi está guardando dinheiro —
 * o cofre do Sair de casa, o enxoval no total e cada caixinha do enxoval — no estilo da referência dela.
 */
export function SavingsCards() {
  const v = useVault()
  const t = useTrousseau()
  const [, setParams] = useSearchParams()
  const [edit, setEdit] = useState<string | null>(null)
  const goEnxoval = () => { setParams({ aba: 'enxoval' }); window.scrollTo({ top: 0 }) }
  const goCofre = () => document.getElementById('cofre')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  const saveMonthly = () => {
    const n = parseMoney(edit ?? ''); setEdit(null)
    if (Number.isFinite(n) && n > 0) vaultSettingsStore.set((p) => ({ ...p, trousseauMonthly: Math.min(SAVE_CAP, Math.round(n)) }))
  }
  const totalAll = Math.max(0, v.saved) + t.totalSaved

  return (
    <section className="rounded-[2rem] border-2 border-ink bg-quente p-5 shadow-pixel sm:p-6">
      <div className="mb-5 flex items-center gap-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-ink text-ink-fg"><PiggyBank size={18} /></span>
        <div className="min-w-0 flex-1">
          <h2 className="font-serif text-xl font-bold leading-tight">Minhas caixinhas</h2>
          <p className="text-sm text-tinta/60">guardado em tudo: <b className="text-tinta">{r0(totalAll)}</b></p>
        </div>
        <button onClick={goEnxoval} className="grid h-10 w-10 shrink-0 place-items-center rounded-full border-2 border-ink/15 hover:border-ink" aria-label="Nova caixinha"><Plus size={16} /></button>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
        <MoneyCard wide color={COLORS[0]} icon={<HomeIcon size={16} />} label="Sair de casa" value={money(Math.max(0, v.saved))} onOpen={goCofre}
          caption={<span><b>+{r0(Math.max(0, v.thisMonth))}</b> este mês · {Math.round(v.progress)}% de {r0(v.target)}</span>} />
        <MoneyCard wide color={COLORS[1]} icon={<ShoppingBag size={16} />} label="Enxoval" value={r0(t.totalSaved)} onOpen={goEnxoval}
          caption={edit !== null ? (
            <span className="inline-flex items-center gap-1">R$
              <input autoFocus inputMode="decimal" aria-label="Quanto guardar por mês no enxoval" value={edit} onChange={(e) => setEdit(e.target.value)} onBlur={saveMonthly} onKeyDown={(e) => e.key === 'Enter' && saveMonthly()}
                className="h-7 w-20 rounded-lg border border-ink/30 bg-white/70 px-2 text-ink focus:outline-none" />/mês</span>
          ) : t.rows.length ? (
            <span><b>{r0(t.monthly)}/mês</b> · {t.totalNeed <= 0 ? 'tudo guardado ✓' : t.plan.allDone ? `tudo até ${monthTiny(t.plan.lastMonth)}` : 'mais de 10 anos'}</span>
          ) : <span>crie as caixinhas na aba Enxoval</span>}
          extra={edit === null && t.rows.length > 0 ? <button onClick={() => setEdit(moneyInput(t.monthly))} className="text-ink/50 hover:text-ink" aria-label="Mudar quanto guardar por mês no enxoval"><Pencil size={13} /></button> : null} />
        {t.rows.map((r, i) => (
          <MoneyCard key={r.item.id} color={COLORS[(i + 2) % COLORS.length]} icon={itemEmoji(r.item.name)} label={r.item.name} value={r0(r.saved)} onOpen={goEnxoval}
            caption={<span className={cn(r.ready && 'font-semibold')}><b>{Math.round(r.progress)}%</b> de {r0(r.item.price)}<span className="hidden sm:inline"> · </span><br className="sm:hidden" />{r.ready ? 'pronto ✓' : `pago em ${monthTiny(r.doneAt)}`}</span>} />
        ))}
      </div>
    </section>
  )
}
