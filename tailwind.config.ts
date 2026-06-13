import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        paper: "#F2F0EB",
        surface: "#E7E3D8",
        ink: "#1C1B19",
        "ink-soft": "#6B6A63",
        accent: "#2451E0",
        "accent-soft": "#D8E0FB",
      },
      fontFamily: {
        sans: ["var(--font-inter)", "ui-sans-serif", "sans-serif"],
        mono: ["var(--font-jbmono)", "ui-monospace", "monospace"],
      },
    },
  },
  plugins: [],
};

export default config;
