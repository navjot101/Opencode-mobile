import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getDb } from "@/lib/store";
import PageBlocks from "@/components/studio/PageBlocks";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const page = getDb().pages.find((p) => p.slug === slug && p.published);
  if (!page) return { title: "Page not found" };
  return {
    title: page.title,
    description: page.blocks.find((b) => b.type === "hero")?.subtitle,
  };
}

export default async function CustomPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const page = getDb().pages.find((p) => p.slug === slug && p.published);
  if (!page) notFound();

  return (
    <div className="bg-ivory bp-surface">
      <div className="mx-auto max-w-5xl px-5 pb-28 pt-32 md:px-8 md:pt-40">
        <PageBlocks blocks={page.blocks} />
      </div>
    </div>
  );
}
