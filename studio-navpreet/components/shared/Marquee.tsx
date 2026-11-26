"use client";

import { motion, useScroll, useVelocity, useSpring, useTransform } from "framer-motion";

/** Infinite marquee that leans with scroll velocity. */
export default function Marquee({
  items,
  className,
}: {
  items: string[];
  className?: string;
}) {
  const { scrollY } = useScroll();
  const velocity = useVelocity(scrollY);
  const smooth = useSpring(velocity, { stiffness: 100, damping: 30 });
  const skew = useTransform(smooth, [-2000, 0, 2000], [-6, 0, 6]);

  const row = [...items, ...items];
  return (
    <div className={`overflow-hidden ${className ?? ""}`}>
      <motion.div
        style={{ skewX: skew }}
        className="flex w-max animate-marquee whitespace-nowrap will-change-transform"
      >
        {[0, 1].map((half) => (
          <div key={half} className="flex shrink-0">
            {row.slice(half * items.length, (half + 1) * items.length).map((item, i) => (
              <span
                key={i}
                className="mx-6 flex items-center gap-6 font-display text-2xl font-light uppercase tracking-wide md:text-4xl"
              >
                {item}
                <span className="text-terra bp-accent">·</span>
              </span>
            ))}
          </div>
        ))}
      </motion.div>
    </div>
  );
}
