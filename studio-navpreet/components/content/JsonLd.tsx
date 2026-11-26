import type { Settings } from "@/lib/types";

/**
 * Renders a JSON-LD structured-data block. Server component — no client JS.
 * Usage: <JsonLd data={studioSchema(settings)} />
 */
export default function JsonLd({ data }: { data: Record<string, unknown> }) {
  return (
    <script
      type="application/ld+json"
      // Schema is built server-side from trusted db values, never user input.
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
    />
  );
}

/** LocalBusiness / architecture-practice schema for Studio Navpreet Kaur. */
export function studioSchema(settings: Settings): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": ["LocalBusiness", "ProfessionalService"],
    "@id": "https://studionavpreet.in/#studio",
    name: "Studio Navpreet Kaur",
    description:
      "Boutique architecture studio in Kharar, Punjab — homes, interiors and commercial spaces rooted in Punjab's climate and craft.",
    url: "https://studionavpreet.in",
    telephone: settings.phone,
    email: settings.email,
    address: {
      "@type": "PostalAddress",
      streetAddress: "Sector 125",
      addressLocality: "Kharar",
      addressRegion: "Punjab",
      postalCode: "140301",
      addressCountry: "IN",
    },
    areaServed: ["Kharar", "Mohali", "Chandigarh", "Zirakpur"].map((name) => ({
      "@type": "City",
      name,
    })),
    sameAs: [settings.instagram],
    priceRange: "₹₹",
    knowsAbout: [
      "Architecture",
      "Interior Design",
      "3D Architectural Visualization",
      "Passive Cooling Design",
    ],
  };
}
