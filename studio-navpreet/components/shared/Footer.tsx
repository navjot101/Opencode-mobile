import Link from "next/link";
import { getDb } from "@/lib/store";

export default function Footer() {
  const { settings } = getDb();
  return (
    <footer className="relative border-t border-ink/15 bg-ivory-soft bp-surface">
      <div className="mx-auto max-w-7xl px-5 py-16 md:px-8">
        <div className="grid gap-12 md:grid-cols-[1.4fr_1fr_1fr]">
          <div>
            <p className="eyebrow mb-4">Studio</p>
            <p className="font-display text-3xl font-light leading-tight bp-ink">
              {settings.studioName}
            </p>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-ink-mute bp-mute">
              {settings.tagline}
            </p>
            <p className="mt-6 text-sm text-ink-mute bp-mute">{settings.address}</p>
          </div>
          <div>
            <p className="eyebrow mb-4">Explore</p>
            <ul className="space-y-2 text-sm">
              {[
                ["/projects", "Projects"],
                ["/experience", "3D Walkthrough"],
                ["/journal", "Journal"],
                ["/p/our-philosophy", "Our Philosophy"],
                ["/book", "Book a Consultation"],
                ["/studio", "Studio Login"],
              ].map(([href, label]) => (
                <li key={href}>
                  <Link href={href} className="transition-colors hover:text-terra bp-ink">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="eyebrow mb-4">Reach us</p>
            <ul className="space-y-2 text-sm">
              <li>
                <a href={`tel:${settings.phone.replace(/\s/g, "")}`} className="hover:text-terra bp-ink">
                  {settings.phone}
                </a>
              </li>
              <li>
                <a href={`mailto:${settings.email}`} className="hover:text-terra bp-ink">
                  {settings.email}
                </a>
              </li>
              <li>
                <a
                  href={`https://wa.me/${settings.whatsapp}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-terra bp-ink"
                >
                  WhatsApp
                </a>
              </li>
              <li>
                <a
                  href={settings.instagram}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-terra bp-ink"
                >
                  Instagram
                </a>
              </li>
            </ul>
            <a
              href="https://maps.google.com/?q=Kharar,Punjab"
              target="_blank"
              rel="noopener noreferrer"
              className="mt-6 inline-block text-[11px] uppercase tracking-widest2 text-terra bp-accent"
            >
              Kharar, Punjab ↗
            </a>
          </div>
        </div>
        <div className="hairline mt-12 flex flex-col gap-2 pt-6 text-[11px] uppercase tracking-widest2 text-ink-mute bp-mute sm:flex-row sm:justify-between">
          <span>© {new Date().getFullYear()} {settings.studioName}</span>
          <span>Architecture · Interiors · 3D Visualization</span>
        </div>
      </div>
    </footer>
  );
}
