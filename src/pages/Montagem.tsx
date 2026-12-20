import { lazy, Suspense, useCallback, useState } from 'react'
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Check, ExternalLink, Plus, RotateCcw, RotateCw, Trash2 } from 'lucide-react'
import type { HouseItem, HouseItemKind } from '@/types'
import { db } from '@/store/db'
import { useCollection } from '@/store/collections'
import { useTrousseauEntries, useTrousseauItems } from '@/hooks/useTrousseau'
import { KINDS, ROOMS, guessKind, nameFromLink, roomAt } from '@/data/house'
import { money, parseMoney } from '@/utils/format'
import { Modal } from '@/components/ui/Modal'
import { Field, Input, Select } from '@/components/ui/Form'
import { Button } from '@/components/ui/Button'
import { toast } from '@/hooks/useToast'
import { cn } from '@/lib/cn'

const HouseScene = lazy(() => import('@/components/house/HouseScene'))

const COLORS = ['#B9A6D9', '#C3AEEC', '#A8CA96', '#6E9E5A', '#E8D8C3', '#C89B6D', '#8A5A3B', '#EDE3D2', '#F4F4F2', '#9C9C9C', '#3A3340', '#E8B3BD', '#E9B872', '#5B7DB1']
const r0 = (n: number) => money(Math.round(n)).replace(',00', '')
const norm = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

/** Montagem: o apê da Aldeota em 3D (tipo The Sims) para mobiliar conforme as compras. */
export default function Montagem() {
  const items = useCollection(db.houseItems)
  const boxes = useTrousseauItems()
  const entries = useTrousseauEntries()
  const [selId, setSelId] = useState<string | null>(null)
  const [lowWalls, setLowWalls] = useState(true)
  const [showPlanned, setShowPlanned] = useState(true)
  const [view, setView] = useState<'iso' | 'top' | 'front'>('iso')
  const [viewKey, setViewKey] = useState(0)
  const [adding, setAdding] = useState(false)
  const sel = items.find((i) => i.id === selId)

  const bought = items.filter((i) => i.status === 'comprado')
  const spent = bought.reduce((a, i) => a + (i.price ?? 0), 0)
  const onMove = useCallback((id: string, x: number, z: number) => db.houseItems.update(id, { x: +x.toFixed(2), z: +z.toFixed(2) }), [])
  const setView2 = (v: typeof view) => { setView(v); setViewKey((k) => k + 1) }

  /** Caixinha do enxoval ligada ao móvel (mesmo nome, ou o mesmo tipo pelo nome). */
  const boxFor = (it: HouseItem) => boxes.find((b) => norm(b.name) === norm(it.name)) ?? boxes.find((b) => norm(it.name).includes(norm(b.name)) || norm(b.name).includes(norm(it.name)))
  const savedOf = (id: string) => entries.filter((e) => e.itemId === id).reduce((a, e) => a + (e.type === 'retirada' ? -e.amount : e.amount), 0)

  const byRoom = ROOMS.map((r) => ({ room: r, list: items.filter((i) => roomAt(i.x, i.z)?.id === r.id) })).filter((g) => g.list.length)

  return (
    <div className="space-y-6">
      <section className="flex flex-col gap-5 rounded-[1.75rem] border-2 border-ink bg-ink px-6 py-7 text-ink-fg sm:flex-row sm:items-center sm:justify-between sm:px-9">
        <div className="min-w-0">
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-lavanda">Montagem</p>
          <h1 className="mt-2 font-serif text-3xl font-bold tracking-tight sm:text-4xl">Meu apê em 3D</h1>
          <p className="mt-2 max-w-xl text-sm text-ink-fg/75">Apê da Aldeota · 45 m². Os móveis transparentes são o plano; quando você compra, eles ficam de verdade. Arraste para mudar de lugar.</p>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-4">
          <div>
            <p className="font-serif text-3xl font-bold text-lavanda">{bought.length}<span className="font-sans text-sm font-normal text-ink-fg/70"> de {items.length} comprados</span></p>
            {spent > 0 && <p className="text-xs text-ink-fg/60">{r0(spent)} em móveis</p>}
          </div>
          <Button onClick={() => setAdding(true)}><Plus size={16} /> Adicionar móvel</Button>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0">
          <div className="relative h-[440px] overflow-hidden rounded-[1.6rem] border-2 border-ink bg-creme shadow-pixel sm:h-[600px]">
            <Suspense fallback={<div className="grid h-full place-items-center text-sm text-tinta/60">Montando o apê…</div>}>
              <HouseScene key={viewKey} items={items} selectedId={selId} onSelect={setSelId} onMove={onMove} lowWalls={lowWalls} showPlanned={showPlanned} view={view} />
            </Suspense>
            <div className="pointer-events-none absolute inset-x-3 top-3 flex flex-wrap gap-2">
              {([['iso', '3D'], ['top', 'De cima'], ['front', 'Da rua']] as const).map(([v, l]) => (
                <button key={v} type="button" onClick={() => setView2(v)} className={cn('pointer-events-auto rounded-full border border-ink px-3 py-1 text-xs font-semibold shadow-pixel-sm', view === v ? 'bg-lavanda' : 'bg-quente')}>{l}</button>
              ))}
              <button type="button" onClick={() => setLowWalls((x) => !x)} className="pointer-events-auto rounded-full border border-ink bg-quente px-3 py-1 text-xs font-semibold shadow-pixel-sm">{lowWalls ? 'Paredes altas' : 'Paredes baixas'}</button>
              <button type="button" onClick={() => setShowPlanned((x) => !x)} className="pointer-events-auto rounded-full border border-ink bg-quente px-3 py-1 text-xs font-semibold shadow-pixel-sm">{showPlanned ? 'Só o que comprei' : 'Mostrar o plano'}</button>
            </div>
            <p className="pointer-events-none absolute bottom-3 left-3 right-3 text-[11px] text-tinta/55">Gire com um dedo (ou o mouse), dê zoom com dois dedos. Toque num móvel para escolher e arraste para mover.</p>
          </div>
          <p className="mt-2 text-xs text-tinta/55">A planta é aproximada: o anúncio não tem planta, então os cômodos foram montados a partir das fotos. Na visita, confira as medidas e eu ajusto.</p>
        </div>

        <aside className="min-w-0 space-y-4">
          {sel ? <ItemPanel key={sel.id} it={sel} box={boxFor(sel)} saved={(id) => savedOf(id)} onClose={() => setSelId(null)} /> : (
            <div className="rounded-[1.6rem] border-2 border-ink bg-quente p-5 shadow-pixel">
              <h2 className="font-serif text-lg font-bold">Móveis da casa</h2>
              <p className="mt-1 text-xs text-tinta/55">Toque num móvel (aqui ou no 3D) para mover, girar, mudar a cor ou marcar como comprado.</p>
              <div className="mt-3 space-y-4">
                {byRoom.map(({ room, list }) => (
                  <div key={room.id}>
                    <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-tinta/50">{room.name}</p>
                    <ul className="mt-1.5 space-y-1">
                      {list.map((i) => (
                        <li key={i.id}>
                          <button type="button" onClick={() => setSelId(i.id)} className="flex w-full items-center gap-2 rounded-xl px-2 py-1.5 text-left text-sm hover:bg-lavanda-100">
                            <span>{KINDS[i.kind].emoji}</span>
                            <span className="min-w-0 flex-1 truncate">{i.name}</span>
                            <span className={cn('shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold', i.status === 'comprado' ? 'bg-salvia-200 text-oliva' : 'bg-lavanda-100')}>{i.status === 'comprado' ? 'comprado' : 'plano'}</span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          )}
        </aside>
      </div>
      <AddItem open={adding} onClose={() => setAdding(false)} onAdded={(id) => setSelId(id)} />
    </div>
  )
}

function ItemPanel({ it, box, saved, onClose }: { it: HouseItem; box?: { id: string; name: string; price: number; bought?: boolean }; saved: (id: string) => number; onClose: () => void }) {
  const k = KINDS[it.kind]
  const up = (p: Partial<HouseItem>) => db.houseItems.update(it.id, p)
  const nudge = (dx: number, dz: number) => up({ x: +(it.x + dx).toFixed(2), z: +(it.z + dz).toFixed(2) })
  const [w, setW] = useState(String(it.w ?? k.w).replace('.', ','))
  const [d, setD] = useState(String(it.d ?? k.d).replace('.', ','))
  const [h, setH] = useState(String(it.h ?? k.h).replace('.', ','))
  const [price, setPrice] = useState(it.price ? String(it.price).replace('.', ',') : '')
  const saveSize = () => up({ w: parseMoney(w) || k.w, d: parseMoney(d) || k.d, h: parseMoney(h) || k.h })
  const room = roomAt(it.x, it.z)
  const arrow = 'grid h-9 w-9 place-items-center rounded-xl border-2 border-ink bg-quente hover:bg-lavanda-100'
  return (
    <div className="rounded-[1.6rem] border-2 border-ink bg-quente p-5 shadow-pixel">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-tinta/50">{k.emoji} {k.label}{room ? ` · ${room.name}` : ''}</p>
          <input value={it.name} onChange={(e) => up({ name: e.target.value })} className="mt-1 w-full bg-transparent font-serif text-lg font-bold outline-none focus:underline" aria-label="Nome do móvel" />
        </div>
        <button type="button" onClick={onClose} className="shrink-0 text-xs font-semibold text-tinta/55 hover:text-ink">Fechar</button>
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        {it.status === 'comprado'
          ? <button type="button" onClick={() => up({ status: 'planejado' })} className="rounded-full bg-salvia-200 px-3 py-1.5 text-xs font-semibold text-oliva">Comprado ✓ <span className="font-normal text-tinta/55">· desfazer</span></button>
          : <button type="button" onClick={() => { up({ status: 'comprado' }); toast(`${it.name} entrou na casa 🏡`) }} className="inline-flex items-center gap-1 rounded-full border-2 border-ink bg-lavanda px-3 py-1.5 text-xs font-semibold"><Check size={13} /> Comprei</button>}
        {it.link && <a href={it.link} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-full border border-ink px-3 py-1.5 text-xs font-semibold hover:bg-lavanda-100">Ver na loja <ExternalLink size={12} /></a>}
      </div>
      {box && <p className="mt-3 rounded-xl bg-lavanda-100 px-3 py-2 text-xs">🛍️ Caixinha "{box.name}": {box.bought ? 'comprado ✓' : `${r0(saved(box.id))} de ${r0(box.price)}`}</p>}

      <p className="mb-1.5 mt-4 text-xs font-semibold text-tinta/70">Mover e girar</p>
      <div className="flex items-center gap-3">
        <div className="grid grid-cols-3 gap-1">
          <span /><button type="button" className={arrow} onClick={() => nudge(0, -0.1)} aria-label="Para a rua"><ArrowUp size={15} /></button><span />
          <button type="button" className={arrow} onClick={() => nudge(-0.1, 0)} aria-label="Para a esquerda"><ArrowLeft size={15} /></button>
          <button type="button" className={arrow} onClick={() => nudge(0, 0.1)} aria-label="Para os fundos"><ArrowDown size={15} /></button>
          <button type="button" className={arrow} onClick={() => nudge(0.1, 0)} aria-label="Para a direita"><ArrowRight size={15} /></button>
        </div>
        <div className="flex flex-col gap-1">
          <button type="button" className="inline-flex items-center gap-1 rounded-xl border-2 border-ink px-2.5 py-1.5 text-xs font-semibold hover:bg-lavanda-100" onClick={() => up({ rot: (it.rot + 90) % 360 })}><RotateCcw size={13} /> Girar 90°</button>
          <button type="button" className="inline-flex items-center gap-1 rounded-xl border-2 border-ink px-2.5 py-1.5 text-xs font-semibold hover:bg-lavanda-100" onClick={() => up({ rot: (it.rot - 15 + 360) % 360 })}><RotateCw size={13} /> 15°</button>
        </div>
      </div>
      <p className="mt-1 text-[11px] text-tinta/50">10 cm por toque · ↑ é o lado da rua</p>

      <p className="mb-1.5 mt-4 text-xs font-semibold text-tinta/70">Cor</p>
      <div className="flex flex-wrap gap-1.5">
        {COLORS.map((c) => (
          <button key={c} type="button" onClick={() => up({ color: c })} className={cn('h-7 w-7 rounded-full border-2', it.color === c ? 'border-ink ring-2 ring-lavanda' : 'border-ink/30')} style={{ background: c }} aria-label={`Cor ${c}`} />
        ))}
      </div>

      <p className="mb-1.5 mt-4 text-xs font-semibold text-tinta/70">Medidas (m) e preço</p>
      <div className="grid grid-cols-3 gap-2">
        <Input value={w} onChange={(e) => setW(e.target.value)} onBlur={saveSize} inputMode="decimal" aria-label="Largura" placeholder="larg." />
        <Input value={d} onChange={(e) => setD(e.target.value)} onBlur={saveSize} inputMode="decimal" aria-label="Profundidade" placeholder="prof." />
        <Input value={h} onChange={(e) => setH(e.target.value)} onBlur={saveSize} inputMode="decimal" aria-label="Altura" placeholder="alt." />
      </div>
      <p className="mt-1 text-[11px] text-tinta/50">largura · profundidade · altura (ex.: 1,90)</p>
      <Input className="mt-2" value={price} onChange={(e) => setPrice(e.target.value)} onBlur={() => up({ price: parseMoney(price) || undefined })} inputMode="decimal" placeholder="Preço (R$)" aria-label="Preço" />
      <Input className="mt-2" value={it.link ?? ''} onChange={(e) => up({ link: e.target.value.trim() || undefined })} placeholder="Link da loja (Shopee, Magalu…)" aria-label="Link da loja" />

      <button type="button" onClick={() => { db.houseItems.remove(it.id); onClose() }} className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-cereja hover:underline"><Trash2 size={13} /> Tirar da casa</button>
    </div>
  )
}

function AddItem({ open, onClose, onAdded }: { open: boolean; onClose: () => void; onAdded: (id: string) => void }) {
  const [link, setLink] = useState('')
  const [name, setName] = useState('')
  const [kind, setKind] = useState<HouseItemKind>('outro')
  const [room, setRoom] = useState('sala')
  const [price, setPrice] = useState('')
  const [bought, setBought] = useState(true)
  const reset = () => { setLink(''); setName(''); setKind('outro'); setPrice(''); setBought(true) }
  const onLink = (v: string) => {
    setLink(v)
    const n = nameFromLink(v)
    if (n && !name) { setName(n); setKind(guessKind(n)) }
  }
  const save = () => {
    const r = ROOMS.find((x) => x.id === room)!
    const k = KINDS[kind]
    const l = link.trim() ? (/^https?:\/\//i.test(link.trim()) ? link.trim() : `https://${link.trim()}`) : undefined
    const it = db.houseItems.add({ name: name.trim() || k.label, kind, x: +(r.x + r.w / 2).toFixed(2), z: +(r.z + r.d / 2).toFixed(2), rot: 0, color: k.color, link: l, price: parseMoney(price) || undefined, status: bought ? 'comprado' : 'planejado' })
    toast(`${it.name} entrou na casa 🏡`)
    onAdded(it.id)
    reset()
    onClose()
  }
  return (
    <Modal open={open} onClose={onClose} title="Adicionar móvel" subtitle="Cole o link do que você comprou; ele aparece no meio do cômodo e você arrasta para o lugar.">
      <div className="space-y-4">
        <Field label="Link da loja (opcional)"><Input value={link} onChange={(e) => onLink(e.target.value)} placeholder="https://shopee.com.br/…" /></Field>
        <Field label="Nome"><Input value={name} onChange={(e) => { setName(e.target.value); if (kind === 'outro') setKind(guessKind(e.target.value)) }} placeholder="Ex.: Rack pés palito 1,40 m" /></Field>
        <Field label="O que é" group>
          <div className="flex flex-wrap gap-1.5">
            {(Object.keys(KINDS) as HouseItemKind[]).map((k) => (
              <button key={k} type="button" onClick={() => setKind(k)} className={cn('rounded-full border px-2.5 py-1 text-xs font-semibold', kind === k ? 'border-ink bg-lavanda' : 'border-ink/20 bg-quente hover:bg-lavanda-100')}>{KINDS[k].emoji} {KINDS[k].label}</button>
            ))}
          </div>
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Cômodo"><Select value={room} onChange={(e) => setRoom(e.target.value)}>{ROOMS.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}</Select></Field>
          <Field label="Preço (R$)"><Input value={price} onChange={(e) => setPrice(e.target.value)} inputMode="decimal" placeholder="0,00" /></Field>
        </div>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={bought} onChange={(e) => setBought(e.target.checked)} className="h-4 w-4 accent-[#376139]" /> Já comprei (aparece sólido)</label>
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>Cancelar</Button>
          <Button onClick={save} disabled={!name.trim() && kind === 'outro'}>Colocar na casa</Button>
        </div>
      </div>
    </Modal>
  )
}
