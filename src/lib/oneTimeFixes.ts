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
