import { Db } from "./types";

// Elegant placeholder content — all editable from /studio admin.
// Images use curated Unsplash architecture photography.

const img = (id: string, w = 1600) =>
  `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&q=70`;

export function seedDb(): Db {
  return {
    bookings: [],
    messages: [],
    pages: [
      {
        id: "pg-welcome",
        slug: "our-philosophy",
        title: "Our Philosophy",
        published: true,
        createdAt: new Date().toISOString(),
        blocks: [
          {
            type: "hero",
            title: "Our Philosophy",
            subtitle: "Honest materials. Considered light. Homes that belong to Punjab.",
          },
          {
            type: "text",
            heading: "Design that listens first",
            body: "Every family in Kharar lives differently. Before a single line is drawn, we sit with you — how you cook, where the morning light should fall, which room your guests will remember. The drawing comes after the listening.",
          },
          {
            type: "quote",
            text: "A house is not a facade. It is the shape of the life inside it.",
            author: "Navpreet Kaur",
          },
          {
            type: "cta",
            label: "Start a conversation",
            href: "/book",
          },
        ],
      },
    ],
    projects: [
      {
        id: "pr-1",
        slug: "kharar-courtyard-house",
        title: "Kharar Courtyard House",
        category: "Residential",
        location: "Kharar, Punjab",
        year: "2025",
        area: "3,200 sq ft",
        summary:
          "A family home wrapped around a shaded central courtyard — brick jaali screens filter the Punjab sun into soft, moving light.",
        description: [
          "The brief was simple and hard: a home for three generations that stays cool without living under air-conditioning. The answer was an old Punjabi idea made new — the courtyard.",
          "Exposed brick jaali on the west facade cuts harsh afternoon sun while letting breeze through. The courtyard pulls hot air up and out, and every room borrows daylight from it.",
          "Local brick, kota stone floors, and lime-washed walls keep the material palette honest, repairable, and rooted in the region.",
        ],
        cover: img("photo-1600585154340-be6161a56a0c"),
        gallery: [
          img("photo-1600585154340-be6161a56a0c"),
          img("photo-1600607687939-ce8a6c25118c"),
          img("photo-1600566753086-00f18fb6b3ea"),
        ],
        featured: true,
        published: true,
      },
      {
        id: "pr-2",
        slug: "mohali-skyline-apartment",
        title: "Mohali Skyline Apartment",
        category: "Interiors",
        location: "Mohali, Punjab",
        year: "2025",
        area: "1,850 sq ft",
        summary:
          "A warm-minimal interior for a young couple — walnut, ivory lime plaster, and one long brass line that runs through the whole home.",
        description: [
          "Small footprint, big light. We removed two walls and let the living, dining and kitchen read as one continuous room facing the Shivalik foothills.",
          "A single brass datum line runs at door height through every space, tying custom walnut joinery, fluted glass, and hand-finished lime plaster into one calm composition.",
        ],
        cover: img("photo-1618221195710-dd6b41faaea6"),
        gallery: [
          img("photo-1618221195710-dd6b41faaea6"),
          img("photo-1616486338812-3dadae4b4ace"),
          img("photo-1615873968403-89e068629265"),
        ],
        featured: true,
        published: true,
      },
      {
        id: "pr-3",
        slug: "airport-road-retail-facade",
        title: "Airport Road Retail Facade",
        category: "Commercial",
        location: "Airport Road, Mohali",
        year: "2024",
        area: "2,400 sq ft",
        summary:
          "A terracotta-baguette screen gives a roadside showroom a crafted face — and cuts its cooling load by a third.",
        description: [
          "Retail on Airport Road shouts. We chose to whisper: a rhythm of vertical terracotta baguettes that glows amber at dusk and shades the glass behind it all day.",
          "The screen is modular, locally fired, and replaceable piece by piece — a facade designed to age gracefully instead of being re-clad in five years.",
        ],
        cover: img("photo-1487958449943-2429e8be8625"),
        gallery: [
          img("photo-1487958449943-2429e8be8625"),
          img("photo-1486406146926-c627a92ad1ab"),
        ],
        featured: true,
        published: true,
      },
      {
        id: "pr-4",
        slug: "shivalik-farmhouse-concept",
        title: "Shivalik Farmhouse Concept",
        category: "Concept",
        location: "Foothills near Kurali",
        year: "2026",
        area: "5,600 sq ft",
        summary:
          "An unbuilt study: a low rammed-earth farmhouse that folds into the foothill contour, with a roof you can walk onto from the field.",
        description: [
          "A self-initiated study in rammed earth and folded roof planes. The house touches the ground lightly and borrows its silhouette from the Shivalik ridge behind it.",
          "Explore the study model in 3D — walk the verandah, stand in the double-height hall, and watch the light change from morning to dusk.",
        ],
        cover: img("photo-1512917774080-9991f1c4c750"),
        gallery: [
          img("photo-1512917774080-9991f1c4c750"),
          img("photo-1600596542815-ffad4c1539a9"),
        ],
        featured: true,
        published: true,
      },
    ],
    posts: [
      {
        id: "po-1",
        slug: "why-punjab-homes-need-courtyards-again",
        title: "Why Punjab's Homes Need Courtyards Again",
        excerpt:
          "Before AC, we had architecture. The courtyard cooled, lit, and gathered the family — it still can.",
        body: [
          "Walk through any old haveli in Punjab and you'll notice the temperature drop before you notice the reason: a courtyard, open to the sky, pulling hot air up and pulling life together.",
          "Somewhere between the marble boom and the split-AC, we sealed our homes and forgot this. A well-placed courtyard in a Kharar plot can cut peak cooling needs dramatically — and gives the family something no AC ever will: a shared sky.",
          "In our Kharar Courtyard House, the courtyard is not nostalgia. It is the mechanical system, the daylight system, and the family room, all at once.",
        ],
        cover: img("photo-1600585154340-be6161a56a0c", 1200),
        tags: ["Climate", "Punjab", "Courtyards"],
        published: true,
        createdAt: "2026-01-12T09:00:00.000Z",
      },
      {
        id: "po-2",
        slug: "brick-jaali-the-original-smart-facade",
        title: "Brick Jaali: The Original Smart Facade",
        excerpt:
          "A wall that breathes, shades, and glows — built by local masons from local clay.",
        body: [
          "The jaali is Punjab's oldest piece of building technology: perforated brickwork that blocks sun, passes breeze, and turns harsh light into pattern.",
          "It is also forgiving. A damaged module is replaced in minutes by any local mason — try that with an aluminium composite panel.",
          "We detail jaalis with simple steel pins and lime mortar so the craft stays with the community that builds it.",
        ],
        cover: img("photo-1487958449943-2429e8be8625", 1200),
        tags: ["Materials", "Craft"],
        published: true,
        createdAt: "2026-02-03T09:00:00.000Z",
      },
      {
        id: "po-3",
        slug: "what-an-architect-actually-does-for-you",
        title: "What an Architect Actually Does for You",
        excerpt:
          "It's not just drawings. It's budget defence, contractor translation, and a hundred decisions made before they become problems.",
        body: [
          "Most people meet an architect expecting drawings. The drawings are maybe a third of it.",
          "The real work: sizing your ambitions to your budget before concrete makes them permanent, translating between you and your contractor, and catching the staircase that would have eaten your living room — on paper, where changes are free.",
          "A solo studio means the person who sketches your home is the person who stands on your site. Nothing gets lost between departments, because there are no departments.",
        ],
        cover: img("photo-1503387762-592deb58ef4e", 1200),
        tags: ["Practice", "Clients"],
        published: true,
        createdAt: "2026-03-01T09:00:00.000Z",
      },
    ],
    settings: {
      studioName: "Studio Navpreet Kaur",
      tagline: "Architecture rooted in Punjab. Designed around your life.",
      bio: [
        "Navpreet Kaur spent years inside established architecture practices — detailing facades, walking sites, and learning how buildings actually get built — before founding her own studio in Kharar, Punjab.",
        "The studio is deliberately small. One architect, full attention. The person who sketches your home is the person who stands on your site with the contractor.",
        "Her work leans on Punjab's own intelligence: courtyards, brick jaali, lime, and shade — carried into clean, contemporary homes for the way families live now.",
      ],
      stats: [
        { label: "Years in practice", value: 7, suffix: "+" },
        { label: "Projects delivered", value: 24, suffix: "" },
        { label: "Sq ft designed", value: 68000, suffix: "+" },
        { label: "Happy families", value: 19, suffix: "" },
      ],
      services: [
        {
          title: "New Home Design",
          description:
            "From plot study to handover — architecture, structure coordination, and site supervision for your family home.",
          icon: "home",
        },
        {
          title: "Renovation",
          description:
            "Transforming existing houses with surgical changes — light, layout, and facade — without rebuilding from zero.",
          icon: "layers",
        },
        {
          title: "Interior Design",
          description:
            "Warm, durable interiors with custom joinery, honest materials, and lighting designed room by room.",
          icon: "sofa",
        },
        {
          title: "Commercial Projects",
          description:
            "Retail, offices, and facades that give your business a crafted identity and lower running costs.",
          icon: "building",
        },
        {
          title: "3D Visualization",
          description:
            "Walk through your home before a single brick is laid — photoreal models and interactive walkthroughs.",
          icon: "cube",
        },
      ],
      testimonials: [
        {
          quote:
            "Navpreet understood our family better than we did. The courtyard she insisted on is now where we spend every evening.",
          name: "Harpreet & Simran Gill",
          detail: "Courtyard House, Kharar",
        },
        {
          quote:
            "She caught problems on paper that would have cost us lakhs on site. One architect, fully present — you feel it.",
          name: "Rohit Verma",
          detail: "Apartment Interiors, Mohali",
        },
        {
          quote:
            "Our showroom finally looks like our brand. Customers photograph the facade. The terrace baguettes keep it cool too.",
          name: "Aman Deep Singh",
          detail: "Retail Facade, Airport Road",
        },
      ],
      phone: "+91 98123 45678",
      whatsapp: "919812345678",
      email: "hello@studionavpreet.in",
      address: "Studio Navpreet Kaur, Sector 125, Kharar, Punjab 140301",
      instagram: "https://instagram.com/studionavpreetkaur",
      slotTimes: ["10:00", "11:30", "14:00", "15:30", "17:00"],
      blockedDates: [],
    },
  };
}
