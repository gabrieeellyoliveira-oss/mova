import { useMemo } from 'react'
import { useCourses, useIncome, useVault } from './useData'
import { daysBetween, relativeDay, today } from '@/utils/date'
import { money } from '@/utils/format'

export interface Notice {
  id: string
  title: string
  text: string
  path: string
  emoji: string
}

/** Lembretes gentis derivados dos dados (sem cobranças). */
export function useNotifications(now: Date): Notice[] {
  const courses = useCourses()
  const vault = useVault()
  const inc = useIncome()

  return useMemo(() => {
    const t = today()
    const list: Notice[] = []
    // parcela do mês (sugestão do mova ou o valor dela, até R$ 1.000): lembrar a partir do dia do pagamento
    const parcelLeft = Math.max(0, (vault.neededPerMonth ?? 0) - Math.max(0, vault.thisMonth))
    if (vault.remaining > 0 && now.getDate() >= inc.payday && parcelLeft > 0)
      list.push({ id: `parcela-${t.slice(0, 7)}`, emoji: '🔑', title: `Parcela do mês: guarde ${money(Math.round(parcelLeft))}`, text: vault.targetDate ? `para sair de casa em ${new Date(`${vault.targetDate}T12:00:00`).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })}` : 'vai para o cofre', path: '/sair-de-casa' })
    else if (vault.remaining > 0 && vault.thisMonth <= 0)
      list.push({ id: `vault-${t.slice(0, 7)}`, emoji: '🪙', title: 'Que tal guardar um pouquinho no cofre?', text: `faltam ${Math.round(100 - vault.progress)}% para sair de casa`, path: '/sair-de-casa' })
    courses.filter((c) => c.active && c.deadline && daysBetween(t, c.deadline) >= 0 && daysBetween(t, c.deadline) <= 10).forEach((c) =>
      list.push({ id: `course-${c.id}`, emoji: '📚', title: `${c.name}`, text: `prazo ${relativeDay(c.deadline!)}`, path: '/estudos' }))
    return list
  }, [courses, vault, now, inc.payday])
}
