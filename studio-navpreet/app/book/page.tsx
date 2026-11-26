import type { Metadata } from "next";
import { getDb } from "@/lib/store";
import { Reveal, SplitLines } from "@/components/shared/Reveal";
import BookingFlow from "./BookingFlow";
import type { BookingSettings } from "./booking-utils";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Book a Consultation",
  description:
    "Book a design consultation with Studio Navpreet Kaur — new homes, renovations, interiors, commercial projects and 3D visualization in Kharar, Mohali and Chandigarh.",
};

const NEXT_STEPS = [
  {
    title: "Share your brief",
    body: "Tell us about your plot, budget and how you want to live. Ten minutes of notes saves weeks of drawings.",
  },
  {
    title: "Personal confirmation",
    body: "Navpreet reviews every request herself and confirms your slot within 24 hours — by call or WhatsApp.",
  },
  {
    title: "Meet at the studio",
    body: "A 45-minute conversation over chai. Bring your plot papers; we'll bring the tracing paper.",
  },
];

export default function BookPage() {
  const { settings } = getDb();
  const bookingSettings: BookingSettings = {
    studioName: settings.studioName,
    phone: settings.phone,
    whatsapp: settings.whatsapp,
    email: settings.email,
    address: settings.address,
    slotTimes: settings.slotTimes,
    blockedDates: settings.blockedDates,
  };

  return (
    <section className="bg-grid-faint bp-grid">
      <div className="mx-auto max-w-7xl px-5 pb-24 pt-32 md:px-8 md:pt-40">
        {/* ── Header ─────────────────────────────────────────────────── */}
        <header className="max-w-2xl">
          <Reveal>
            <p className="eyebrow">Consultations · Kharar, Punjab</p>
          </Reveal>
          <h1 className="display-xl mt-4 text-ink bp-ink">
            <SplitLines lines={["Book a", "consultation."]} />
          </h1>
          <Reveal delay={0.25}>
            <p className="mt-6 max-w-xl text-base leading-relaxed text-ink-mute bp-mute">
              One architect, fully present. Pick a service, choose a time, and
              tell us a little about your project — every request is read and
              confirmed by Navpreet personally.
            </p>
          </Reveal>
        </header>

        {/* ── Wizard + editorial side panel ──────────────────────────── */}
        <div className="mt-14 grid gap-14 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-16">
          <BookingFlow settings={bookingSettings} />

          <aside className="lg:border-l lg:border-ink/10 lg:pl-10">
            <Reveal>
              <p className="eyebrow">What happens next</p>
              <ol className="mt-6 space-y-7">
                {NEXT_STEPS.map((s, i) => (
                  <li key={s.title} className="flex gap-4">
                    <span className="font-display text-lg text-brass">
                      {`0${i + 1}`}
                    </span>
                    <div>
                      <h3 className="font-display text-lg text-ink bp-ink">
                        {s.title}
                      </h3>
                      <p className="mt-1 text-sm leading-relaxed text-ink-mute bp-mute">
                        {s.body}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            </Reveal>

            <Reveal delay={0.15}>
              <div className="hairline mt-10 pt-8">
                <p className="eyebrow">The studio</p>
                <address className="mt-4 space-y-3 text-sm not-italic leading-relaxed text-ink-mute bp-mute">
                  <p className="text-ink bp-ink">{settings.address}</p>
                  <p>
                    <a
                      href={`tel:${settings.phone.replace(/\s/g, "")}`}
                      className="transition-colors hover:text-terra"
                    >
                      {settings.phone}
                    </a>
                  </p>
                  <p>
                    <a
                      href={`mailto:${settings.email}`}
                      className="transition-colors hover:text-terra"
                    >
                      {settings.email}
                    </a>
                  </p>
                  <p>Mon – Sat · 10:00 – 17:00 IST</p>
                </address>
              </div>
            </Reveal>
          </aside>
        </div>
      </div>
    </section>
  );
}
