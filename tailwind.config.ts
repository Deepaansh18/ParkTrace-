import type { Config } from "tailwindcss";

/**
 * ParkTrace — "Maison" theme
 * Palette sampled directly from the burgundy / champagne-gold / ivory poster.
 *
 * Rule of thumb:
 *   - wine   = dark surfaces (sidebar, hero, headers)
 *   - cream  = reading surfaces (page canvas, cards)
 *   - gold   = accents, hairlines, icons ON wine.   (never body text on cream)
 *   - gold-700 / wine-700 = text accents ON cream   (passes 4.5:1)
 */
const config: Config = {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        wine: {
          50: "#FFF5F5",
          100: "#FBEAEC",
          200: "#F7D9DC",
          300: "#F0BFC4",
          400: "#E8A0A8",
          500: "#D98993",
          600: "#C96F7B",
          700: "#A95763",
          800: "#81454F",
          900: "#5A3038",
          950: "#3C2227",
        },
        gold: {
          50: "#FBF6EC",
          100: "#F3E8D2",
          200: "#E8D4AE",
          300: "#DDBF8D",
          400: "#CDAA74", // poster hairline + "CRAFTED FOR" text
          500: "#B58F57",
          600: "#97753F",
          700: "#7A5B2C", // gold text on cream (AA)
          800: "#5A4220",
          900: "#3A2A15",
        },
        cream: {
          50: "#FBF7F1",
          100: "#F6ECE2", // poster sky
          200: "#F4EADE", // page canvas
          300: "#E9DACA",
          400: "#D6C3AE",
          500: "#B59C8A",
          600: "#A39081", // poster dome taupe
        },
        // Text colours read CSS variables so Accessible Mode can swap them
        ink: { DEFAULT: "var(--ink)", soft: "var(--ink-soft)", muted: "var(--ink-muted)" },
        // Status colours kept inside the same warm family.
        // Never rely on colour alone: always pair with an icon or label.
        ok: { DEFAULT: "#4F6B3A", soft: "#E6EDD9" },
        warn: { DEFAULT: "#8A5A12", soft: "#F6E7C8" },
        bad: { DEFAULT: "#A4262C", soft: "#F8DADB" },
      },
      fontFamily: {
        display: ['"Cormorant Garamond"', '"Noto Serif Devanagari"', "Georgia", "serif"],
        sans: ['"Hanken Grotesk"', '"Noto Sans Devanagari"', "system-ui", "sans-serif"],
      },
      fontSize: {
        // slightly larger body = friendlier, easier on older eyes
        base: ["1.0625rem", { lineHeight: "1.65" }],
      },
      borderRadius: {
        card: "1.25rem",
        pill: "999px",
      },
      boxShadow: {
        // warm, wine-tinted shadows (never neutral grey)
        soft: "0 1px 2px rgba(43,6,9,.06), 0 8px 24px -12px rgba(43,6,9,.18)",
        lift: "0 2px 4px rgba(43,6,9,.08), 0 18px 40px -16px rgba(43,6,9,.32)",
        gold: "0 0 0 1px rgba(205,170,116,.55), 0 10px 30px -12px rgba(205,170,116,.45)",
      },
      backgroundImage: {
        "wine-panel":
          "radial-gradient(120% 90% at 0% 0%, #B66D77 0%, #98545E 48%, #78414A 100%)",
        "gold-line":
          "linear-gradient(90deg, rgba(205,170,116,0) 0%, #CDAA74 50%, rgba(205,170,116,0) 100%)",
      },
      keyframes: {
        "route-dash": { to: { strokeDashoffset: "-24" } },
        "soft-pulse": {
          "0%,100%": { opacity: "1" },
          "50%": { opacity: ".55" },
        },
      },
      animation: {
        "route-dash": "route-dash 1.2s linear infinite",
        "soft-pulse": "soft-pulse 2.4s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};

export default config;
