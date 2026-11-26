import { getDb } from "@/lib/store";
import Marquee from "@/components/shared/Marquee";
import Preloader from "@/components/landing/Preloader";
import Hero from "@/components/landing/Hero";
import Story from "@/components/landing/Story";
import Stats from "@/components/landing/Stats";
import FeaturedProjects from "@/components/landing/FeaturedProjects";
import Services from "@/components/landing/Services";
import Process from "@/components/landing/Process";
import Testimonials from "@/components/landing/Testimonials";
import FinalCta from "@/components/landing/FinalCta";

export default function Home() {
  const { settings, projects } = getDb();
  const featured = projects
    .filter((p) => p.published && p.featured)
    .slice(0, 4);

  return (
    <>
      <Preloader />

      <Hero tagline={settings.tagline} />

      {/* discipline marquee */}
      <div className="hairline border-b border-ink/15 bp-surface py-6 md:py-8">
        <Marquee
          items={[
            "Residential",
            "Interiors",
            "Commercial",
            "3D Visualization",
            "Renovation",
          ]}
        />
      </div>

      <Story bio={settings.bio} />

      <Stats stats={settings.stats} />

      <FeaturedProjects projects={featured} />

      <Services services={settings.services} />

      <Process />

      <Testimonials testimonials={settings.testimonials} />

      <FinalCta
        phone={settings.phone}
        whatsapp={settings.whatsapp}
        email={settings.email}
      />
    </>
  );
}