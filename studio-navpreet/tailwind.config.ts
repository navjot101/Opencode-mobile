import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        ivory: {
          DEFAULT: "#F5F1E8",
          soft: "#EFE9DC",
          deep: "#E7DFCE",
        },
        ink: {
          DEFAULT: "#1C1B18",
          soft: "#3A3833",
          mute: "#6B675E",
        },
        terra: {
          DEFAULT: "#C4623A",
          deep: "#A34E2C",
          soft: "#E0A184",
        },
        brass: {
          DEFAULT: "#B08D4C",
          soft: "#D3BC8A",
        },
        blueprint: {
          DEFAULT: "#0E2A52",
          deep: "#081C3A",
          line: "#3D6CB0",
          glow: "#7FA8E0",
        },
      },
      fontFamily: {
        display: ["var(--font-fraunces)", "Georgia", "serif"],
        body: ["var(--font-inter)", "system-ui", "sans-serif"],
      },
      letterSpacing: {
        widest2: "0.25em",
      },
      transitionTimingFunction: {
        swift: "cubic-bezier(0.22, 1, 0.36, 1)",
        expo: "cubic-bezier(0.16, 1, 0.3, 1)",
      },
      animation: {
        marquee: "marquee 28s linear infinite",
        shimmer: "shimmer 1.8s linear infinite",
        "spin-slow": "spin 24s linear infinite",
      },
      keyframes: {
        marquee: {
          "0%": { transform: "translateX(0)" },
          "100%": { transform: "translateX(-50%)" },
        },
        shimmer: {
          "0%": { backgroundPosition: "-400px 0" },
          "100%": { backgroundPosition: "400px 0" },
        },
      },
    },
  },
  plugins: [],
};

export default config;
