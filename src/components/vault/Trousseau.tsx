import { useState } from 'react'
import { ArrowDown, ArrowUp, Check, ClipboardList, ExternalLink, Pencil, Plus, Undo2 } from 'lucide-react'
import type { TrousseauItem } from '@/types'
import { db } from '@/store/db'
import { itemEmoji, nextOrder, useTrousseau, useTrousseauEntries, useTrousseauItems } from '@/hooks/useTrousseau'
import { money, moneyInput, parseMoney } from '@/utils/format'
import { today } from '@/utils/date'
import { toast } from '@/hooks/useToast'
import { Card, CardHeader } from '@/components/ui/Card'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { Field, Input } from '@/components/ui/Form'
import { DeleteButton, EmptyState } from '@/components/ui/Misc'
import { Progress } from '@/components/ui/Progress'
import { cn } from '@/lib/cn'

const r0 = (n: number) => money(Math.round(n * 100) / 100).replace(',00', '')
const monthTiny = (k?: string | null) => { if (!k) return '—'; const [y, m] = k.split('-').map(Number); return new Date(y, m - 1, 1).toLocaleDateString('pt-BR', { month: 'short', year: '2-digit' }).replace('. de ', '/').replace('.', '') }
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
function MoneyForm({ item, initial, kind = 'deposito', onClose }: { item: TrousseauItem; initial?: number; kind?: 'deposito' | 'retirada'; onClose: () => void }) {
  const [amount, setAmount] = useState(initial ? moneyInput(initial) : '')
  const [type, setType] = useState<'deposito' | 'retirada'>(kind)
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
              className={cn('flex-1 rounded-full border-2 border-ink py-2 text-sm font-semibold', type === t ? 'bg-ink text-ink-fg' : 'bg-quente')}>{t === 'deposito' ? 'Guardar' : 'Resgatar'}</button>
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

/** Fundos pastel do mova para o ícone de cada caixinha (lavanda, sálvia, creme, rosa). */
const TINTS = ['#EBE4FA', '#D2E5C8', '#FAF1DF', '#DCD1F4', '#F6D6DC', '#E3EED9']
const dateShort = (d: string) => new Date(`${d}T12:00:00`).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' }).replace('.', '')

/** Detalhe de uma caixinha (como no app do Nubank): saldo, meta, Guardar/Resgatar, Comprei, editar, fila e histórico. */
function ItemDetail({ id, onClose, onEdit, onMoney }: { id: string; onClose: () => void; onEdit: (i: TrousseauItem) => void; onMoney: (i: TrousseauItem, kind: 'deposito' | 'retirada', amount?: number) => void }) {
  const t = useTrousseau()
  const entries = useTrousseauEntries().filter((e) => e.itemId === id).sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt))
  const idx = t.rows.findIndex((r) => r.item.id === id)
  const r = t.rows[idx]
  if (!r) return null
  const move = (dir: -1 | 1) => {
    const list = t.rows.map((x) => x.item), j = idx + dir
    if (j < 0 || j >= list.length) return
    ;[list[idx], list[j]] = [list[j], list[idx]]
    list.forEach((x, k) => db.trousseau.update(x.id, { order: k }))
  }
  return (
    <Modal open onClose={onClose} size="sm" title={r.item.name} subtitle="Caixinha do enxoval">
      <div className="space-y-5">
        <div className="flex items-center gap-4">
          <span className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl border-2 border-ink text-3xl" style={{ background: TINTS[idx % TINTS.length] }}>{itemEmoji(r.item.name)}</span>
          <div className="min-w-0">
            <p className="text-sm text-tinta/60">Valor guardado</p>
            <p className="font-serif text-4xl font-bold leading-none tabular-nums">{money(r.saved)}</p>
          </div>
        </div>
        <div>
          <Progress value={r.progress} height={10} color={r.ready ? '#376139' : '#0C0A0E'} />
          <div className="mt-2 flex justify-between text-sm text-tinta/65"><span>Meta {r0(r.item.price)}</span><span>{r.ready ? 'pronto para comprar ✓' : `faltam ${r0(r.left)} · pago em ${monthTiny(r.doneAt)}`}</span></div>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <button onClick={() => onMoney(r.item, 'deposito', r.suggestNow || undefined)} className="inline-flex h-11 items-center justify-center gap-1.5 rounded-full border-2 border-ink bg-lavanda font-semibold text-ink shadow-pixel-sm transition hover:brightness-105"><Plus size={16} /> Guardar</button>
          <button onClick={() => onMoney(r.item, 'retirada')} disabled={r.saved <= 0} className="h-11 rounded-full border-2 border-ink bg-quente font-semibold transition hover:bg-lavanda-100 disabled:opacity-40">Resgatar</button>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button onClick={() => { db.trousseau.update(r.item.id, { bought: true, boughtAt: today() }); toast(`${r.item.name} comprado! 🛍️`, { text: 'Já pode ir separando para a mudança.' }); onClose() }}
            className={cn('inline-flex h-9 items-center gap-1 rounded-full border-2 border-ink px-3 text-sm font-semibold', r.ready ? 'bg-salvia' : 'bg-quente hover:bg-salvia/50')}><Check size={14} /> Comprei</button>
          <button onClick={() => onEdit(r.item)} className="inline-flex h-9 items-center gap-1 rounded-full border-2 border-ink bg-quente px-3 text-sm font-semibold hover:bg-lavanda-100"><Pencil size={13} /> Editar</button>
          {r.item.link && <a href={r.item.link} target="_blank" rel="noreferrer" className="inline-flex h-9 max-w-full items-center gap-1 rounded-full border-2 border-ink bg-lavanda-100 px-3 text-sm font-semibold hover:bg-lavanda"><ExternalLink size={13} className="shrink-0" /><span className="truncate">{domainOf(r.item.link)}</span></a>}
          <span className="ml-auto inline-flex items-center gap-1 text-xs text-tinta/55">fila {idx + 1}/{t.rows.length}
            <button onClick={() => move(-1)} disabled={idx === 0} className="grid h-7 w-7 place-items-center rounded-full border border-ink/20 hover:border-ink disabled:opacity-30" aria-label="Comprar antes"><ArrowUp size={13} /></button>
            <button onClick={() => move(1)} disabled={idx === t.rows.length - 1} className="grid h-7 w-7 place-items-center rounded-full border border-ink/20 hover:border-ink disabled:opacity-30" aria-label="Comprar depois"><ArrowDown size={13} /></button>
          </span>
        </div>
        <div>
          <p className="mb-2 text-sm font-semibold">Histórico</p>
          {entries.length === 0 ? <p className="text-sm text-tinta/55">Nada guardado ainda.</p> : (
            <ul className="divide-y divide-ink/10">
              {entries.map((e) => (
                <li key={e.id} className="flex items-center gap-3 py-2 text-sm">
                  <span className={cn('grid h-8 w-8 place-items-center rounded-full text-xs font-bold', e.type === 'deposito' ? 'bg-salvia/60 text-oliva-600' : 'bg-[#F6D6DC] text-cereja')}>{e.type === 'deposito' ? '+' : '−'}</span>
                  <span className="flex-1">{e.type === 'deposito' ? 'Guardado' : 'Resgatado'} <span className="text-tinta/50">· {dateShort(e.date)}</span></span>
                  <b className={e.type === 'deposito' ? 'text-oliva-600' : 'text-cereja'}>{e.type === 'deposito' ? '+' : '−'}{r0(e.amount)}</b>
                  <button onClick={() => db.trousseauEntries.remove(e.id)} className="text-tinta/30 hover:text-cereja" aria-label="Apagar lançamento"><Undo2 size={13} /></button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </Modal>
  )
}

/**
 * Enxoval no estilo das caixinhas do Nubank: total guardado no topo e um cartão limpo por coisa
 * (emoji num quadrado colorido, nome, valor guardado, meta e barrinha roxa). Tocar abre o detalhe.
 */
export function Trousseau() {
  const t = useTrousseau()
  const [form, setForm] = useState<TrousseauItem | 'new' | null>(null)
  const [paste, setPaste] = useState(false)
  const [open, setOpen] = useState<string | null>(null)
  const [money_, setMoney] = useState<{ item: TrousseauItem; amount?: number; kind: 'deposito' | 'retirada' } | null>(null)

  return (
    <div className="space-y-6">
      {t.rows.length === 0 && t.bought.length === 0 ? (
        <EmptyState title="Nenhuma caixinha ainda" text="Ex.: kit de panelas, televisão, jogo de cama. Ponha o preço que você achou e eu digo quanto guardar e quando dá para comprar."
          action={<div className="flex flex-wrap justify-center gap-2"><Button size="sm" onClick={() => setPaste(true)}><ClipboardList size={14} /> Colar lista</Button><Button size="sm" variant="light" onClick={() => setForm('new')}><Plus size={14} /> Nova caixinha</Button></div>} />
      ) : (
        <>
          {/* topo escuro, como nas outras abas */}
          <section className="flex flex-col gap-5 rounded-[2rem] border-2 border-ink bg-ink p-7 text-ink-fg sm:p-9 lg:flex-row lg:items-center lg:justify-between">
            <div className="min-w-0 flex-1">
              <p className="text-xs uppercase tracking-[0.3em] text-lavanda">enxoval</p>
              <p className="mt-2 text-sm text-ink-fg/70">Total nas caixinhas</p>
              <p className="font-serif text-4xl font-bold tabular-nums sm:text-5xl">{money(t.totalSaved)}</p>
              <div className="mt-3 max-w-md"><Progress value={t.progress} height={8} color="#C3AEEC" track="rgba(246,241,231,0.14)" /></div>
              <p className="mt-2 text-sm text-ink-fg/70">{t.rows.length} {t.rows.length === 1 ? 'caixinha' : 'caixinhas'} · meta de {r0(t.totalPrice)}{t.boughtTotal > 0 && <> · {r0(t.boughtTotal)} já comprado</>}</p>
            </div>
            <div className="flex flex-wrap gap-2 lg:flex-col lg:items-end">
              <button onClick={() => setForm('new')} className="inline-flex h-11 items-center gap-1.5 rounded-full bg-quente px-5 font-semibold text-ink transition hover:bg-lavanda"><Plus size={16} strokeWidth={2.6} /> Nova caixinha</button>
              <button onClick={() => setPaste(true)} className="inline-flex h-11 items-center gap-1.5 rounded-full border-2 border-ink-fg/50 px-5 text-sm font-semibold transition hover:bg-ink-fg/10"><ClipboardList size={15} /> Colar lista</button>
            </div>
          </section>

          {/* caixinhas */}
          {t.rows.length > 0 && (
            <section>
              <h2 className="mb-4 font-serif text-2xl font-bold">Suas caixinhas <span className="font-sans text-sm font-normal text-tinta/55">· toque para guardar ou ver o histórico</span></h2>
              <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 2xl:grid-cols-4">
                {t.rows.map((r, i) => (
                  <button key={r.item.id} onClick={() => setOpen(r.item.id)} aria-label={`Abrir ${r.item.name}`}
                    className="group flex min-w-0 flex-col rounded-3xl border-2 border-ink bg-quente p-4 text-left shadow-pixel transition hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-lift sm:p-5">
                    <span className="grid h-12 w-12 place-items-center rounded-2xl border-2 border-ink text-2xl sm:h-14 sm:w-14 sm:text-3xl" style={{ background: TINTS[i % TINTS.length] }}>{itemEmoji(r.item.name)}</span>
                    <span className="mt-3 line-clamp-2 text-sm font-semibold leading-snug sm:text-base">{r.item.name}</span>
                    <span className="mt-auto pt-3 font-serif text-xl font-bold tabular-nums text-cereja sm:text-2xl">{money(r.saved)}</span>
                    <span className="text-xs text-tinta/55">de {r0(r.item.price)}</span>
                    <span className="mt-2 block"><Progress value={Math.max(r.progress, r.saved > 0 ? 3 : 0)} height={8} color={r.ready ? '#376139' : '#0C0A0E'} /></span>
                    <span className={cn('mt-3 w-fit rounded-full border-2 border-ink px-2 py-0.5 text-[11px] font-semibold', r.ready ? 'bg-salvia' : r.doneAt ? 'bg-lavanda-100' : 'bg-[#F6D6DC] text-cereja')}>{r.ready ? 'pronto para comprar ✓' : r.doneAt ? `pago em ${monthTiny(r.doneAt)}` : 'mais de 10 anos'}</span>
                  </button>
                ))}
              </div>
            </section>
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
        </>
      )}

      {open && <ItemDetail id={open} onClose={() => setOpen(null)} onEdit={(i) => { setOpen(null); setForm(i) }} onMoney={(i, kind, amount) => setMoney({ item: i, kind, amount })} />}
      {paste && <PasteForm onClose={() => setPaste(false)} />}
      {form && <ItemForm initial={form === 'new' ? undefined : form} onClose={() => setForm(null)} />}
      {money_ && <MoneyForm item={money_.item} initial={money_.amount} kind={money_.kind} onClose={() => setMoney(null)} />}
    </div>
  )
}
