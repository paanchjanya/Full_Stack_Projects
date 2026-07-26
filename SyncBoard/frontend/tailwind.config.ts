import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./lib/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        "bg-canvas": "#EAF3EF",
        "bg-panel": "#FFFFFF",
        "bg-inset": "#DCEAE3",
        "ink-primary": "#0B1F1A",
        "ink-secondary": "#4A5C56",
        "ink-muted": "#8A9B95",
        "accent-primary": "#0E7C66",
        "accent-secondary": "#1B4DFF",
        "accent-danger": "#E24B4A",
        "accent-warning": "#EF9F27",
        "note-yellow": "#F5D949",
        "note-pink": "#F5A9C8",
        "note-blue": "#A9D9F5",
        "tag-navy": "#1B2A6B",
        "tag-green": "#0E7C66",
        "tag-terracotta": "#B5654A",
        "tag-charcoal": "#2B2F2E",
      },
      boxShadow: {
        brutalSm: "2px 2px 0 #0B1F1A",
        brutalMd: "4px 4px 0 #0B1F1A",
        brutalAccent: "4px 4px 0 #0E7C66",
      },
      fontFamily: {
        display: ["var(--font-display)", "sans-serif"],
        sans: ["var(--font-sans)", "sans-serif"],
      },
      transitionTimingFunction: {
        brutal: "cubic-bezier(0.16, 1, 0.3, 1)",
      },
      transitionDuration: {
        brutal: "350ms",
      },
    },
  },
  plugins: [],
};

export default config;
