import { useState } from 'react'
import { ArrowDown, ArrowUp, Check, ClipboardList, ExternalLink, Pencil, Plus, ShoppingBag, Undo2 } from 'lucide-react'
import type { TrousseauItem } from '@/types'
import { db, vaultSettingsStore } from '@/store/db'
import { SAVE_CAP, isAutoName, useVaultCosts } from '@/hooks/useData'
import { itemEmoji, nextOrder, useTrousseau, useTrousseauItems } from '@/hooks/useTrousseau'
import { money, moneyInput, parseMoney } from '@/utils/format'
import { today } from '@/utils/date'
import { toast } from '@/hooks/useToast'
import { Card, CardHeader } from '@/components/ui/Card'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { Field, Input } from '@/components/ui/Form'
import { DeleteButton, EmptyState } from '@/components/ui/Misc'
import { Progress, Ring } from '@/components/ui/Progress'
import { cn } from '@/lib/cn'

const r0 = (n: number) => money(Math.round(n * 100) / 100).replace(',00', '')
const monthLong = (k?: string | null) => { if (!k) return '—'; const [y, m] = k.split('-').map(Number); return new Date(y, m - 1, 1).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' }) }
const monthTiny = (k?: string | null) => { if (!k) return '—'; const [y, m] = k.split('-').map(Number); return new Date(y, m - 1, 1).toLocaleDateString('pt-BR', { month: 'short', year: '2-digit' }).replace('. de ', '/').replace('.', '') }
const dateBR = (s?: string) => (s ? new Date(`${s}T12:00:00`).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' }) : '—')
const domainOf = (u: string) => { try { return new URL(u).hostname.replace(/^www\./, '') } catch { return u } }
const SUGGESTIONS = ['Kit de panelas', 'Televisão', 'Jogo de cama', 'Toalhas', 'Pratos e talheres', 'Micro-ondas', 'Air fryer', 'Liquidificador', 'Ventilador', 'Cortinas', 'Kit de limpeza']

/**
 * Lê uma lista colada: uma coisa por linha, com o preço no fim e o link opcional.
 * Ex.: "Televisão, 1.800" · "Kit de panelas - R$ 250 https://shopee.com.br/..." · "Mesa de cozinha 1100".
 */
export function parseList(text: string) {
  return text.split(/\n+/).map((raw) => raw.trim()).filter(Boolean).map((raw) => {
    const link = raw.match(/(https?:\/\/\S+|www\.\S+)/i)?.[0]
    let line = link ? raw.replace(link, ' ') : raw
    line = line.replace(/^[-•*\d.)\s]+(?=\D)/, '').trim()
    const m = line.match(/(?:R\$\s*)?(\d{1,3}(?:\.\d{3})+(?:,\d{1,2})?|\d+(?:[.,]\d{1,2})?)\s*(?:reais)?\s*$/i)
    const price = m ? parseMoney(m[1]) : 0
    const name = (m ? line.slice(0, m.index) : line).replace(/[\s,;:–—\-=|]+$/, '').replace(/\s*R\$\s*$/i, '').trim()
    return { name, price, link: link ? (/^https?:/i.test(link) ? link : `https://${link}`) : undefined }
  }).filter((x) => x.name)
}

/** Colar uma lista inteira e criar todas as caixinhas de uma vez. */
function PasteForm({ onClose }: { onClose: () => void }) {
  const items = useTrousseauItems()
  const [text, setText] = useState('')
  const parsed = parseList(text)
  const ok = parsed.filter((x) => x.price > 0)
  const save = () => {
    let order = nextOrder(items)
    ok.forEach((x) => db.trousseau.add({ name: x.name, price: x.price, link: x.link, order: order++ }))
    toast(`${ok.length} ${ok.length === 1 ? 'caixinha criada' : 'caixinhas criadas'} 🛍️`)
    onClose()
  }
  return (
    <Modal open onClose={onClose} title="Colar lista" subtitle="uma coisa por linha, com o preço no fim (o link é opcional)"
      footer={<><Button variant="ghost" onClick={onClose}>Cancelar</Button><Button onClick={save} disabled={!ok.length}>Criar {ok.length || ''} {ok.length === 1 ? 'caixinha' : 'caixinhas'}</Button></>}>
      <textarea autoFocus aria-label="Lista do enxoval" value={text} onChange={(e) => setText(e.target.value)} rows={7}
        placeholder={'Televisão, 1.800\nKit de panelas, 250\nMesa de cozinha, 1.100'}
        className="w-full rounded-2xl border-2 border-ink bg-quente p-4 text-[15px] leading-relaxed focus:outline-none focus:ring-4 focus:ring-lavanda/60" />
      {parsed.length > 0 && (
        <ul className="mt-3 space-y-1.5">
          {parsed.map((x, i) => (
            <li key={i} className={cn('flex items-center gap-2 rounded-xl px-3 py-1.5 text-sm', x.price > 0 ? 'bg-lavanda-100' : 'bg-[#F6D6DC]')}>
              <span>{itemEmoji(x.name)}</span><span className="min-w-0 flex-1 truncate font-medium">{x.name}</span>
              <span className="shrink-0 font-semibold">{x.price > 0 ? r0(x.price) : 'falta o preço'}</span>
            </li>
          ))}
        </ul>
      )}
    </Modal>
  )
}

/** Guardar (ou tirar) dinheiro de uma caixinha. */
function MoneyForm({ item, initial, onClose }: { item: TrousseauItem; initial?: number; onClose: () => void }) {
  const [amount, setAmount] = useState(initial ? moneyInput(initial) : '')
  const [type, setType] = useState<'deposito' | 'retirada'>('deposito')
  const value = parseMoney(amount)
  const save = () => {
    if (!(value > 0)) return
    db.trousseauEntries.add({ itemId: item.id, amount: value, date: today(), type })
    toast(type === 'deposito' ? `${r0(value)} na caixinha ${item.name} ✨` : `${r0(value)} tirado de ${item.name}`)
    onClose()
  }
  return (
    <Modal open onClose={onClose} size="sm" title={`${itemEmoji(item.name)} ${item.name}`} subtitle="Caixinha do enxoval"
      footer={<><Button variant="ghost" onClick={onClose}>Cancelar</Button><Button onClick={save} disabled={!(value > 0)}>Salvar</Button></>}>
      <form onSubmit={(e) => { e.preventDefault(); save() }} className="space-y-4">
        <div className="flex gap-2">
          {(['deposito', 'retirada'] as const).map((t) => (
            <button key={t} type="button" aria-pressed={type === t} onClick={() => setType(t)}
              className={cn('flex-1 rounded-full border-2 border-ink py-2 text-sm font-semibold', type === t ? 'bg-ink text-ink-fg' : 'bg-quente')}>{t === 'deposito' ? 'Guardar' : 'Tirar'}</button>
          ))}
        </div>
        <Field label="Valor (R$)"><Input autoFocus inputMode="decimal" aria-label="Valor" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0,00" /></Field>
        <button type="submit" hidden />
      </form>
    </Modal>
  )
}

/** Criar ou editar uma caixinha. */
function ItemForm({ initial, onClose }: { initial?: TrousseauItem; onClose: () => void }) {
  const items = useTrousseauItems()
  const [name, setName] = useState(initial?.name ?? '')
  const [price, setPrice] = useState(initial?.price ? moneyInput(initial.price) : '')
  const [link, setLink] = useState(initial?.link ?? '')
  const value = parseMoney(price)
  const valid = !!name.trim() && value > 0
  const save = () => {
    if (!valid) return
    const l = link.trim() ? (/^https?:\/\//i.test(link.trim()) ? link.trim() : `https://${link.trim()}`) : undefined
    if (initial) db.trousseau.update(initial.id, { name: name.trim(), price: value, link: l })
    else db.trousseau.add({ name: name.trim(), price: value, link: l, order: nextOrder(items) })
    onClose()
  }
  return (
    <Modal open onClose={onClose} size="sm" title={initial ? 'Editar caixinha' : 'Nova caixinha'} subtitle="Enxoval"
      footer={<>
        {initial && <span className="mr-auto"><DeleteButton onConfirm={() => { db.trousseau.remove(initial.id); db.trousseauEntries.store.get().filter((e) => e.itemId === initial.id).forEach((e) => db.trousseauEntries.remove(e.id)); onClose() }} /></span>}
        <Button variant="ghost" onClick={onClose}>Cancelar</Button>
        <Button onClick={save} disabled={!valid}>Salvar</Button>
      </>}>
      <form onSubmit={(e) => { e.preventDefault(); save() }} className="space-y-4">
        <Field label="O que é?"><Input autoFocus aria-label="Nome da caixinha" value={name} onChange={(e) => setName(e.target.value)} placeholder="Kit de panelas" /></Field>
        {!initial && !name && (
          <div className="flex flex-wrap gap-1.5">
            {SUGGESTIONS.filter((s) => !items.some((i) => i.name.toLowerCase() === s.toLowerCase())).map((s) => (
              <button key={s} type="button" onClick={() => setName(s)} className="rounded-full border-2 border-ink/20 px-3 py-1 text-xs font-semibold hover:border-ink">{itemEmoji(s)} {s}</button>
            ))}
          </div>
        )}
        <Field label="Quanto custa (R$)"><Input inputMode="decimal" aria-label="Preço" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="o preço que você achou" /></Field>
        <Field label="Link da loja (opcional)"><Input aria-label="Link" value={link} onChange={(e) => setLink(e.target.value)} placeholder="cole o link" /></Field>
        <button type="submit" hidden />
      </form>
    </Modal>
  )
}

/**
 * Enxoval: uma caixinha para cada coisa (kit de panelas, televisão…). O mova diz quanto guardar por mês,
 * em que mês cada coisa fica paga e se dá para comprar tudo antes da mudança.
 */
export function Trousseau() {
  const t = useTrousseau()
  const items = useTrousseauItems()
  const costs = useVaultCosts().filter((c) => !isAutoName(c.name))
  const [form, setForm] = useState<TrousseauItem | 'new' | null>(null)
  const [paste, setPaste] = useState(false)
  const [money_, setMoney] = useState<{ item: TrousseauItem; amount?: number } | null>(null)
  const [amount, setAmount] = useState<string | null>(null)
  const [moving, setMoving] = useState<string | null>(null)
  const setMonthly = (n?: number) => vaultSettingsStore.set((p) => ({ ...p, trousseauMonthly: n && n > 0 ? Math.min(SAVE_CAP, n) : undefined }))
  const commit = () => { if (amount === null) return; const n = parseMoney(amount); setAmount(null); if (Number.isFinite(n) && n > 0) setMonthly(Math.round(n)) }
  const move = (dir: -1 | 1, id: string) => {
    const list = [...t.rows.map((r) => r.item)]
    const i = list.findIndex((x) => x.id === id), j = i + dir
    if (i < 0 || j < 0 || j >= list.length) return
    ;[list[i], list[j]] = [list[j], list[i]]
    list.forEach((x, k) => db.trousseau.update(x.id, { order: k }))
  }
  const sims = Array.from(new Set([t.monthly - 200, t.monthly - 100, t.monthly + 100, t.monthly + 200, t.neededToDeadline ?? 0].map((x) => Math.round(x / 50) * 50)))
    .filter((x) => x >= 100 && x <= SAVE_CAP && x !== t.monthly).sort((a, b) => a - b).slice(0, 4)
  const lastDone = t.plan.lastMonth
  const together = t.vaultParcel + t.monthly
  const splitNow = t.rows.filter((r) => r.suggestNow > 0)

  return (
    <div className="space-y-6">
      {/* veredito */}
      <section className="rounded-[2rem] border-2 border-ink bg-ink p-6 text-ink-fg sm:p-8">
        <div className="grid items-center gap-6 lg:grid-cols-[auto_minmax(0,1fr)_auto]">
          <Ring value={t.progress} size={150} stroke={13} color="#A8CA96" track="rgba(246,241,231,0.12)">
            <div className="text-center"><p className="font-serif text-3xl font-bold">{Math.round(t.progress)}%</p><p className="text-xs text-ink-fg/70">guardado</p></div>
          </Ring>
          <div className="min-w-0">
            <p className="text-xs uppercase tracking-[0.3em] text-lavanda">enxoval</p>
            <p className="mt-2 font-serif text-2xl leading-snug sm:text-3xl">
              {!t.rows.length ? <>Crie uma caixinha para cada coisa que você quer levar na mudança 🛍️</>
                : t.totalNeed <= 0 ? <>Tudo guardado! Já dá para comprar o enxoval inteiro 🎉</>
                : !t.late ? <>Guardando <span className="text-lavanda">{r0(t.monthly)} por mês</span>, você compra tudo até <span className="text-lavanda">{monthLong(lastDone)}</span> — antes da mudança ✓</>
                : t.plan.allDone ? <>Guardando <span className="text-lavanda">{r0(t.monthly)} por mês</span>, você compra tudo até <span className="text-lavanda">{monthLong(lastDone)}</span> e sai de casa em <span className="text-lavanda">{dateBR(t.moveDate)}</span> 🔑</>
                : <>Guardando <span className="text-lavanda">{r0(t.monthly)} por mês</span>, o enxoval demora mais de 10 anos. Aumente o valor ou tire alguma coisa da lista.</>}
            </p>
            {t.rows.length > 0 && t.totalNeed > 0 && (
              <p className="mt-2 text-sm text-ink-fg/70">
                {!t.late && t.deadline ? <>Prazo do cofre: comprar até <b className="text-ink-fg">{dateBR(t.deadline)}</b> ({t.leadDays} dias antes de sair) ✓</>
                  : t.late && t.vaultDate ? <>O cofre fica pronto em {dateBR(t.vaultDate)}; com o enxoval, a mudança vai para {dateBR(t.moveDate)} (compra tudo e ainda sobram {t.leadDays} dias). {t.neededToDeadline && t.neededToDeadline <= SAVE_CAP ? <>Para manter a data do cofre, guarde <b className="text-lavanda">{r0(t.neededToDeadline)}/mês</b>.</> : null}</>
                  : null}
              </p>
            )}
            {t.rows.length > 0 && t.totalNeed > 0 && (
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <label className="inline-flex h-11 items-center gap-1 rounded-full border-2 border-ink-fg/40 bg-ink-fg/5 pl-4 pr-3 focus-within:border-lavanda">
                  <span className="text-sm text-ink-fg/70">{t.isSuggested ? 'Sugestão do mova: R$' : 'Vou guardar R$'}</span>
                  <input inputMode="decimal" aria-label="Quanto guardar por mês no enxoval" value={amount ?? moneyInput(t.monthly)} onFocus={() => setAmount(moneyInput(t.monthly))}
                    onChange={(e) => setAmount(e.target.value)} onBlur={commit} onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
                    className="w-16 bg-transparent font-serif text-lg font-bold text-ink-fg focus:outline-none" />
                  <span className="text-sm text-ink-fg/70">/mês</span>
                </label>
                {sims.map((x) => { const s = t.simulate(x); return (
                  <button key={x} onClick={() => setMonthly(x)} aria-label={`Guardar ${r0(x)} por mês no enxoval`} className="rounded-full border-2 border-ink-fg/25 px-3 py-1.5 text-xs text-ink-fg/80 hover:border-lavanda hover:text-ink-fg">
                    {r0(x)} → <b className="text-ink-fg">{s.allDone ? monthTiny(s.lastMonth) : '—'}</b>
                  </button>
                ) })}
                {!t.isSuggested && <button onClick={() => setMonthly(undefined)} className="rounded-full border-2 border-lavanda/60 px-3 py-1.5 text-xs font-semibold text-lavanda">usar a sugestão ({r0(t.suggested)})</button>}
              </div>
            )}
            <p className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-sm text-ink-fg/75">
              <span>Guardado <b className="text-ink-fg">{r0(t.totalSaved)}</b> de {r0(t.totalPrice)}</span>
              {t.vaultParcel > 0 && <span className={cn(together > SAVE_CAP && 'text-[#F6D6DC]')}>Cofre {r0(t.vaultParcel)} + enxoval {r0(t.monthly)} = <b>{r0(together)}/mês</b>{together > SAVE_CAP ? ' (passa de R$ 1.000)' : ''}</span>}
              {t.boughtTotal > 0 && <span>Já comprado <b className="text-ink-fg">{r0(t.boughtTotal)}</b></span>}
            </p>
          </div>
          <div className="flex flex-col items-stretch gap-2 lg:items-end">
            <button onClick={() => setForm('new')} className="inline-flex h-11 items-center justify-center gap-1.5 rounded-full bg-quente px-5 font-semibold text-ink hover:bg-lavanda"><Plus size={16} strokeWidth={2.6} /> Nova caixinha</button>
            <button onClick={() => setPaste(true)} className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full border-2 border-ink-fg/50 px-5 text-sm font-semibold hover:bg-ink-fg/10"><ClipboardList size={15} /> Colar lista</button>
            <label className="text-sm text-ink-fg/70">Comprar até{' '}
              <select aria-label="Quantos dias antes da mudança" value={t.leadDays} onChange={(e) => vaultSettingsStore.set((p) => ({ ...p, trousseauLeadDays: Number(e.target.value) }))}
                className="rounded-lg border border-ink-fg/30 bg-ink px-1 py-0.5 text-ink-fg">
                {[7, 15, 30, 45, 60, 90].map((d) => <option key={d} value={d}>{d} dias</option>)}
              </select>{' '}antes
            </label>
          </div>
        </div>
      </section>

      {/* este mês */}
      {splitNow.length > 0 && (
        <Card>
          <CardHeader icon={<ShoppingBag size={18} />} title="Este mês, guarde assim" subtitle={`o plano enche as caixinhas na ordem da fila · ${r0(Math.max(0, t.thisMonth))} já guardados em ${new Date().toLocaleDateString('pt-BR', { month: 'long' })}`} />
          <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {splitNow.map((r) => (
              <li key={r.item.id} className="flex items-center gap-3 rounded-2xl border-2 border-ink bg-lavanda-100 px-4 py-3">
                <span className="text-2xl">{itemEmoji(r.item.name)}</span>
                <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold">{r.item.name}</span><span className="font-serif text-lg font-bold">{r0(r.suggestNow)}</span></span>
                <button onClick={() => { db.trousseauEntries.add({ itemId: r.item.id, amount: r.suggestNow, date: today(), type: 'deposito' }); toast(`${r0(r.suggestNow)} na caixinha ${r.item.name} ✨`) }}
                  className="rounded-full border-2 border-ink bg-quente px-3 py-1.5 text-xs font-semibold hover:bg-lavanda" aria-label={`Guardei ${r0(r.suggestNow)} em ${r.item.name}`}>Guardei ✓</button>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {/* caixinhas */}
      {t.rows.length === 0 ? (
        <EmptyState title="Nenhuma caixinha ainda" text="Ex.: kit de panelas, televisão, jogo de cama. Ponha o preço que você achou e eu digo quanto guardar e quando dá para comprar."
          action={<div className="flex flex-wrap justify-center gap-2"><Button size="sm" onClick={() => setPaste(true)}><ClipboardList size={14} /> Colar lista</Button><Button size="sm" variant="light" onClick={() => setForm('new')}><Plus size={14} /> Nova caixinha</Button></div>} />
      ) : (
        <section>
          <h2 className="mb-3 font-serif text-xl font-bold">Caixinhas <span className="font-sans text-sm font-normal text-tinta/55">· na ordem em que vão ser compradas</span></h2>
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {t.rows.map((r, i) => (
              <div key={r.item.id} className="flex min-w-0 flex-col rounded-3xl border-2 border-ink bg-quente p-5 shadow-pixel">
                <div className="flex items-start gap-3">
                  <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-lavanda-100 text-2xl">{itemEmoji(r.item.name)}</span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-serif text-lg font-bold">{r.item.name}</p>
                    <span className={cn('mt-0.5 inline-block rounded-full border-2 border-ink px-2 py-0.5 text-[11px] font-semibold',
                      r.ready ? 'bg-salvia' : !r.doneAt ? 'bg-[#F6D6DC] text-cereja' : 'bg-lavanda-100')}>
                      {r.ready ? 'Pronto para comprar ✓' : r.doneAt ? `pago em ${monthTiny(r.doneAt)}` : 'mais de 10 anos'}
                    </span>
                  </div>
                  <div className="flex flex-col">
                    <button onClick={() => move(-1, r.item.id)} disabled={i === 0} className="text-tinta/40 hover:text-ink disabled:opacity-20" aria-label={`Subir ${r.item.name}`}><ArrowUp size={15} /></button>
                    <button onClick={() => move(1, r.item.id)} disabled={i === t.rows.length - 1} className="text-tinta/40 hover:text-ink disabled:opacity-20" aria-label={`Descer ${r.item.name}`}><ArrowDown size={15} /></button>
                  </div>
                </div>
                <p className="mt-4 text-sm text-tinta/65"><b className="font-serif text-2xl text-tinta">{r0(r.saved)}</b> de {r0(r.item.price)}{r.left > 0 && <> · faltam {r0(r.left)}</>}</p>
                <div className="mt-2"><Progress value={r.progress} height={8} color={r.ready ? '#376139' : '#0C0A0E'} /></div>
                {r.item.link && (
                  <a href={r.item.link} target="_blank" rel="noreferrer" className="mt-3 inline-flex w-fit max-w-full items-center gap-1 rounded-full border-2 border-ink bg-lavanda-100 px-2.5 py-0.5 text-[11px] font-semibold hover:bg-lavanda">
                    <ExternalLink size={11} className="shrink-0" /><span className="truncate">{domainOf(r.item.link)}</span>
                  </a>
                )}
                <div className="mt-auto flex flex-wrap gap-2 pt-4">
                  <button onClick={() => setMoney({ item: r.item, amount: r.suggestNow || undefined })} className="inline-flex h-9 items-center gap-1 rounded-full border-2 border-ink bg-lavanda px-3 text-sm font-semibold hover:brightness-105" aria-label={`Guardar em ${r.item.name}`}><Plus size={14} /> Guardar</button>
                  <button onClick={() => { db.trousseau.update(r.item.id, { bought: true, boughtAt: today() }); toast(`${r.item.name} comprado! 🛍️`, { text: 'Já pode ir separando para a mudança.' }) }}
                    className={cn('inline-flex h-9 items-center gap-1 rounded-full border-2 border-ink px-3 text-sm font-semibold', r.ready ? 'bg-salvia' : 'bg-quente hover:bg-salvia/50')} aria-label={`Comprei ${r.item.name}`}><Check size={14} /> Comprei</button>
                  <button onClick={() => setForm(r.item)} className="ml-auto grid h-9 w-9 place-items-center rounded-full border-2 border-ink bg-quente hover:bg-lavanda-100" aria-label={`Editar ${r.item.name}`}><Pencil size={13} /></button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* trazer dos custos da mudança */}
      {costs.length > 0 && (
        <Card>
          <CardHeader icon={<ShoppingBag size={18} />} title="Trazer dos Custos da mudança" subtitle="itens de enxoval que estão no cofre podem virar caixinhas (saem da meta do cofre)" />
          <ul className="flex flex-wrap gap-2">
            {costs.sort((a, b) => a.order - b.order).map((c) => (
              <li key={c.id}>
                {moving === c.id ? (
                  <span className="inline-flex items-center gap-2 rounded-full border-2 border-ink bg-lavanda-100 px-3 py-1.5 text-sm">
                    Mover {c.name}?
                    <button className="font-semibold text-oliva-600" onClick={() => { db.trousseau.add({ name: c.name, price: c.amount, order: nextOrder(items) }); db.vaultCosts.remove(c.id); setMoving(null); toast(`${c.name} virou caixinha 🛍️`, { text: 'Saiu dos custos da mudança.' }) }}>sim</button>
                    <button className="text-tinta/60" onClick={() => setMoving(null)}>não</button>
                  </span>
                ) : (
                  <button onClick={() => setMoving(c.id)} className="rounded-full border-2 border-ink/25 px-3 py-1.5 text-sm hover:border-ink">{itemEmoji(c.name)} {c.name} · {r0(c.amount)}</button>
                )}
              </li>
            ))}
          </ul>
        </Card>
      )}

      {/* já comprado */}
      {t.bought.length > 0 && (
        <Card>
          <CardHeader icon={<Check size={18} />} title="Já comprado" subtitle={`${t.bought.length} ${t.bought.length === 1 ? 'item' : 'itens'} · ${r0(t.boughtTotal)} · separe para levar na mudança`} />
          <ul className="divide-y divide-ink/10">
            {t.bought.map((i) => (
              <li key={i.id} className="flex items-center gap-3 py-2.5">
                <span className="text-xl">{itemEmoji(i.name)}</span>
                <span className="min-w-0 flex-1 truncate text-sm font-medium">{i.name}</span>
                <span className="text-sm text-oliva-600">✓ {r0(i.price)}</span>
                <button onClick={() => db.trousseau.update(i.id, { bought: false, boughtAt: undefined })} className="text-tinta/45 hover:text-ink" aria-label={`Desfazer compra de ${i.name}`}><Undo2 size={15} /></button>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {paste && <PasteForm onClose={() => setPaste(false)} />}
      {form && <ItemForm initial={form === 'new' ? undefined : form} onClose={() => setForm(null)} />}
      {money_ && <MoneyForm item={money_.item} initial={money_.amount} onClose={() => setMoney(null)} />}
    </div>
  )
}
