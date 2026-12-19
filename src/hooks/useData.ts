/**
 * Hooks de leitura das coleções + seletores derivados.
 * Componentes devem usar estes hooks (e as ações em `db`) em vez de tocar
 * no armazenamento diretamente.
 */
import { useMemo } from 'react'
import { db, settingsStore, vaultSettingsStore } from '@/store/db'
import { useCollection } from '@/store/collections'
import { useStore } from '@/store/createStore'
import { monthKey, startOfWeek, today, weekDays } from '@/utils/date'
import { ratio } from '@/utils/format'
import type { Goal, Habit, MoveNote, Transaction, VaultCost, VaultEntry, VaultSettings } from '@/types'

export const useSettings = () => useStore(settingsStore)

/** Renda fixa da Gabi: salário R$ 2.185 e vale-alimentação R$ 500 (editáveis em Finanças e Sair de casa). */
export function useIncome(month?: string) {
  const s = useSettings()
  const base = s.salary ?? 2185
  const at = month ?? monthKey(today())
  const change = s.salaryChange && s.salaryChange.salary > 0 ? s.salaryChange : undefined
  // salário do mês: o novo a partir do mês em que ela passa a recebê-lo
  const salary = change && at >= change.from ? change.salary : base
  const voucher = s.mealVoucher ?? 500
  return { salary, voucher, total: salary + voucher, payday: s.payday ?? 5, card: s.creditCard ?? 0, base, change, upcoming: change && monthKey(today()) < change.from ? change : undefined }
}
export const useEvents = () => useCollection(db.events)
export const useTasks = () => useCollection(db.tasks)
export const useTransactions = () => useCollection(db.transactions)
export const useFinancialGoals = () => useCollection(db.financialGoals)
export const useExperiences = () => useCollection(db.experiences)
export const useVaultEntries = () => useCollection(db.vaultEntries)
export const useVaultCosts = () => useCollection(db.vaultCosts)
export const useVaultSettings = () => useStore(vaultSettingsStore)
export const useCourses = () => useCollection(db.courses)
export const useFocusSessions = () => useCollection(db.focusSessions)
export const useBooks = () => useCollection(db.books)
export const useGoals = () => useCollection(db.goals)
export const useHabits = () => useCollection(db.habits)
export const usePriorities = () => useCollection(db.priorities)
export const useNotes = () => useCollection(db.notes)
export const useWorkouts = () => useCollection(db.workouts)
export const useBodyCheckins = () => useCollection(db.bodyCheckins)
export const useJournal = () => useCollection(db.journal)
export const useMoveNotes = () => useCollection(db.moveNotes)
export const useJournalFolders = () => useCollection(db.journalFolders)
export const useMonthlyBills = () => useCollection(db.monthlyBills)
export const useDegrees = () => useCollection(db.degrees)
export const useAssignments = () => useCollection(db.assignments)
export const useDisciplines = () => useCollection(db.disciplines)

/* ---------- seletores puros ---------- */

export const goalProgress = (g: Goal) =>
  g.status === 'concluida' ? 100 : g.steps.length ? ratio(g.steps.filter((s) => s.done).length, g.steps.length) : g.manualProgress

export const sumBy = (list: Transaction[], type: Transaction['type']) =>
  list.filter((t) => t.type === type).reduce((a, t) => a + t.amount, 0)


export const habitWeekCount = (h: Habit, ref = today()) => {
  const days = new Set(weekDays(ref))
  return h.log.filter((d) => days.has(d)).length
}

/* ---------- hooks derivados ---------- */

export function useFinanceSummary() {
  const tx = useTransactions()
  const settings = useSettings()
  return useMemo(() => {
    const month = monthKey(today())
    const monthTx = tx.filter((t) => monthKey(t.date) === month)
    const income = sumBy(monthTx, 'receita')
    const expenses = sumBy(monthTx, 'despesa')
    const balance = sumBy(tx, 'receita') - sumBy(tx, 'despesa')
    const budgetLeft = settings.monthlyBudget - expenses
    return { monthTx, income, expenses, balance, budgetLeft, budget: settings.monthlyBudget, budgetUsed: ratio(expenses, settings.monthlyBudget) }
  }, [tx, settings.monthlyBudget])
}

/** Tudo de um mês (`AAAA-MM`): movimentações, entradas (salário x extras), gastos e contas já pagas. */
export function useMonthFinance(month: string) {
  const tx = useTransactions()
  return useMemo(() => {
    const monthTx = tx.filter((t) => monthKey(t.date) === month)
    const incomeTx = monthTx.filter((t) => t.type === 'receita')
    // o salário lançado pelo botão "Salário do mês" vale como o salário do mês; sem ele, conta a categoria Salário
    const marked = incomeTx.filter((t) => t.income === 'salario')
    const salaryReceived = (marked.length ? marked : incomeTx.filter((t) => t.category === 'Salário' && !t.income)).reduce((a, t) => a + t.amount, 0)
    const income = incomeTx.reduce((a, t) => a + t.amount, 0)
    const expenses = monthTx.filter((t) => t.type === 'despesa').reduce((a, t) => a + t.amount, 0)
    const billsPaid = monthTx.filter((t) => t.billId && t.type === 'despesa').reduce((a, t) => a + t.amount, 0)
    const paid = new Set(monthTx.filter((t) => t.billId).map((t) => t.billId!))
    return { monthTx, income, salaryReceived, extras: income - salaryReceived, expenses, billsPaid, paid }
  }, [tx, month])
}

export function useMonthlySeries(months = 6, until?: string) {
  const tx = useTransactions()
  return useMemo(() => {
    const now = until ? new Date(Number(until.slice(0, 4)), Number(until.slice(5, 7)) - 1, 1) : new Date()
    return Array.from({ length: months }, (_, i) => {
      const d = new Date(now.getFullYear(), now.getMonth() - (months - 1 - i), 1)
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
      const list = tx.filter((t) => monthKey(t.date) === key)
      const receitas = sumBy(list, 'receita')
      const despesas = sumBy(list, 'despesa')
      return {
        key,
        mes: d.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', ''),
        receitas: Math.round(receitas),
        despesas: Math.round(despesas),
        contas: Math.round(list.filter((t) => t.type === 'despesa' && t.billId).reduce((a, t) => a + t.amount, 0)),
        outros: Math.round(list.filter((t) => t.type === 'despesa' && !t.billId).reduce((a, t) => a + t.amount, 0)),
        saldo: Math.round(receitas - despesas),
      }
    })
  }, [tx, months, until])
}

export function useStudyWeek() {
  const sessions = useFocusSessions()
  const settings = useSettings()
  return useMemo(() => {
    const ws = startOfWeek(today())
    const days = weekDays(today())
    const week = sessions.filter((s) => s.date >= ws && s.date <= days[6])
    const minutes = week.reduce((a, s) => a + s.minutes, 0)
    const perDay = days.map((d) => ({ date: d, minutes: week.filter((s) => s.date === d).reduce((a, s) => a + s.minutes, 0) }))
    const totalMinutes = sessions.reduce((a, s) => a + s.minutes, 0)
    return { minutes, hours: minutes / 60, perDay, goalHours: settings.weeklyStudyHours, progress: ratio(minutes, settings.weeklyStudyHours * 60), totalMinutes }
  }, [sessions, settings.weeklyStudyHours])
}

export const vaultNet = (e: Pick<VaultEntry, 'type' | 'amount'>) => (e.type === 'deposito' ? e.amount : -e.amount)

/** Custos fixos padrão de quando ela sair (o aluguel vem do "aluguel alvo"). */
export const DEFAULT_LIVING_COSTS = [
  { id: 'luz', name: 'Luz', amount: 150 },
  { id: 'internet', name: 'Internet', amount: 100 },
  { id: 'gas', name: 'Gás', amount: 30 },
  { id: 'transporte', name: 'Transporte e outros', amount: 170 },
]
export const AUTO_DEPOSIT = 'auto-caucao'
export const AUTO_RENT = 'auto-aluguel'
export const isAutoName = (n: string) => /cau[cç][aã]o|primeiro aluguel/i.test(n)
/** Meta do cofre = caução (aluguel × mult) + primeiro aluguel + custos próprios. */
/**
 * Liga a pesquisa (moveNotes) aos custos: favorito/comprado com preço vira o valor previsto;
 * comprado marca o item como já pago (sai da meta). Os custos salvos não mudam.
 */
export function linkCosts(costs: VaultCost[], notes: MoveNote[]) {
  return costs.map((c) => {
    const linked = notes.filter((n) => n.costId === c.id && n.status !== 'descartado')
    const bought = linked.find((n) => n.status === 'comprado')
    const priced = bought?.price ? bought : linked.find((n) => n.status === 'favorito' && n.price)
    return { ...c, amount: priced?.price ?? c.amount, bought: !!bought, noteId: (bought ?? priced ?? linked[0])?.id, fromNote: !!priced }
  })
}
export const vaultTarget = (costs: VaultCost[], s: VaultSettings, notes: MoveNote[] = []) => {
  const rent = s.targetRent ?? 1000
  return rent * (s.depositMultiplier ?? 1) + rent + linkCosts(costs.filter((c) => !isAutoName(c.name)), notes).filter((c) => !c.bought).reduce((a, c) => a + c.amount, 0)
}

/** Meses guardando `save` (a partir deste mês) até cobrir a meta, partindo do saldo do início do mês. */
/** Teto da parcela: a Gabi não consegue guardar mais que R$ 1.000 por mês. */
export const SAVE_CAP = 1000
/** Sugestão do mova: 20% da renda (salário + VA), arredondado de 50 em 50, entre R$ 100 e R$ 1.000. */
export const suggestedSave = (income: number) => Math.min(SAVE_CAP, Math.max(100, Math.round((income * 0.2) / 50) * 50))
export const monthsToSave = (target: number, startBalance: number, save: number) => Math.max(1, Math.ceil(Math.max(0, target - startBalance) / save))
/** Data de saída: o 1º dia do mês seguinte ao último mês guardando (ex.: guardar nov–jan → sai em 01/fev). */
export const moveDateAfter = (months: number, now = new Date()) => {
  const d = new Date(now.getFullYear(), now.getMonth() + months, 1)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`
}

/**
 * Resumo do cofre "Sair de casa": a meta é Caução (aluguel alvo × 1/2/3) + Primeiro aluguel (AUTO)
 * + os outros custos da mudança; o saldo vai cobrindo os itens na ordem.
 */
export function useVault() {
  const entries = useVaultEntries()
  const costs = useVaultCosts()
  const notes = useMoveNotes()
  const settings = useVaultSettings()
  const income = useIncome().total
  return useMemo(() => {
    const sorted = [...entries].sort((a, b) => a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt))
    const saved = sorted.reduce((a, e) => a + vaultNet(e), 0)
    const rent = settings.targetRent ?? 1000
    const mult = settings.depositMultiplier ?? 1
    // IPTU já entra na moradia total (aluguel + condomínio + IPTU): não descontar duas vezes
    const livingCosts = (settings.livingCosts ?? DEFAULT_LIVING_COSTS).filter((c) => c.id !== 'iptu' && !/iptu/i.test(c.name))
    // Caução e Primeiro aluguel são calculados pelo aluguel alvo (itens antigos com esses nomes ficam guardados, mas não somam)
    const autoCosts = [
      { id: AUTO_DEPOSIT, name: `Caução (${mult}x)`, amount: rent * mult, order: -2, createdAt: '', auto: true, bought: false, fromNote: false, noteId: undefined as string | undefined },
      { id: AUTO_RENT, name: 'Primeiro aluguel', amount: rent, order: -1, createdAt: '', auto: true, bought: false, fromNote: false, noteId: undefined as string | undefined },
    ]
    const ownCosts = linkCosts([...costs].filter((c) => !isAutoName(c.name)).sort((a, b) => a.order - b.order), notes).map((c) => ({ ...c, auto: false }))
    const orderedCosts = [...autoCosts, ...ownCosts]
    // itens já comprados saem da meta (já foram pagos)
    const target = orderedCosts.filter((c) => !c.bought).reduce((a, c) => a + c.amount, 0)
    const boughtTotal = orderedCosts.filter((c) => c.bought).reduce((a, c) => a + c.amount, 0)
    const remaining = Math.max(0, target - saved)
    const progress = ratio(saved, target)

    // série mensal (do primeiro depósito até hoje)
    const now = new Date()
    const firstKey = sorted[0] ? monthKey(sorted[0].date) : monthKey(today())
    const [fy, fm] = firstKey.split('-').map(Number)
    const months: { key: string; mes: string; liquido: number; saldo: number }[] = []
    let acc = 0
    for (let d = new Date(fy, fm - 1, 1); d <= now; d = new Date(d.getFullYear(), d.getMonth() + 1, 1)) {
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
      const liquido = sorted.filter((e) => monthKey(e.date) === key).reduce((a, e) => a + vaultNet(e), 0)
      acc += liquido
      months.push({ key, mes: d.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', ''), liquido, saldo: acc })
    }
    const recent = months.slice(-6)
    const monthlyAvg = recent.length ? recent.reduce((a, m) => a + m.liquido, 0) / recent.length : 0
    const thisMonth = months[months.length - 1]?.liquido ?? 0

    // previsão no ritmo atual
    const monthsToGoal = remaining <= 0 ? 0 : monthlyAvg > 0 ? Math.ceil(remaining / monthlyAvg) : null
    const forecast = monthsToGoal === null ? null : new Date(now.getFullYear(), now.getMonth() + monthsToGoal, 1)

    // dois modos: "pelo valor" (ela diz quanto consegue guardar e calculamos quando sai)
    // ou "pela data" (ela escolhe a data e calculamos quanto guardar)
    let monthsLeft: number | null = null
    let neededPerMonth: number | null = null
    const startBalance = saved - thisMonth
    // pelo valor (padrão): o que ela escolheu ou a sugestão do mova, sempre até R$ 1.000
    const suggested = suggestedSave(income)
    const save = settings.planBy === 'data' && settings.targetDate ? null : Math.min(SAVE_CAP, settings.monthlySave && settings.monthlySave > 0 ? settings.monthlySave : suggested)
    let targetDate = settings.targetDate
    if (save) {
      monthsLeft = monthsToSave(target, startBalance, save)
      neededPerMonth = save
      targetDate = moveDateAfter(monthsLeft, now)
    } else if (settings.targetDate) {
      const [ty, tm] = settings.targetDate.split('-').map(Number)
      // meses para guardar: do mês atual até o mês anterior ao da mudança (ex.: nov→fev = nov, dez, jan)
      monthsLeft = Math.max(1, (ty - now.getFullYear()) * 12 + (tm - 1 - now.getMonth()))
      // parcela do plano: parte do saldo do início deste mês, então não muda a cada depósito do mês
      neededPerMonth = Math.max(0, target - (saved - thisMonth)) / monthsLeft
    }
    // pelo valor: "no ritmo" quando a parcela do mês já foi guardada; pela data: média real × parcela
    const onTrack = neededPerMonth === null ? null : remaining <= 0 || (save ? thisMonth >= save : monthlyAvg >= neededPerMonth)

    // o saldo vai "cobrindo" os custos na ordem da lista
    let left = Math.max(0, saved)
    const coverage = orderedCosts.map((c) => {
      if (c.bought) return { cost: c, covered: c.amount, progress: 100 }
      const covered = Math.min(c.amount, left)
      left -= covered
      return { cost: c, covered, progress: ratio(covered, c.amount) }
    })

    // depois de sair: aluguel + custos fixos
    const livingTotal = rent + livingCosts.reduce((a, c) => a + c.amount, 0)

    return {
      entries: sorted, costs: orderedCosts, settings, saved, target, remaining, progress, months, monthlyAvg, thisMonth,
      monthsToGoal, forecast, monthsLeft, neededPerMonth, onTrack, coverage, rent, mult, livingCosts, livingTotal, boughtTotal,
      mode: save ? ('valor' as const) : ('data' as const), targetDate, startBalance, suggested, isSuggested: !!save && !(settings.monthlySave && settings.monthlySave > 0),
      /** Simulação: guardando `amount` por mês, em que data sai de casa */
      dateFor: (amount: number) => (amount > 0 ? moveDateAfter(monthsToSave(target, startBalance, amount), now) : undefined),
    }
  }, [entries, costs, notes, settings, income])
}
