import { useMemo } from 'react'
import type { TrousseauItem } from '@/types'
import { db } from '@/store/db'
import { useCollection } from '@/store/collections'
import { SAVE_CAP, useVault } from '@/hooks/useData'
import { monthKey, today } from '@/utils/date'

export const useTrousseauItems = () => useCollection(db.trousseau)
export const useTrousseauEntries = () => useCollection(db.trousseauEntries)

const addMonths = (k: string, n: number) => { const [y, m] = k.split('-').map(Number); const d = new Date(y, m - 1 + n, 1); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}` }
const monthsBetween = (a: string, b: string) => { const [ya, ma] = a.split('-').map(Number); const [yb, mb] = b.split('-').map(Number); return (yb - ya) * 12 + (mb - ma) }
const round50 = (n: number) => Math.ceil(n / 50) * 50

/** Ícone pelo nome da caixinha (sem precisar escolher). */
export function itemEmoji(name: string) {
  const n = name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
  const map: [RegExp, string][] = [
    [/mesa|cadeira/, '🪑'], [/rack|sofa|poltrona|guarda|armario|estante|movel/, '🛋️'],
    [/panela|frigideira|cozinha|utensil/, '🍳'], [/tv|televis/, '📺'], [/cama|lencol|edredom|travesseiro|colch/, '🛏️'],
    [/toalha|banho/, '🧺'], [/prato|talher|copo|xicara|loua|louca/, '🍽️'], [/micro|forno|air ?fryer|fritadeira/, '♨️'],
    [/geladeira|freezer/, '🧊'], [/fogao|gas/, '🔥'], [/ventilador|ar condicionado/, '🌀'], [/maquina|lavar|tanquinho/, '🫧'],
    [/cortina|tapete|decor|quadro|espelho|luminaria|abajur/, '🪴'],
    [/liquidificador|cafeteira|sanduicheira|batedeira|eletro/, '🔌'], [/limpeza|vassoura|rodo|balde/, '🧹'],
  ]
  return map.find(([r]) => r.test(n))?.[1] ?? '🛍️'
}

/**
 * Plano do enxoval: as caixinhas são enchidas na ordem da fila com o valor do mês.
 * Diz em que mês cada coisa fica paga e se dá tempo de comprar antes da mudança
 * (até `leadDays` dias antes da data de saída do cofre).
 */
export function useTrousseau() {
  const items = useTrousseauItems()
  const entries = useTrousseauEntries()
  const v = useVault()
  return useMemo(() => {
    const now = monthKey(today())
    const savedOf = (id: string) => entries.filter((e) => e.itemId === id).reduce((a, e) => a + (e.type === 'deposito' ? e.amount : -e.amount), 0)
    const ordered = [...items].sort((a, b) => a.order - b.order || a.createdAt.localeCompare(b.createdAt))
    const active = ordered.filter((i) => !i.bought).map((i) => ({ item: i, saved: Math.max(0, savedOf(i.id)) }))
    const bought = ordered.filter((i) => i.bought)
    const totalPrice = active.reduce((a, x) => a + x.item.price, 0)
    const totalSaved = active.reduce((a, x) => a + Math.min(x.saved, x.item.price), 0)
    const totalNeed = Math.max(0, totalPrice - totalSaved)
    const thisMonth = entries.filter((e) => monthKey(e.date) === now && items.some((i) => i.id === e.itemId && !i.bought))
      .reduce((a, e) => a + (e.type === 'deposito' ? e.amount : -e.amount), 0)

    // comprar tudo até N dias antes da mudança
    const leadDays = v.settings.trousseauLeadDays ?? 30
    let deadline: string | undefined
    if (v.targetDate) { const d = new Date(`${v.targetDate}T12:00:00`); d.setDate(d.getDate() - leadDays); deadline = d.toISOString().slice(0, 10) }
    const deadlineMonth = deadline ? monthKey(deadline) : undefined

    // quanto por mês: o que ela escolheu ou o que sobra até R$ 1.000 depois da parcela do cofre
    const vaultParcel = v.remaining > 0 ? v.neededPerMonth ?? 0 : 0
    const suggested = Math.min(SAVE_CAP, Math.max(100, Math.floor((SAVE_CAP - vaultParcel) / 50) * 50))
    const monthly = Math.min(SAVE_CAP, v.settings.trousseauMonthly && v.settings.trousseauMonthly > 0 ? v.settings.trousseauMonthly : suggested)

    // simulação: mês a mês, enche as caixinhas na ordem
    const simulate = (perMonth: number) => {
      const left = active.map((x) => Math.max(0, x.item.price - x.saved))
      const doneAt: (string | null)[] = left.map((l) => (l <= 0 ? now : null))
      const split: number[] = left.map(() => 0)
      for (let m = 0; m < 120 && doneAt.some((d) => d === null); m++) {
        let budget = m === 0 ? Math.max(0, perMonth - Math.max(0, thisMonth)) : perMonth
        for (let i = 0; i < left.length && budget > 0; i++) {
          if (left[i] <= 0) continue
          const put = Math.min(left[i], budget)
          left[i] -= put; budget -= put
          if (m === 0) split[i] += put
          if (left[i] <= 0.005) doneAt[i] = addMonths(now, m)
        }
      }
      const lastMonth = doneAt.reduce<string | null>((a, d) => (d && (!a || d > a) ? d : a), null)
      return { doneAt, split, lastMonth, allDone: doneAt.every((d) => d !== null) }
    }
    const plan = simulate(monthly)
    const late = !!deadlineMonth && (!plan.allDone || (plan.lastMonth ?? '') > deadlineMonth)
    // quanto precisaria por mês para comprar tudo até o prazo (contando este mês)
    let neededToDeadline: number | null = null
    if (deadlineMonth && totalNeed > 0) {
      const months = Math.max(1, monthsBetween(now, deadlineMonth) + 1)
      neededToDeadline = round50((totalNeed + Math.max(0, thisMonth)) / months)
    }

    const rows = active.map((x, i) => ({
      item: x.item, saved: x.saved, left: Math.max(0, x.item.price - x.saved),
      progress: x.item.price > 0 ? Math.min(100, (x.saved / x.item.price) * 100) : 0,
      doneAt: plan.doneAt[i], suggestNow: Math.round(plan.split[i] * 100) / 100,
      late: !!deadlineMonth && (!plan.doneAt[i] || plan.doneAt[i]! > deadlineMonth),
      ready: x.saved >= x.item.price && x.item.price > 0,
    }))
    const boughtTotal = bought.reduce((a, i) => a + i.price, 0)
    // data da mudança com o enxoval: o cofre pronto E o enxoval comprado (mês seguinte ao último + o prazo de antecedência)
    let enxovalMoveDate: string | undefined
    if (totalNeed > 0 && plan.allDone && plan.lastMonth) {
      const [y, m] = plan.lastMonth.split('-').map(Number)
      const d = new Date(y, m, 1); d.setDate(d.getDate() + leadDays)
      if (d.getDate() !== 1) d.setMonth(d.getMonth() + 1, 1) // muda sempre num dia 1º
      enxovalMoveDate = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`
    }
    const moveDate = [v.targetDate, enxovalMoveDate].filter(Boolean).sort().pop()
    return {
      rows, bought, totalPrice, totalSaved, totalNeed, thisMonth, monthly, suggested, isSuggested: !(v.settings.trousseauMonthly && v.settings.trousseauMonthly > 0),
      vaultParcel, deadline, leadDays, plan, late, neededToDeadline, boughtTotal, savedOf,
      moveDate, enxovalMoveDate, vaultDate: v.targetDate,
      progress: totalPrice > 0 ? (totalSaved / totalPrice) * 100 : 0,
      simulate,
    }
  }, [items, entries, v])
}

export const nextOrder = (items: TrousseauItem[]) => (items.length ? Math.max(...items.map((i) => i.order)) + 1 : 0)
