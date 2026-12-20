import { useState } from 'react'
import { Check, Pencil, Plus } from 'lucide-react'
import type { VaultCost } from '@/types'
import { db, vaultSettingsStore } from '@/store/db'
import { useMoveNotes, useVault } from '@/hooks/useData'
import { toast } from '@/hooks/useToast'
import { money, moneyInput, parseMoney } from '@/utils/format'
import { Button } from '@/components/ui/Button'
import { Progress } from '@/components/ui/Progress'
import { cn } from '@/lib/cn'
import { CostForm } from './CostForm'

const r0 = (n: number) => money(n).replace(',00', '')
const isMoving = (name: string) => /carreto|frete|mudan[cç]a|caminh[aã]o/i.test(name)

type Row = ReturnType<typeof useVault>['coverage'][number]

/**
 * Custos da mudança, pensados para a casa escolhida: o que paga para pegar a chave (caução + 1º mês, AUTO),
 * o dia da mudança (carreto) e o que falta para morar (o apê vem sem geladeira e fogão).
 * O cofre vai pagando na ordem: chave → mudança → casa.
 */
export function CostList() {
  const v = useVault()
  const notes = useMoveNotes()
  const houses = notes.filter((n) => n.kind === 'casa' && n.status === 'favorito')
  const house = houses.find((n) => Math.abs((n.total ?? n.price ?? 0) - v.rent) < 1)
  const houseName = house ? house.title.replace(/\s*\(.*\)\s*$/, '') : null
  const fees = house?.price && house.total ? house.total - house.price : 0

  // menor preço entre os móveis da pesquisa ligados a cada custo (os descartados não contam)
  const researched = new Map<string, { price: number; title: string; count: number }>()
  notes.filter((n) => n.kind === 'movel' && n.costId && n.price && n.status !== 'descartado').forEach((n) => {
    const cur = researched.get(n.costId!)
    if (!cur || n.price! < cur.price) researched.set(n.costId!, { price: n.price!, title: n.title, count: (cur?.count ?? 0) + 1 })
    else cur.count++
  })
  const [editing, setEditing] = useState<VaultCost | 'new' | null>(null)
  const [rent, setRent] = useState<string | null>(null)
  const [editRent, setEditRent] = useState(false)
  const saveRent = () => { const n = parseMoney(rent ?? ''); if (Number.isFinite(n) && n > 0) vaultSettingsStore.set((p) => ({ ...p, targetRent: n })); setRent(null); setEditRent(false) }

  const key = v.coverage.filter((c) => c.cost.auto)
  const moving = v.coverage.filter((c) => !c.cost.auto && isMoving(c.cost.name))
  const living = v.coverage.filter((c) => !c.cost.auto && !isMoving(c.cost.name))
  const groups = [
    { id: 'chave', emoji: '🔑', title: 'Para pegar a chave', hint: 'pago à imobiliária na assinatura do contrato', rows: key },
    { id: 'mudanca', emoji: '🚚', title: 'No dia da mudança', hint: 'levar suas coisas para o apê', rows: moving },
    { id: 'morar', emoji: '🏠', title: 'Para começar a morar', hint: 'o básico para a primeira semana no apê', rows: living },
  ].filter((g) => g.rows.length || g.id === 'morar')

  const pct = v.target > 0 ? Math.min(100, (Math.max(0, v.saved) / v.target) * 100) : 0

  return (
    <div>
      {/* a casa: de onde vêm o caução e o 1º mês */}
      <div className="rounded-2xl border-2 border-ink bg-px-gold-soft px-4 py-3">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-tinta/55">Custos calculados para</p>
            <p className="truncate font-serif text-base font-bold">{houseName ?? 'a casa que você escolher'}</p>
            {house && fees > 0
              ? <p className="text-xs text-tinta/65">aluguel {money(house.price!)} + IPTU/taxas {money(fees)}</p>
              : !house && <p className="text-xs text-tinta/65">marque uma casa como ♥ favorita no Planejamento</p>}
          </div>
          <div className="shrink-0 text-right">
            {editRent
              ? <input autoFocus inputMode="decimal" aria-label="Moradia total" value={rent ?? moneyInput(v.rent)} onChange={(e) => setRent(e.target.value)} onBlur={saveRent} onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
                className="w-28 rounded-xl border-2 border-ink bg-quente px-2 py-1 text-right font-serif text-lg font-bold focus:outline-none" />
              : <button onClick={() => { setRent(moneyInput(v.rent)); setEditRent(true) }} className="group inline-flex items-center gap-1 font-serif text-xl font-bold text-cereja" aria-label="Editar moradia total">
                  {money(v.rent)}<Pencil size={12} className="text-tinta/40 group-hover:text-ink" />
                </button>}
            <p className="text-[11px] text-tinta/55">por mês, com tudo</p>
          </div>
        </div>
      </div>

      {/* resumo */}
      <div className="mt-4">
        <div className="flex items-baseline justify-between gap-3">
          <p className="text-sm text-tinta/70">Para sair de casa você precisa de</p>
          <p className="font-serif text-2xl font-bold">{money(v.target)}</p>
        </div>
        <Progress value={pct} height={10} color="#376139" className="mt-2" />
        <p className="mt-1.5 text-xs text-tinta/60">
          No cofre: <b className="text-tinta">{money(Math.max(0, v.saved))}</b> ({Math.round(pct)}%) · falta <b className="text-tinta">{money(v.remaining)}</b>. O cofre paga na ordem: chave → mudança → casa.
        </p>
      </div>

      <div className="mt-5 space-y-5">
        {groups.map((g) => {
          const total = g.rows.filter((r) => !r.cost.bought).reduce((a, r) => a + r.cost.amount, 0)
          const done = g.rows.length > 0 && g.rows.every((r) => r.progress >= 100)
          return (
            <section key={g.id}>
              <div className="flex items-end justify-between gap-3 border-b-2 border-ink pb-1.5">
                <div className="min-w-0">
                  <h4 className="font-serif text-base font-bold">{g.emoji} {g.title}</h4>
                  <p className="text-[11px] text-tinta/55">{g.hint}</p>
                </div>
                <span className={cn('shrink-0 font-serif text-base font-bold', done && 'text-oliva')}>{done ? '✓ ' : ''}{r0(total)}</span>
              </div>
              {g.id === 'chave' && (
                <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-tinta/65">
                  <span>Caução de</span>
                  {([1, 2, 3] as const).map((m) => (
                    <button key={m} onClick={() => vaultSettingsStore.set((p) => ({ ...p, depositMultiplier: m }))} aria-pressed={v.mult === m}
                      className={cn('rounded-full border-2 border-ink px-2.5 py-0.5 font-semibold', v.mult === m ? 'bg-lavanda' : 'bg-quente hover:bg-lavanda-100')}>{m} {m === 1 ? 'mês' : 'meses'}</button>
                  ))}
                  <span className="text-tinta/50">· confirme com a imobiliária</span>
                </div>
              )}
              <ul className="divide-y divide-ink/10">
                {g.rows.map((r) => <CostRow key={r.cost.id} row={r} rent={v.rent} mult={v.mult} researched={researched.get(r.cost.id)} onEdit={(c) => setEditing(c)} />)}
              </ul>
              {g.id === 'morar' && !g.rows.length && <p className="py-3 text-sm text-tinta/55">Nada por aqui ainda.</p>}
            </section>
          )
        })}
      </div>

      {v.boughtTotal > 0 && <p className="mt-3 text-xs text-oliva">Já comprado pela pesquisa: {r0(v.boughtTotal)} (não entra na conta)</p>}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-tinta/55">Toque num item para mudar o valor. Geladeira, fogão, tanquinho, TV, sofá e panelas ficam nas caixinhas do Enxoval.</p>
        <Button size="sm" variant="light" aria-label="Adicionar custo da mudança" onClick={() => setEditing('new')}><Plus size={14} /> Custo</Button>
      </div>
      {editing && <CostForm initial={editing === 'new' ? undefined : editing} onClose={() => setEditing(null)} />}
    </div>
  )
}

function CostRow({ row, rent, mult, researched, onEdit }: { row: Row; rent: number; mult: number; researched?: { price: number; title: string; count: number }; onEdit: (c: VaultCost) => void }) {
  const { cost, covered, progress } = row
  const full = progress >= 100
  const auto = cost.auto
  const name = auto ? (cost.name.startsWith('Caução') ? `Caução (${mult} ${mult === 1 ? 'mês' : 'meses'} de moradia)` : 'Primeiro mês de aluguel') : cost.name
  const detail = auto ? (cost.name.startsWith('Caução') ? `${mult} × ${money(rent)} · volta para você no fim do contrato` : 'pago adiantado, junto com o contrato') : null
  const stored = () => db.vaultCosts.store.get().find((c) => c.id === cost.id)
  return (
    <li className="py-2.5">
      <button disabled={auto} onClick={() => { const c = stored(); if (c) onEdit(c) }} className="flex w-full items-center gap-3 text-left disabled:cursor-default">
        <span className="min-w-0 flex-1">
          <span className={cn('block text-sm font-medium', cost.bought && 'text-tinta/55 line-through decoration-ink/30')}>{name}</span>
          {detail && <span className="block text-[11px] text-tinta/50">{detail}</span>}
          {cost.bought && <span className="block text-[11px] text-tinta/50">🛍️ comprado (pela pesquisa) · fora da conta</span>}
          {!cost.bought && cost.fromNote && <span className="block text-[11px] text-tinta/50">🔗 preço do favorito da pesquisa</span>}
        </span>
        <span className="shrink-0 text-right">
          <span className="block font-serif text-base font-bold tabular-nums">{r0(cost.amount)}</span>
          {cost.bought || full
            ? <span className="inline-flex items-center gap-0.5 rounded-full bg-salvia-200 px-2 py-0.5 text-[10px] font-bold text-oliva"><Check size={10} strokeWidth={3} /> {cost.bought ? 'comprado' : 'já guardado'}</span>
            : covered > 0
              ? <span className="text-[11px] text-tinta/60">guardado {r0(covered)}</span>
              : <span className="text-[11px] text-tinta/45">a guardar</span>}
        </span>
      </button>
      {covered > 0 && !full && !cost.bought && <Progress value={progress} height={5} color="#376139" className="mt-2" />}
      {!auto && !cost.bought && !cost.fromNote && researched && (() => {
        const r = researched
        if (Math.round(r.price) === Math.round(cost.amount)) return <p className="mt-1 text-xs text-oliva">preço pesquisado ✓ ({r.title})</p>
        return (
          <p className="mt-1 flex flex-wrap items-center gap-x-2 text-xs text-tinta/65">
            <span>pesquisado: <b className="text-tinta">{r0(r.price)}</b> · {r.title}{r.count > 1 ? ` (menor de ${r.count})` : ''}</span>
            <button onClick={() => { db.vaultCosts.update(cost.id, { amount: r.price }); toast(`${cost.name}: ${r0(r.price)}`, { text: 'A meta do cofre foi recalculada.' }) }}
              className="rounded-full border-2 border-ink bg-quente px-2 py-0 font-semibold text-tinta hover:bg-lavanda-100">usar</button>
          </p>
        )
      })()}
    </li>
  )
}
