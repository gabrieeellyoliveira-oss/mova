import { DailyNote, HeroCard, HomeFooter, HouseCard, InProgress, LinkedInCard, SectionTitle, TrousseauCard, VaultCard } from '@/components/home/HomeCards'

/** Visão geral (no estilo do projeto da Lovable): capa; Sair de casa, a próxima casa e o enxoval; LinkedIn e o que está em andamento. */
export default function Home() {
  return (
    <div className="min-w-0 space-y-6">
      <HeroCard />
      <SectionTitle title="A vida que você está construindo" aside="Cada conquista começa com um plano." />
      <section className="grid gap-6 md:grid-cols-2 xl:grid-cols-[1.05fr_1fr_1fr] xl:gap-[22px]">
        <VaultCard />
        <HouseCard />
        <div className="md:col-span-2 xl:col-span-1"><TrousseauCard /></div>
      </section>
      <section className="grid gap-6 lg:grid-cols-[1.45fr_1fr]">
        <LinkedInCard />
        <InProgress />
      </section>
      <DailyNote />
      <HomeFooter />
    </div>
  )
}
