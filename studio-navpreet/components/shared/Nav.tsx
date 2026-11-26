"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useBlueprint } from "./BlueprintProvider";
import { cn } from "@/lib/utils";

const LINKS = [
  { href: "/", label: "Studio" },
  { href: "/projects", label: "Projects" },
  { href: "/experience", label: "3D Walkthrough" },
  { href: "/journal", label: "Journal" },
  { href: "/contact", label: "Contact" },
];

export default function Nav() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const pathname = usePathname();
  const { blueprint, toggle } = useBlueprint();
  const isAdmin = pathname.startsWith("/studio");

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  if (isAdmin) return null;

  return (
    <>
      <header
        className={cn(
          "fixed inset-x-0 top-0 z-[100] transition-all duration-500",
          scrolled
            ? "bg-ivory/85 backdrop-blur-md bp-surface shadow-[0_1px_0_rgba(28,27,24,0.08)]"
            : "bg-transparent"
        )}
      >
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 md:px-8">
          <Link href="/" className="group flex items-center gap-3" data-cursor="home">
            <span className="grid h-10 w-10 place-items-center border border-ink/30 font-display text-lg bp-surface transition-colors group-hover:border-terra group-hover:text-terra">
              NK
            </span>
            <span className="hidden text-[11px] uppercase tracking-widest2 bp-mute sm:block">
              Studio Navpreet Kaur
            </span>
          </Link>

          <nav className="hidden items-center gap-8 lg:flex">
            {LINKS.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className={cn(
                  "relative text-[12px] uppercase tracking-widest2 transition-colors hover:text-terra",
                  pathname === l.href ? "text-terra" : "bp-ink"
                )}
              >
                {l.label}
                {pathname === l.href && (
                  <motion.span
                    layoutId="nav-underline"
                    className="absolute -bottom-1 left-0 h-px w-full bg-terra"
                  />
                )}
              </Link>
            ))}
            <Link href="/book" className="btn-primary !px-5 !py-2.5 !text-[11px]">
              Book a Consultation
            </Link>
          </nav>

          <div className="flex items-center gap-3 lg:hidden">
            <button
              onClick={toggle}
              aria-label="Toggle blueprint mode"
              className={cn(
                "grid h-10 w-10 place-items-center border text-[10px] uppercase tracking-wider bp-surface",
                blueprint ? "border-brass text-brass" : "border-ink/30"
              )}
            >
              {blueprint ? "Aa" : "Bp"}
            </button>
            <button
              onClick={() => setOpen(!open)}
              aria-label="Menu"
              className="grid h-10 w-10 place-items-center border border-ink/30 bp-surface"
            >
              <div className="space-y-1.5">
                <motion.span
                  animate={open ? { rotate: 45, y: 3.5 } : { rotate: 0, y: 0 }}
                  className="block h-px w-5 bg-current"
                />
                <motion.span
                  animate={open ? { rotate: -45, y: -3.5 } : { rotate: 0, y: 0 }}
                  className="block h-px w-5 bg-current"
                />
              </div>
            </button>
          </div>

          <button
            onClick={toggle}
            aria-label="Toggle blueprint mode"
            className={cn(
              "hidden h-10 items-center border px-3 text-[10px] uppercase tracking-widest2 lg:flex bp-surface",
              blueprint ? "border-brass text-brass" : "border-ink/30"
            )}
            data-cursor={blueprint ? "ivory" : "blue"}
          >
            {blueprint ? "Ivory mode" : "Blueprint"}
          </button>
        </div>
      </header>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ clipPath: "inset(0 0 100% 0)" }}
            animate={{ clipPath: "inset(0 0 0% 0)" }}
            exit={{ clipPath: "inset(0 0 100% 0)" }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            className="fixed inset-0 z-[90] flex flex-col justify-center bg-ivory px-8 bp-surface bp-grid lg:hidden"
          >
            <nav className="space-y-2">
              {LINKS.map((l, i) => (
                <motion.div
                  key={l.href}
                  initial={{ y: 40, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: 0.15 + i * 0.07, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                >
                  <Link
                    href={l.href}
                    className="block font-display text-4xl font-light py-2 bp-ink"
                  >
                    {l.label}
                  </Link>
                </motion.div>
              ))}
              <motion.div
                initial={{ y: 40, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.55, duration: 0.5 }}
                className="pt-6"
              >
                <Link href="/book" className="btn-primary">
                  Book a Consultation
                </Link>
              </motion.div>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
