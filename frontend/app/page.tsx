import HeroCarousel from "@/components/home/HeroCarousel";
import CategoriesSection from "@/components/home/CategoriesSection";
import Stats from "@/components/stats/Stats";
import Videos from "@/components/videos/Videos";
import Convenios from "@/components/convenios/Convenios";

export async function generateMetadata() {
  return {
    title: "Bolsa de Empleo - UniPutumayo",
    description: "Encuentra las mejores ofertas laborales para egresados del Instituto Tecnológico del Putumayo. Conectamos talento con oportunidades profesionales en la región.",
  };
}

export default function Home() {
  return (
    <main className="min-h-screen bg-background flex flex-col">
      <HeroCarousel />
      <CategoriesSection />
      <Stats />
      <Videos />
      <Convenios />
    </main>
  );
}
