import { HeroCard, HouseCard, InProgress, TrousseauCard, VaultCard } from '@/components/home/HomeCards'
import { LinkedInWidget } from '@/components/widgets/LinkedInWidget'

/** Visão geral: capa; Sair de casa, a próxima casa e o enxoval; LinkedIn e o que está em andamento. */
export default function Home() {
  return (
    <div className="min-w-0 space-y-6">
      <HeroCard />
      <section className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
        <VaultCard />
        <HouseCard />
        <div className="md:col-span-2 xl:col-span-1 [&>*]:h-full"><TrousseauCard /></div>
      </section>
      <section className="grid gap-6 lg:grid-cols-2">
        <LinkedInWidget />
        <InProgress />
      </section>
    </div>
  )
}
