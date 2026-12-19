import { useEffect } from 'react'
import { db, vaultSettingsStore } from '@/store/db'
import { syncStatus } from '@/lib/cloudSync'
import { useStore } from '@/store/createStore'
import { toast } from '@/hooks/useToast'

/**
 * Ajustes pedidos pela Gabi ao Claude ("faz isso direto pra mim"). O Claude não escreve na conta dela,
 * então cada ajuste vai no código e roda UMA vez, no aparelho dela, depois de os dados da nuvem chegarem.
 * O id fica em `vaultSettings.applied` (sincronizado) para não repetir em outro aparelho.
 */
const FIXES: { id: string; run: () => string | null }[] = [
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
      return 'Apê da Aldeota virou a sua meta 🔑'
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
      if (msg) toast(msg, { text: 'Moradia total: R$ 908,83 · a casa está na sua pesquisa como favorita.' })
    })
  }, [sync.state])
}
