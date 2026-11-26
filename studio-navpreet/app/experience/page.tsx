import type { Metadata } from "next";
import Link from "next/link";
import { getDb } from "@/lib/store";
import { SplitLines, Reveal } from "@/components/shared/Reveal";
import ModelSelectorClient from "./ModelSelector";

export const metadata: Metadata = {
  title: "3D Walkthrough — Walk before you build",
  description:
    "Step inside Studio Navpreet Kaur's architecture in 3D. Orbit a house model, walk through rooms, switch day to night, and slice a section — on any device.",
};

export const dynamic = "force-dynamic";

export default function ExperiencePage() {
  const { projects, settings } = getDb();
  const models = projects.filter((p) => p.published && p.modelUrl);

  return (
    <div className="bg-ivory bp-surface">
      <section className="mx-auto max-w-7xl px-5 pb-10 pt-32 md:px-8 md:pt-40">
        <p className="eyebrow mb-5">Interactive · Studio Navpreet Kaur</p>
        <h1 className="display-xl max-w-3xl bp-ink">
          <SplitLines lines={["Walk before", "you build."]} />
        </h1>
        <Reveal delay={0.2}>
          <p className="mt-6 max-w-xl text-base leading-relaxed text-ink-mute bp-mute">
            Every design gets a model you can actually explore. Orbit the house
            from outside, then step inside and walk the rooms — with real light,
            real materials, and a section cut to see how it all fits together.
          </p>
        </Reveal>
      </section>

      <section className="mx-auto max-w-7xl px-5 pb-16 md:px-8">
        <ModelSelectorClient models={models} />

        <Reveal>
          <div className="mt-6 grid gap-6 border-t border-ink/15 pt-6 text-sm text-ink-mute bp-mute md:grid-cols-3">
            <p>
              <span className="eyebrow mr-2">Desktop</span>
              Click <em>Step inside</em>, then WASD to walk. Mouse to look, ESC to exit.
            </p>
            <p>
              <span className="eyebrow mr-2">Touch</span>
              Left joystick to move. Drag the screen to look around.
            </p>
            <p>
              <span className="eyebrow mr-2">Both</span>
              Toggle day/night, slide the section cut, reset or go fullscreen.
            </p>
          </div>
        </Reveal>
      </section>

      <section className="border-t border-ink/15 py-20 bp-surface">
        <Reveal className="mx-auto max-w-3xl px-6 text-center">
          <p className="eyebrow mb-4">Your turn</p>
          <h2 className="display-lg bp-ink">Imagine walking your own home.</h2>
          <p className="mx-auto mt-4 max-w-lg text-ink-mute bp-mute">
            Navpreet prepares a model for every project. Book a consultation and
            see your site, your rooms, your light — before the first brick.
          </p>
          <Link href="/book" className="btn-primary mt-8" data-cursor="book">
            Book a Consultation <span aria-hidden>↗</span>
          </Link>
          <p className="mt-4 text-xs text-ink-mute bp-mute">
            Prefer to talk first?{" "}
            <a href={`tel:${settings.phone.replace(/\s/g, "")}`} className="text-terra">
              {settings.phone}
            </a>
          </p>
        </Reveal>
      </section>
    </div>
  );
}
