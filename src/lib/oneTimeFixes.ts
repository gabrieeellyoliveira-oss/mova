import { useEffect } from 'react'
import { db, vaultSettingsStore } from '@/store/db'
import { syncStatus } from '@/lib/cloudSync'
import { useStore } from '@/store/createStore'
import { toast } from '@/hooks/useToast'
import { KINDS } from '@/data/house'
import type { HouseItem } from '@/types'

/**
 * Ajustes pedidos pela Gabi ao Claude ("faz isso direto pra mim"). O Claude não escreve na conta dela,
 * então cada ajuste vai no código e roda UMA vez, no aparelho dela, depois de os dados da nuvem chegarem.
 * O id fica em `vaultSettings.applied` (sincronizado) para não repetir em outro aparelho.
 */
const FIXES: { id: string; run: () => string | { title: string; text: string } | null }[] = [
  {
    // dez/2026: "eu gostei dessa casa aqui … deixa ela como meta"
    id: 'apredial-13813',
    run: () => {
      const link = 'https://apredial.com.br/imovel/locacao/apartamentos/fortaleza/aldeota/13813'
      vaultSettingsStore.set((p) => ({ ...p, targetRent: 908.83 }))
      if (!db.moveNotes.store.get().some((n) => n.links.includes(link))) {
        db.moveNotes.add({
          kind: 'casa', title: 'Apê 1 quarto na Aldeota (Pereira Filgueiras)', price: 850, total: 908.83, status: 'favorito',
          text: 'Rua Pereira Filgueiras, 2249 · Aldeota · cód. 13813 (A Predial)\n45 m², 1 quarto, 1 banheiro, sala, cozinha e varanda.\nAluguel R$ 850 + IPTU R$ 58,83 = R$ 908,83/mês (sem condomínio no anúncio).',
          links: [link], photos: [], kitchen: 'sim',
        })
      }
      return { title: 'Apê da Aldeota virou a sua meta 🔑', text: 'Moradia total: R$ 908,83 · a casa está na sua pesquisa como favorita.' }
    },
  },
  {
    // dez/2026: "o que eu tenho hoje são: guarda-roupa, cama de casal, ventilador, playground de gato (na sala),
    // cesto de roupa suja, prateleiras pequenas, uma mesa branca com pés de pallet" — entram na Montagem como comprados
    id: 'montagem-tenho-hoje',
    run: () => {
      const items = db.houseItems.store.get()
      const norm = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
      const has = (name: string) => items.some((i) => norm(i.name) === norm(name))
      // o que já estava no plano vira comprado
      ;(['guardaroupa', 'cama'] as const).forEach((kind) => {
        const it = items.find((i) => i.kind === kind)
        if (it) db.houseItems.update(it.id, { status: 'comprado' })
        else db.houseItems.add({ name: kind === 'cama' ? 'Cama de casal' : 'Guarda-roupa', kind, x: kind === 'cama' ? 4.2 : 6.05, z: kind === 'cama' ? 1.5 : 1.15, rot: kind === 'cama' ? 90 : -90, color: KINDS[kind].color, status: 'comprado' })
      })
      const add = (p: Omit<HouseItem, 'id' | 'createdAt' | 'color' | 'status'> & { color?: string }) => {
        if (!has(p.name)) db.houseItems.add({ ...p, color: p.color ?? KINDS[p.kind].color, status: 'comprado' })
      }
      add({ name: 'Kit Playground para Gatos 8 peças (nichos)', kind: 'gato', x: 0.21, z: 4.4, rot: 90, price: 78.9 })
      add({ name: 'Ventilador', kind: 'ventilador', x: 5.45, z: 2.6, rot: 180 })
      add({ name: 'Cesto de roupa suja', kind: 'cesto', x: 6.1, z: 2.62, rot: 0 })
      add({ name: 'Prateleiras pequenas', kind: 'prateleira', x: 3.95, z: 2.84, rot: 180 })
      add({ name: 'Mesa branca com pés de pallet', kind: 'mesa', x: 1.6, z: 0.5, rot: 0, w: 1.0, d: 0.55, color: '#F7F5F0' })
      return { title: 'Suas coisas entraram na casa 🏡', text: 'Guarda-roupa, cama, ventilador, playground do gato, cesto, prateleiras e a mesa de pallet já estão na Montagem.' }
    },
  },
  {
    // dez/2026: "adiciona também, nas caixinhas, o fogão usado, tanquinho usado e geladeira usada"
    // viram caixinhas do Enxoval e saem dos Custos da mudança (para não contar duas vezes); a 1ª recarga de gás fica nos custos
    id: 'enxoval-usados',
    run: () => {
      const norm = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
      const boxes = db.trousseau.store.get()
      let order = boxes.reduce((a, b) => Math.max(a, b.order), -1) + 1
      ;[['Geladeira usada', 700], ['Fogão usado 4 bocas', 300], ['Tanquinho usado', 250]].forEach(([name, price]) => {
        const key = norm(String(name)).split(' ')[0]
        if (!boxes.some((b) => norm(b.name).includes(key))) db.trousseau.add({ name: String(name), price: Number(price), order: order++ })
      })
      const costs = db.vaultCosts.store.get()
      costs.filter((c) => /geladeira|fog[aã]o/i.test(c.name)).forEach((c) => db.vaultCosts.remove(c.id))
      // as panelas já têm caixinha no Enxoval: a "cozinha básica" fica só com pratos, copos e talheres
      costs.filter((c) => /cozinha b[aá]sica/i.test(c.name)).forEach((c) => db.vaultCosts.update(c.id, { name: 'Pratos, copos e talheres', amount: Math.min(c.amount, 150) }))
      if (!costs.some((c) => /g[aá]s/i.test(c.name) && !/fog[aã]o/i.test(c.name))) {
        db.vaultCosts.add({ name: '1ª recarga de gás (botijão)', amount: 120, order: costs.reduce((a, c) => Math.max(a, c.order), 0) + 1 })
      }
      // na Montagem, os mesmos nomes das caixinhas (o painel do móvel mostra a caixinha ligada)
      const items = db.houseItems.store.get()
      const ren = (kind: HouseItem['kind'], name: string, extra: Partial<HouseItem> = {}) => {
        const it = items.find((i) => i.kind === kind && i.status !== 'comprado')
        if (it) db.houseItems.update(it.id, { name, ...extra })
      }
      ren('geladeira', 'Geladeira usada')
      ren('fogao', 'Fogão usado 4 bocas')
      ren('maquina', 'Tanquinho usado', { w: 0.5, d: 0.5, h: 0.9 })
      return { title: 'Caixinhas novas no Enxoval 🛍️', text: 'Geladeira usada, fogão usado e tanquinho usado. Geladeira, fogão e panelas saíram dos Custos da mudança para não contar duas vezes.' }
    },
  },
  {
    // dez/2026: "adiciona esses livros e essas capas à leitura, baixei eles agora" — 9 livros na estante como "quero ler",
    // com as capas tiradas dos próprios arquivos (public/livros) e páginas estimadas pelo tamanho do texto
    id: 'leitura-9-livros',
    run: () => {
      const norm = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()
      const have = new Set(db.books.store.get().map((b) => norm(b.title)))
      const list: [string, string, string, number, string][] = [
        ['Intenso', 'Nathalia Santos', 'intenso', 710, '#0C0A0E'],
        ['Paixão por Contrato', 'Georgia P. S.', 'paixao-por-contrato', 310, '#702335'],
        ['O Algoritmo da Atração', 'Pauline G.', 'o-algoritmo-da-atracao', 240, '#C3AEEC'],
        ['Handsome Devil', 'Jaine Diamond', 'handsome-devil', 650, '#0C0A0E'],
        ['A Bruxa', 'Freida McFadden', 'a-bruxa', 340, '#376139'],
        ['Ansiedade por alto desempenho', 'Mary E. Anderson', 'ansiedade-por-alto-desempenho', 320, '#C3AEEC'],
        ['Abraça o medo e segue em frente', 'Susan Jeffers', 'abraca-o-medo', 210, '#A8CA96'],
        ['Sua opinião foi ignorada com sucesso', 'Tobias Beck', 'sua-opiniao-foi-ignorada', 120, '#C3AEEC'],
        ['Pipeline de Liderança', 'Ram Charan, Stephen Drotter e James Noel', 'pipeline-de-lideranca', 300, '#0C0A0E'],
      ]
      let n = 0
      list.forEach(([title, author, file, pages, coverColor]) => {
        if (have.has(norm(title))) return
        db.books.add({ title, author, cover: `/livros/${file}.webp`, coverColor, pages, currentPage: 0, status: 'quero', favorite: false, quotes: [] })
        n++
      })
      return n ? { title: `${n} livros novos na sua estante 📚`, text: 'Estão em "Quero ler", com as capas. As páginas são uma estimativa: ajuste quando começar.' } : null
    },
  },
]

export function useOneTimeFixes() {
  const sync = useStore(syncStatus)
  useEffect(() => {
    if (sync.state !== 'ok' && sync.state !== 'off') return // espera os dados da nuvem
    const done = new Set(vaultSettingsStore.get().applied ?? [])
    FIXES.filter((f) => !done.has(f.id)).forEach((f) => {
      const msg = f.run()
      vaultSettingsStore.set((p) => ({ ...p, applied: [...new Set([...(p.applied ?? []), f.id])] }))
      if (typeof msg === 'string') toast(msg)
      else if (msg) toast(msg.title, { text: msg.text })
    })
  }, [sync.state])
}
