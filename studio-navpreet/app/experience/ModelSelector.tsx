"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { cn } from "@/lib/utils";

interface ModelItem {
  slug: string;
  title: string;
  modelUrl?: string;
}

const ModelViewer = dynamic(() => import("@/components/three/ModelViewer"), {
  ssr: false,
  loading: () => (
    <div className="grid h-full w-full place-items-center bg-blueprint bg-grid-faint">
      <div className="text-center">
        <span className="mx-auto mb-4 block h-8 w-8 animate-spin-slow border border-brass border-t-transparent rounded-full" />
        <p className="text-[11px] uppercase tracking-widest2 text-brass">
          Preparing model…
        </p>
      </div>
    </div>
  ),
});

export default function ModelSelectorClient({ models }: { models: ModelItem[] }) {
  const [selected, setSelected] = useState<string | null>(null);
  const options: { key: string; label: string; url?: string }[] = [
    { key: "demo", label: "Demo courtyard house" },
    ...models.map((m) => ({ key: m.slug, label: m.title, url: m.modelUrl })),
  ];

  return (
    <>
      {options.length > 1 && (
        <div className="mb-5 flex flex-wrap gap-2" role="group" aria-label="Choose model">
          {options.map((o) => (
            <button
              key={o.key}
              type="button"
              aria-pressed={selected === o.key}
              onClick={() => setSelected(o.key === "demo" ? null : o.key)}
              className={cn(
                "min-h-11 border px-4 text-[11px] uppercase tracking-widest2 bp-surface transition-colors",
                selected === o.key
                  ? "border-terra bg-terra text-ivory"
                  : "border-ink/25 text-ink-mute hover:border-terra hover:text-terra bp-mute"
              )}
            >
              {o.label}
            </button>
          ))}
        </div>
      )}
      <div className="relative h-[68svh] min-h-[480px] border border-ink/20 bp-surface md:h-[76vh]">
        <ModelViewer
          key={selected ?? "demo"}
          url={options.find((o) => o.key === selected)?.url}
          className="h-full w-full"
        />
      </div>
    </>
  );
}
