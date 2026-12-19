import { useState } from 'react'
import { ArrowDownRight, Pencil, Plus } from 'lucide-react'
import { vaultSettingsStore } from '@/store/db'
import { SAVE_CAP, useIncome, useVault } from '@/hooks/useData'
import { openForm } from '@/hooks/useQuickAdd'
import { money, moneyInput, parseMoney } from '@/utils/format'
import { Ring, Progress } from '@/components/ui/Progress'
import { cn } from '@/lib/cn'

const r0 = (n: number) => money(Math.round(n)).replace(',00', '')
const dateBR = (s?: string) => (s ? new Date(`${s}T12:00:00`).toLocaleDateString('pt-BR') : '—')

const monthLong = (iso?: string) => (iso ? new Date(`${iso}T12:00:00`).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' }) : '—')
const monthTiny = (iso?: string) => (iso ? new Date(`${iso}T12:00:00`).toLocaleDateString('pt-BR', { month: 'short', year: '2-digit' }).replace('. de ', '/').replace('.', '') : '—')

/**
 * Veredito do cofre. Modo "pelo valor" (padrão): ela diz quanto consegue guardar por mês e o app calcula
 * quando ela sai de casa, com simulações de outros valores. Modo "pela data": escolhe a data e vê quanto guardar.
 */
export function VaultHero() {
  const v = useVault()
  const inc = useIncome()
  const [editDate, setEditDate] = useState(false)
  const [amount, setAmount] = useState<string | null>(null)
  const done = v.remaining <= 0
  const save = v.mode === 'valor' ? v.neededPerMonth! : undefined
  const setSave = (n?: number) => vaultSettingsStore.set((p) => ({ ...p, planBy: 'valor', monthlySave: n && n > 0 ? Math.min(SAVE_CAP, n) : undefined }))
  const commit = () => { if (amount === null) return; const n = parseMoney(amount); setAmount(null); if (Number.isFinite(n) && n > 0) setSave(Math.round(n * 100) / 100) }
  // simulações: valores redondos perto do que ela guarda (ou de R$ 400), sem passar da renda
  const base = save ?? v.suggested
  const sims = Array.from(new Set([base - 150, base - 50, base + 50, base + 150, base + 250, SAVE_CAP].map((x) => Math.round(x / 50) * 50)))
    .filter((x) => x >= 100 && x !== save && x <= Math.min(SAVE_CAP, inc.total)).slice(0, 4)
  const status = done ? { label: 'Meta batida', cls: 'bg-salvia text-ink' }
    : v.mode === 'valor' ? (v.onTrack ? { label: 'Parcela do mês guardada ✓', cls: 'bg-salvia text-ink' } : { label: `Guarde ${r0(Math.max(0, (save ?? 0) - Math.max(0, v.thisMonth)))} este mês`, cls: 'bg-lavanda text-ink' })
    : v.onTrack === null ? { label: 'Quanto você consegue guardar?', cls: 'bg-lavanda text-ink' } : v.onTrack ? { label: 'No ritmo', cls: 'bg-salvia text-ink' } : { label: 'Fora do ritmo', cls: 'bg-[#F6D6DC] text-cereja' }
  return (
    <section className="rounded-[2rem] border-2 border-ink bg-ink p-6 text-ink-fg sm:p-8">
      <div className="grid items-center gap-6 lg:grid-cols-[auto_minmax(0,1fr)_auto]">
        <Ring value={v.progress} size={170} stroke={14} color="#C3AEEC" track="rgba(246,241,231,0.12)">
          <div className="text-center"><p className="font-serif text-4xl font-bold">{Math.round(v.progress)}%</p><p className="text-xs text-ink-fg/70">da meta</p></div>
        </Ring>
        <div className="min-w-0">
          <span className="inline-flex items-center gap-2 rounded-full px-3 py-1 text-sm font-semibold">
            <span className={cn('inline-flex items-center gap-2 rounded-full px-3 py-1', status.cls)}>{status.label}</span>
          </span>
          <p className="mt-3 font-serif text-2xl leading-snug sm:text-3xl">
            {done ? <>Meta batida! Hora de procurar a casa nova 🔑</>
              : v.mode === 'valor' ? <>{v.isSuggested ? 'Guarde' : 'Guardando'} <span className="text-lavanda">{r0(save!)} por mês</span>{v.isSuggested ? <> e</> : ','} você sai de casa em <span className="text-lavanda">{monthLong(v.targetDate)}</span> 🔑</>
              : v.neededPerMonth !== null ? <>Faltam <span className="text-lavanda">{r0(v.remaining)}</span>. Para sair em {monthLong(v.targetDate)}, precisa guardar <span className="text-lavanda">{r0(v.neededPerMonth)}/mês</span>.</>
              : <>Faltam <span className="text-lavanda">{r0(v.remaining)}</span>. Diga quanto consegue guardar por mês e eu calculo quando você sai.</>}
          </p>
          {!done && v.mode === 'valor' && (
            <p className="mt-2 text-sm text-ink-fg/70">{v.isSuggested ? `${Math.round((save! / inc.total) * 100)}% da sua renda (salário + VA = ${r0(inc.total)}) — nunca acima de R$ 1.000.` : `${Math.round((save! / inc.total) * 100)}% da sua renda. A sugestão do mova é ${r0(v.suggested)}.`} Outros valores:</p>
          )}
          {!done && (
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <label className="inline-flex h-11 items-center gap-1 rounded-full border-2 border-ink-fg/40 bg-ink-fg/5 pl-4 pr-3 focus-within:border-lavanda">
                <span className="text-sm text-ink-fg/70">{v.isSuggested ? 'Sugestão do mova: R$' : 'Vou guardar R$'}</span>
                <input inputMode="decimal" aria-label="Quanto consigo guardar por mês" placeholder={String(v.suggested)}
                  value={amount ?? (save ? moneyInput(save) : '')} onFocus={() => setAmount(save ? moneyInput(save) : '')} onChange={(e) => setAmount(e.target.value)}
                  onBlur={commit} onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
                  className="w-20 bg-transparent font-serif text-lg font-bold text-ink-fg placeholder:text-ink-fg/30 focus:outline-none" />
                <span className="text-sm text-ink-fg/70">/mês</span>
              </label>
              {!v.isSuggested && v.mode === 'valor' && <button onClick={() => setSave(undefined)} className="rounded-full border-2 border-lavanda/60 px-3 py-1.5 text-xs font-semibold text-lavanda hover:bg-lavanda/10">usar a sugestão ({r0(v.suggested)})</button>}
              {sims.map((x) => (
                <button key={x} onClick={() => setSave(x)} className="rounded-full border-2 border-ink-fg/25 px-3 py-1.5 text-xs text-ink-fg/80 transition hover:border-lavanda hover:text-ink-fg" aria-label={`Guardar ${r0(x)} por mês`}>
                  {r0(x)} → <b className="text-ink-fg">{monthTiny(v.dateFor(x))}</b>
                </button>
              ))}
            </div>
          )}
          <p className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-sm text-ink-fg/75">
            <span>No cofre <b className="text-ink-fg">{money(v.saved)}</b> de {r0(v.target)}</span>
            <span>Faltam <b className="text-ink-fg">{r0(v.remaining)}</b></span>
            <span>Neste mês <b className="text-ink-fg">{money(v.thisMonth)}</b></span>
          </p>
        </div>
        <div className="flex flex-row flex-wrap items-center gap-2 lg:flex-col lg:items-end">
          <button onClick={() => openForm('deposit', { type: 'deposito', ...(save ? { amount: Math.max(0, save - Math.max(0, v.thisMonth)) || save } : {}) })} className="inline-flex h-11 items-center gap-1.5 rounded-full bg-quente px-5 font-semibold text-ink hover:bg-lavanda"><Plus size={16} strokeWidth={2.6} /> Guardar</button>
          <button onClick={() => openForm('deposit', { type: 'retirada' })} className="inline-flex h-11 items-center gap-1.5 rounded-full border-2 border-ink-fg/50 px-5 font-semibold hover:bg-ink-fg/10"><ArrowDownRight size={16} /> Retirar</button>
          <div className="text-sm text-ink-fg/70">
            {v.mode === 'valor' ? (
              <button onClick={() => { vaultSettingsStore.set((p) => ({ ...p, planBy: 'data', targetDate: v.targetDate })); setEditDate(true) }} className="inline-flex items-center gap-1 hover:text-ink-fg" aria-label="Escolher a data em vez do valor">
                Saída: <b className="text-ink-fg">{dateBR(v.targetDate)}</b> <span className="text-xs">(escolher data)</span>
              </button>
            ) : editDate ? (
              <input autoFocus type="date" aria-label="Data meta" value={v.settings.targetDate ?? ''} onBlur={() => setEditDate(false)}
                onChange={(e) => vaultSettingsStore.set((p) => ({ ...p, targetDate: e.target.value || undefined }))}
                className="h-8 rounded-xl border-2 border-ink-fg/40 bg-transparent px-2 text-ink-fg focus:outline-none [color-scheme:dark]" />
            ) : (
              <span className="flex flex-col items-end gap-1"><button onClick={() => setEditDate(true)} className="inline-flex items-center gap-1 hover:text-ink-fg" aria-label="Editar data meta">Meta: <b className="text-ink-fg">{dateBR(v.settings.targetDate)}</b> <Pencil size={12} /></button>
                <button onClick={() => setSave(undefined)} className="text-xs underline hover:text-ink-fg">voltar para a sugestão do mova</button></span>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}

/** Três números: quanto guardar por mês (% da renda = salário + VA), quanto já foi neste mês e quanto sobra depois de sair. */
export function VaultKpis() {
  const v = useVault()
  const inc = useIncome()
  const month = new Date().toLocaleDateString('pt-BR', { month: 'long' })
  const need = v.neededPerMonth ?? 0
  const pctSalary = inc.total ? Math.round((need / inc.total) * 100) : 0
  const pctParcel = need ? Math.min(100, (Math.max(0, v.thisMonth) / need) * 100) : 0
  const later = useIncome(v.targetDate?.slice(0, 7))
  const after = later.total - v.livingTotal - (v.settings.groceries ?? later.voucher)
  const card = 'flex flex-col rounded-3xl border-2 border-ink bg-quente p-6 shadow-pixel'
  return (
    <div className="grid gap-6 md:grid-cols-3">
      <div className={card}>
        <p className="text-xs font-semibold uppercase tracking-[0.15em] text-tinta/60">{v.mode === 'valor' ? 'Vou guardar por mês' : 'Precisa guardar por mês'}</p>
        <p className="mt-1 font-serif text-4xl font-bold">{v.neededPerMonth !== null ? r0(need) : '—'}</p>
        <p className="text-sm text-tinta/65">{v.neededPerMonth !== null ? `${pctSalary}% da sua renda (salário + VA = ${r0(inc.total)})` : 'diga no topo quanto consegue guardar'}</p>
        <div className="mt-auto pt-4"><Progress value={Math.min(100, pctSalary)} height={8} color={pctSalary > 40 ? '#C0466A' : '#376139'} /></div>
      </div>
      <div className={card}>
        <p className="text-xs font-semibold uppercase tracking-[0.15em] text-tinta/60">Guardado em {month}</p>
        <p className="mt-1 font-serif text-4xl font-bold">{money(v.thisMonth)}</p>
        <p className="text-sm text-tinta/65">{need ? `${Math.round(pctParcel)}% da parcela do mês · ${pctParcel >= 100 ? 'parcela batida ✓' : `faltam ${r0(need - Math.max(0, v.thisMonth))}`}` : 'quanto você guardou neste mês'}</p>
        <div className="mt-auto pt-4"><Progress value={pctParcel} height={8} color="#0C0A0E" /></div>
      </div>
      <div className={card}>
        <p className="text-xs font-semibold uppercase tracking-[0.15em] text-tinta/60">Sobra depois de sair</p>
        <p className={cn('mt-1 font-serif text-4xl font-bold', after < 0 ? 'text-cereja' : 'text-oliva-600')}>{r0(after)}/mês</p>
        <p className="text-sm text-tinta/65">salário + VA − custos da casa nova</p>
        <div className="mt-auto pt-4"><Progress value={later.total ? Math.max(0, (after / later.total) * 100) : 0} height={8} color="#376139" /></div>
      </div>
    </div>
  )
}
