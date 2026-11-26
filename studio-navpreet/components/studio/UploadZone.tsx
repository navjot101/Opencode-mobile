"use client";

// Drag-drop upload zone with XHR progress. Posts to /api/upload.

import {
  useCallback,
  useRef,
  useState,
  type DragEvent,
} from "react";
import { cn } from "@/lib/utils";
import { IconCube, IconImage, IconUpload, IconX } from "./icons";

export type UploadKind = "model" | "image";

const ACCEPT: Record<UploadKind, string> = {
  model: ".glb,.gltf",
  image: ".jpg,.jpeg,.png,.webp,.avif",
};

const HINT: Record<UploadKind, string> = {
  model: ".glb / .gltf · max 25MB",
  image: "jpg / png / webp / avif · max 8MB",
};

export default function UploadZone({
  kind,
  onUploaded,
  compact = false,
  label,
}: {
  kind: UploadKind;
  onUploaded: (url: string) => void;
  compact?: boolean;
  label?: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const dragDepth = useRef(0);

  const upload = useCallback(
    (file: File) => {
      setError(null);
      setProgress(0);
      const form = new FormData();
      form.append("file", file);

      const xhr = new XMLHttpRequest();
      xhr.open("POST", "/api/upload");
      xhr.upload.onprogress = (e) => {
        if (e.lengthComputable) {
          setProgress(Math.round((e.loaded / e.total) * 100));
        }
      };
      xhr.onload = () => {
        setProgress(null);
        let data: { url?: string; error?: string } = {};
        try {
          data = JSON.parse(xhr.responseText) as typeof data;
        } catch {
          // fall through to error below
        }
        if (xhr.status === 200 && data.url) {
          onUploaded(data.url);
        } else {
          setError(data.error || `Upload failed (${xhr.status})`);
        }
      };
      xhr.onerror = () => {
        setProgress(null);
        setError("Network error — upload failed");
      };
      xhr.send(form);
    },
    [onUploaded]
  );

  function onDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    dragDepth.current = 0;
    setDragOver(false);
    if (progress !== null) return;
    const file = e.dataTransfer.files?.[0];
    if (file) upload(file);
  }

  const busy = progress !== null;

  return (
    <div>
      <div
        role="button"
        tabIndex={0}
        aria-label={label ?? `Upload ${kind}`}
        onClick={() => !busy && inputRef.current?.click()}
        onKeyDown={(e) => {
          if ((e.key === "Enter" || e.key === " ") && !busy) {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        onDragEnter={(e) => {
          e.preventDefault();
          dragDepth.current += 1;
          setDragOver(true);
        }}
        onDragLeave={(e) => {
          e.preventDefault();
          dragDepth.current -= 1;
          if (dragDepth.current <= 0) setDragOver(false);
        }}
        onDragOver={(e) => e.preventDefault()}
        onDrop={onDrop}
        className={cn(
          "relative cursor-pointer border border-dashed transition-all duration-300",
          compact ? "px-3 py-2.5" : "px-5 py-8",
          dragOver
            ? "border-terra bg-terra/10 shadow-[inset_0_0_0_1px_var(--terra)]"
            : "border-ink/30 bg-white/40 hover:border-terra/60 hover:bg-terra/5",
          busy && "pointer-events-none opacity-80"
        )}
      >
        <input
          ref={inputRef}
          type="file"
          accept={ACCEPT[kind]}
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) upload(file);
            e.target.value = "";
          }}
        />

        {busy ? (
          <div className={cn("flex items-center gap-3", compact && "gap-2")}>
            <div className="h-1 flex-1 overflow-hidden bg-ink/10">
              <div
                className="h-full bg-terra transition-[width] duration-200"
                style={{ width: `${progress}%` }}
              />
            </div>
            <span className="shrink-0 text-[10px] uppercase tracking-widest2 text-ink-mute">
              {progress}%
            </span>
          </div>
        ) : (
          <div
            className={cn(
              "flex items-center gap-3 text-ink-mute",
              compact ? "justify-start" : "flex-col justify-center text-center"
            )}
          >
            {kind === "model" ? (
              <IconCube className={compact ? "h-4 w-4" : "h-6 w-6"} />
            ) : (
              <IconImage className={compact ? "h-4 w-4" : "h-6 w-6"} />
            )}
            <div className={cn(compact && "flex flex-wrap items-baseline gap-x-2")}>
              <p
                className={cn(
                  "text-[11px] uppercase tracking-widest2",
                  dragOver ? "text-terra" : "text-ink-soft"
                )}
              >
                {dragOver
                  ? "Drop to upload"
                  : label ?? (compact ? "Upload" : "Drag & drop or click to upload")}
              </p>
              <p className={cn("text-[10px] text-ink-mute/80", !compact && "mt-1")}>
                {HINT[kind]}
              </p>
            </div>
            {!compact && <IconUpload className="h-4 w-4 text-ink-mute/60" />}
          </div>
        )}
      </div>

      {error ? (
        <p className="mt-1.5 flex items-center gap-1.5 text-[11px] text-red-700">
          <IconX className="h-3 w-3" /> {error}
        </p>
      ) : null}
    </div>
  );
}