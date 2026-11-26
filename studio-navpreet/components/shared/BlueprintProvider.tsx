"use client";

import { createContext, useContext, useEffect, useState } from "react";

const BlueprintContext = createContext<{
  blueprint: boolean;
  toggle: () => void;
}>({ blueprint: false, toggle: () => {} });

export function useBlueprint() {
  return useContext(BlueprintContext);
}

export default function BlueprintProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [blueprint, setBlueprint] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem("snk-blueprint");
    if (saved === "1") {
      setBlueprint(true);
      document.documentElement.classList.add("blueprint");
    }
  }, []);

  const toggle = () => {
    setBlueprint((b) => {
      const next = !b;
      document.documentElement.classList.toggle("blueprint", next);
      localStorage.setItem("snk-blueprint", next ? "1" : "0");
      return next;
    });
  };

  return (
    <BlueprintContext.Provider value={{ blueprint, toggle }}>
      {children}
    </BlueprintContext.Provider>
  );
}
