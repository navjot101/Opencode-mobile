import type { Metadata } from "next";
import { isAdmin } from "@/lib/auth";
import { getDb } from "@/lib/store";
import Dashboard from "@/components/studio/Dashboard";
import Login from "@/components/studio/Login";

export const metadata: Metadata = {
  title: "Studio Console",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function StudioPage() {
  const authed = await isAdmin();
  if (!authed) return <Login />;
  return <Dashboard initialDb={getDb()} />;
}
