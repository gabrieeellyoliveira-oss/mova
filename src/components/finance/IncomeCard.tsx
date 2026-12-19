import { useState } from 'react'
import { Check, Pencil, Plus, TrendingUp, X } from 'lucide-react'
import { settingsStore } from '@/store/db'
import { useIncome } from '@/hooks/useData'
import { money, moneyInput, parseMoney } from '@/utils/format'
import { cn } from '@/lib/cn'

const prevMonth = (k: string) => { const [y, m] = k.split('-').map(Number); const d = new Date(y, m - 2, 1); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}` }

/** Renda mensal: salário + vale-alimentação, com edição no próprio card e o salário novo a partir de um mês. `extra` = linha a mais embaixo. */
export function IncomeCard({ className, extra }: { className?: string; extra?: React.ReactNode }) {
  const inc = useIncome()
  const [edit, setEdit] = useState(false)
  const [v, setV] = useState({ salary: '', voucher: '', payday: '' })
  const start = () => { setV({ salary: moneyInput(inc.salary), voucher: moneyInput(inc.voucher), payday: String(inc.payday) }); setEdit(true) }
  const save = () => {
    const salary = parseMoney(v.salary)
    const voucher = parseMoney(v.voucher)
    const day = Math.round(Number(v.payday))
    // se o salário novo já está valendo, editar o salário fixa o valor e encerra a mudança agendada
    const applied = !!inc.change && !inc.upcoming
    settingsStore.set((p) => ({ ...p, payday: day >= 1 && day <= 31 ? day : p.payday, salary: Number.isFinite(salary) && salary >= 0 ? salary : p.salary, mealVoucher: Number.isFinite(voucher) && voucher >= 0 ? voucher : p.mealVoucher, salaryChange: applied ? undefined : p.salaryChange }))
    setEdit(false)
  }
  // salário novo a partir de um mês (ex.: muda em janeiro, recebe em fevereiro)
  const [chg, setChg] = useState<{ from: string; salary: string } | null>(null)
  const nextMonth = () => { const d = new Date(); d.setMonth(d.getMonth() + 1, 1); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}` }
  const saveChange = () => {
    if (!chg) return
    const n = parseMoney(chg.salary)
    if (/^\d{4}-\d{2}$/.test(chg.from) && Number.isFinite(n) && n > 0) settingsStore.set((p) => ({ ...p, salaryChange: { from: chg.from, salary: n } }))
    setChg(null)
  }
  const monthName = (k: string) => { const [y, m] = k.split('-').map(Number); return new Date(y, m - 1, 1).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' }) }
  const up = inc.upcoming
  const field = 'h-10 w-full rounded-2xl border-2 border-ink bg-quente px-3 text-base font-bold focus:outline-none focus:ring-4 focus:ring-lavanda/60'
  return (
    <div className={cn('flex flex-col rounded-3xl border-2 border-ink bg-quente p-5 shadow-pixel', className)}>
      <div className="flex items-center justify-between gap-2">
        <p className="font-serif text-xl font-bold">Minha renda</p>
        <button onClick={edit ? save : start} className="grid h-8 w-8 place-items-center rounded-full border-2 border-ink bg-quente hover:bg-lavanda" aria-label={edit ? 'Salvar renda' : 'Editar renda'}>
          {edit ? <Check size={15} /> : <Pencil size={13} />}
        </button>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-3">
        <div className="rounded-2xl border-2 border-ink bg-salvia p-3">
          <p className="text-xs">Salário{up ? ` · até ${monthName(prevMonth(up.from))}` : ''}</p>
          {edit ? <input className={field} inputMode="decimal" aria-label="Salário" value={v.salary} onChange={(e) => setV({ ...v, salary: e.target.value })} onKeyDown={(e) => e.key === 'Enter' && save()} />
            : <p className="font-serif text-xl font-bold">{money(inc.salary)}</p>}
        </div>
        <div className="rounded-2xl border-2 border-ink bg-lavanda p-3">
          <p className="text-xs">Vale-alimentação</p>
          {edit ? <input className={field} inputMode="decimal" aria-label="Vale-alimentação" value={v.voucher} onChange={(e) => setV({ ...v, voucher: e.target.value })} onKeyDown={(e) => e.key === 'Enter' && save()} />
            : <p className="font-serif text-xl font-bold">{money(inc.voucher)}</p>}
        </div>
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-sm text-tinta/70">
        <span>Renda total: <b className="text-tinta">{money(inc.total)}</b></span>
        {edit ? (
          <label className="flex items-center gap-2">Cai todo dia <input className="h-8 w-14 rounded-xl border-2 border-ink bg-quente px-2 text-center font-bold focus:outline-none" inputMode="numeric" aria-label="Dia do pagamento" value={v.payday} onChange={(e) => setV({ ...v, payday: e.target.value })} onKeyDown={(e) => e.key === 'Enter' && save()} /></label>
        ) : <span>Cai todo dia <b className="text-tinta">{inc.payday}</b></span>}
      </div>
      {chg ? (
        <div className="mt-3 rounded-2xl border-2 border-ink bg-lavanda-100 p-3">
          <p className="text-sm font-semibold">Salário novo</p>
          <div className="mt-2 grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
            <label className="text-xs text-tinta/70">Começo a receber em
              <input type="month" aria-label="Mês em que começo a receber o salário novo" value={chg.from} onChange={(e) => setChg({ ...chg, from: e.target.value })} className="mt-1 h-10 w-full rounded-2xl border-2 border-ink bg-quente px-3 text-sm font-bold focus:outline-none" />
            </label>
            <label className="text-xs text-tinta/70">Valor do salário novo
              <input inputMode="decimal" aria-label="Valor do salário novo" placeholder="0,00" value={chg.salary} onChange={(e) => setChg({ ...chg, salary: e.target.value })} onKeyDown={(e) => e.key === 'Enter' && saveChange()} className="mt-1 h-10 w-full rounded-2xl border-2 border-ink bg-quente px-3 text-base font-bold focus:outline-none" />
            </label>
            <div className="flex items-end gap-2">
              <button onClick={saveChange} className="h-10 rounded-full border-2 border-ink bg-lavanda px-4 text-sm font-semibold">Salvar</button>
              <button onClick={() => setChg(null)} className="grid h-10 w-10 place-items-center rounded-full border-2 border-ink bg-quente" aria-label="Cancelar"><X size={15} /></button>
            </div>
          </div>
        </div>
      ) : up ? (
        <div className="mt-3 flex items-center gap-3 rounded-2xl border-2 border-ink bg-lavanda-100 px-4 py-3">
          <TrendingUp size={18} className="shrink-0 text-oliva-600" />
          <p className="min-w-0 flex-1 text-sm">A partir de <b>{monthName(up.from)}</b>: <b className="font-serif text-base">{money(up.salary)}</b>{' '}
            <span className={up.salary >= inc.base ? 'text-oliva-600' : 'text-cereja'}>({up.salary >= inc.base ? '+' : '−'}{money(Math.abs(up.salary - inc.base))})</span></p>
          <button onClick={() => setChg({ from: up.from, salary: moneyInput(up.salary) })} className="grid h-8 w-8 shrink-0 place-items-center rounded-full border-2 border-ink bg-quente hover:bg-lavanda" aria-label="Editar salário novo"><Pencil size={13} /></button>
          <button onClick={() => settingsStore.set((p) => ({ ...p, salaryChange: undefined }))} className="grid h-8 w-8 shrink-0 place-items-center rounded-full border-2 border-ink bg-quente hover:bg-[#F6D6DC]" aria-label="Remover salário novo"><X size={13} /></button>
        </div>
      ) : (
        <button onClick={() => setChg({ from: nextMonth(), salary: '' })} className="mt-3 inline-flex w-fit items-center gap-1.5 rounded-full border-2 border-dashed border-ink/40 px-4 py-1.5 text-sm font-semibold text-tinta/70 hover:border-ink hover:text-ink">
          <Plus size={14} /> Salário novo a partir de…
        </button>
      )}
      {extra && <div className="mt-1 text-sm text-tinta/70">{extra}</div>}
    </div>
  )
}
