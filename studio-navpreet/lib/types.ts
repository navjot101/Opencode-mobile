// ─── Shared data contracts for Studio Navpreet Kaur ───────────────────────────

export type ServiceType =
  | "new-home"
  | "renovation"
  | "interiors"
  | "commercial"
  | "3d-visualization";

export const SERVICE_LABELS: Record<ServiceType, string> = {
  "new-home": "New Home Design",
  renovation: "Renovation",
  interiors: "Interior Design",
  commercial: "Commercial Project",
  "3d-visualization": "3D Visualization",
};

export type BookingStatus = "pending" | "confirmed" | "completed" | "cancelled";

export interface Booking {
  id: string;
  name: string;
  phone: string;
  email: string;
  service: ServiceType;
  date: string; // YYYY-MM-DD
  slot: string; // "10:00" etc
  plotSize?: string;
  budget?: string;
  location?: string;
  notes?: string;
  status: BookingStatus;
  createdAt: string; // ISO
}

export interface Project {
  id: string;
  slug: string;
  title: string;
  category: "Residential" | "Interiors" | "Commercial" | "Concept";
  location: string;
  year: string;
  area: string;
  summary: string;
  description: string[];
  cover: string; // image url or /images/...
  gallery: string[];
  modelUrl?: string; // uploaded .glb path e.g. /uploads/xyz.glb
  featured: boolean;
  published: boolean;
}

export interface Post {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  body: string[]; // paragraphs
  cover: string;
  tags: string[];
  published: boolean;
  createdAt: string;
}

// ─── Custom page blocks (admin page builder) ─────────────────────────────────

export type PageBlock =
  | { type: "hero"; title: string; subtitle?: string; image?: string }
  | { type: "text"; heading?: string; body: string }
  | { type: "image"; src: string; caption?: string }
  | { type: "gallery"; images: string[] }
  | { type: "model"; url: string; caption?: string }
  | { type: "quote"; text: string; author?: string }
  | { type: "cta"; label: string; href: string };

export interface CustomPage {
  id: string;
  slug: string;
  title: string;
  blocks: PageBlock[];
  published: boolean;
  createdAt: string;
}

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  phone?: string;
  message: string;
  createdAt: string;
  read: boolean;
}

export interface Testimonial {
  quote: string;
  name: string;
  detail: string;
}

export interface Settings {
  studioName: string;
  tagline: string;
  bio: string[];
  stats: { label: string; value: number; suffix: string }[];
  services: { title: string; description: string; icon: string }[];
  testimonials: Testimonial[];
  phone: string;
  whatsapp: string; // digits with country code e.g. 919812345678
  email: string;
  address: string;
  instagram: string;
  slotTimes: string[]; // daily available slots
  blockedDates: string[]; // YYYY-MM-DD
  heroModelUrl?: string; // optional uploaded .glb overriding demo house
}

export interface Db {
  bookings: Booking[];
  projects: Project[];
  posts: Post[];
  pages: CustomPage[];
  messages: ContactMessage[];
  settings: Settings;
}
