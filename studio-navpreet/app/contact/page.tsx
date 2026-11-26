import type { Metadata } from "next";
import ContactForm from "@/components/content/ContactForm";
import JsonLd, { studioSchema } from "@/components/content/JsonLd";
import { Reveal, SplitLines } from "@/components/shared/Reveal";
import { getDb } from "@/lib/store";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Contact",
  description:
    "Talk to Studio Navpreet Kaur about your site in Kharar, Mohali, Chandigarh or Zirakpur — phone, WhatsApp, email or a note through the form.",
  alternates: { canonical: "/contact" },
};

/* Thin-line icons, drawn inline — no icon library. */
const icons = {
  phone: (
    <path d="M5 4h4l1.5 4.5-2.2 1.6a13 13 0 0 0 5.6 5.6l1.6-2.2L20 15v4a1.5 1.5 0 0 1-1.7 1.5C10.4 19.6 4.4 13.6 3.5 5.7A1.5 1.5 0 0 1 5 4Z" />
  ),
  mail: (
    <>
      <rect x="3.5" y="5.5" width="17" height="13" rx="1" />
      <path d="m4.5 7 7.5 6 7.5-6" />
    </>
  ),
  whatsapp: (
    <>
      <path d="M12 3.5a8.5 8.5 0 0 0-7.4 12.7L3.5 20.5l4.4-1.1A8.5 8.5 0 1 0 12 3.5Z" />
      <path d="M9 8.7c.3 2.5 3.3 5.5 5.8 5.8l1.3-1.3-1.8-1.2-1 .7a6.2 6.2 0 0 1-2.5-2.5l.7-1-1.2-1.8L9 8.7Z" />
    </>
  ),
  instagram: (
    <>
      <rect x="4" y="4" width="16" height="16" rx="4.5" />
      <circle cx="12" cy="12" r="3.5" />
      <circle cx="16.6" cy="7.4" r="0.4" fill="currentColor" />
    </>
  ),
  pin: (
    <>
      <path d="M12 21s-6.5-5.7-6.5-10.5a6.5 6.5 0 0 1 13 0C18.5 15.3 12 21 12 21Z" />
      <circle cx="12" cy="10.5" r="2.3" />
    </>
  ),
} as const;

function ContactIcon({ name }: { name: keyof typeof icons }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.25"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-5 w-5 shrink-0"
      aria-hidden
    >
      {icons[name]}
    </svg>
  );
}

export default function ContactPage() {
  const { settings } = getDb();

  const rows: {
    icon: keyof typeof icons;
    label: string;
    value: string;
    href?: string;
    external?: boolean;
  }[] = [
    {
      icon: "phone",
      label: "Call the studio",
      value: settings.phone,
      href: `tel:${settings.phone.replace(/\s/g, "")}`,
    },
    {
      icon: "mail",
      label: "Email",
      value: settings.email,
      href: `mailto:${settings.email}`,
    },
    {
      icon: "whatsapp",
      label: "WhatsApp",
      value: "Message us directly",
      href: `https://wa.me/${settings.whatsapp}`,
      external: true,
    },
    {
      icon: "instagram",
      label: "Instagram",
      value: "@studionavpreetkaur",
      href: settings.instagram,
      external: true,
    },
    {
      icon: "pin",
      label: "Visit",
      value: settings.address,
    },
  ];

  return (
    <section className="mx-auto max-w-7xl px-5 pb-28 pt-32 md:px-10 md:pt-40">
      <JsonLd data={studioSchema(settings)} />

      <div className="grid gap-14 md:grid-cols-12 md:gap-10">
        {/* ── Left: editorial + contact rows ─────────────────── */}
        <div className="md:col-span-5">
          <Reveal>
            <p className="eyebrow bp-accent">Contact</p>
          </Reveal>
          <h1 className="display-lg mt-5">
            <SplitLines
              lines={["Let's talk", "about your site."]}
              delay={0.1}
            />
          </h1>
          <Reveal delay={0.3}>
            <p className="mt-6 max-w-md text-base leading-relaxed text-ink-mute bp-mute">
              One architect, full attention. Tell us about your plot, your
              family and your budget — the first conversation costs nothing.
            </p>
          </Reveal>

          <div className="mt-10">
            {rows.map((row, i) => {
              const inner = (
                <>
                  <span className="text-ink-mute bp-mute transition-colors duration-300 group-hover:text-terra">
                    <ContactIcon name={row.icon} />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[10px] uppercase tracking-widest2 text-ink-mute bp-mute">
                      {row.label}
                    </span>
                    <span className="mt-1 block break-words text-base transition-colors duration-300 group-hover:text-terra">
                      {row.value}
                    </span>
                  </span>
                </>
              );
              const cls =
                "group hairline flex items-center gap-5 py-5";
              return (
                <Reveal key={row.label} delay={0.1 + i * 0.06}>
                  {row.href ? (
                    <a
                      href={row.href}
                      data-cursor={row.label.split(" ")[0]}
                      {...(row.external
                        ? { target: "_blank", rel: "noopener noreferrer" }
                        : {})}
                      className={cls}
                    >
                      {inner}
                    </a>
                  ) : (
                    <div className={cls}>{inner}</div>
                  )}
                </Reveal>
              );
            })}
            <div className="hairline" aria-hidden />
          </div>
        </div>

        {/* ── Right: form ────────────────────────────────────── */}
        <Reveal className="md:col-span-6 md:col-start-7" delay={0.2}>
          <ContactForm />
        </Reveal>
      </div>

      {/* ── Map ──────────────────────────────────────────────── */}
      <Reveal className="mt-20 md:mt-28">
        <div className="border border-ink/15 [html.blueprint_&]:border-blueprint-line/50">
          <div className="aspect-video w-full">
            <iframe
              src="https://maps.google.com/maps?q=Kharar,Punjab&output=embed"
              title="Studio Navpreet Kaur on Google Maps — Kharar, Punjab"
              loading="lazy"
              allowFullScreen
              referrerPolicy="no-referrer-when-downgrade"
              className="h-full w-full border-0 grayscale-[35%]"
            />
          </div>
          <p className="hairline px-5 py-4 text-center text-[11px] uppercase tracking-widest2 text-ink-mute bp-mute">
            Serving Kharar · Mohali · Chandigarh · Zirakpur
          </p>
        </div>
      </Reveal>
    </section>
  );
}
