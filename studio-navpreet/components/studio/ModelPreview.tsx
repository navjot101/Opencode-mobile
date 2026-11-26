"use client";

// Full-screen 3D preview modal. ModelViewer is loaded client-only.
// Wrap in <AnimatePresence> at the call site for exit animations.

import { useEffect } from "react";
import dynamic from "next/dynamic";
import { motion } from "framer-motion";
import { IconX } from "./icons";

const ModelViewer = dynamic(() => import("@/components/three/ModelViewer"), {
  ssr: false,
  loading: () => (
    <div className="grid h-full w-full place-items-center bg-grid-faint">
      <p className="eyebrow animate-pulse">Loading 3D engine…</p>
    </div>
  ),
});

export default function ModelPreview({
  url,
  title,
  onClose,
}: {
  url: string;
  title?: string;
  onClose: () => void;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [onClose]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
      className="fixed inset-0 z-[150] flex flex-col bg-ink/90 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="flex items-center justify-between gap-3 px-4 py-3 text-ivory md:px-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="min-w-0">
          <p className="text-[10px] uppercase tracking-widest2 text-ivory/60">
            3D Preview
          </p>
          <p className="truncate font-display text-lg font-light">
            {title ?? url}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close preview"
          className="grid h-10 w-10 shrink-0 place-items-center border border-ivory/30 transition-colors hover:border-terra hover:text-terra"
        >
          <IconX className="h-4 w-4" />
        </button>
      </div>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        className="mx-4 mb-4 min-h-0 flex-1 border border-ivory/20 bg-ivory md:mx-6 md:mb-6"
        onClick={(e) => e.stopPropagation()}
      >
        <ModelViewer url={url} className="h-full w-full" />
      </motion.div>
    </motion.div>
  );
}