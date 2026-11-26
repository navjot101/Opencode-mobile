import type { Metadata } from "next";
import { Fraunces, Inter } from "next/font/google";
import "./globals.css";
import Nav from "@/components/shared/Nav";
import Footer from "@/components/shared/Footer";
import WhatsAppFloat from "@/components/shared/WhatsAppFloat";
import Cursor from "@/components/shared/Cursor";
import BlueprintProvider from "@/components/shared/BlueprintProvider";

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
  display: "swap",
  axes: ["opsz"],
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://studionavpreet.in"),
  title: {
    default: "Studio Navpreet Kaur — Architect in Kharar, Punjab",
    template: "%s — Studio Navpreet Kaur",
  },
  description:
    "Boutique architecture studio in Kharar, Punjab. Homes, interiors and commercial spaces rooted in Punjab's climate and craft — with interactive 3D walkthroughs of every design.",
  keywords: [
    "architect Kharar",
    "architect Mohali",
    "architect Chandigarh",
    "Punjab architecture",
    "home design Kharar",
    "interior designer Mohali",
    "3D walkthrough house",
  ],
  openGraph: {
    title: "Studio Navpreet Kaur — Architect in Kharar, Punjab",
    description:
      "Architecture rooted in Punjab. Walk through your home in 3D before a single brick is laid.",
    type: "website",
    locale: "en_IN",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${fraunces.variable} ${inter.variable}`}>
      <body>
        <BlueprintProvider>
          <Cursor />
          <Nav />
          <main>{children}</main>
          <Footer />
          <WhatsAppFloat />
        </BlueprintProvider>
      </body>
    </html>
  );
}
