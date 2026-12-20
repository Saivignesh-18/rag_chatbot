/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        // Semantic tokens backed by CSS variables in index.css.
        // Light is the default (:root); the .dark class swaps the palette.
        // Using rgb(var(--x) / <alpha-value>) keeps Tailwind alpha modifiers
        // (e.g. bg-card/60, text-content/80) working across both themes.
        bg: "rgb(var(--bg) / <alpha-value>)",
        panel: "rgb(var(--panel) / <alpha-value>)",
        card: "rgb(var(--card) / <alpha-value>)",
        card2: "rgb(var(--card2) / <alpha-value>)",
        line: "rgb(var(--line) / <alpha-value>)",
        content: "rgb(var(--content) / <alpha-value>)",
        muted: "rgb(var(--muted) / <alpha-value>)",
        subtle: "rgb(var(--subtle) / <alpha-value>)",
        accent: "rgb(var(--accent) / <alpha-value>)",
        // Brand palette = warm neutral "ink" scale for the editorial look.
        // 50-300 warm paper/borders, 500 muted, 600/700 dark-ink primary buttons,
        // 900 near-black warm text. Terracotta accent lives in the `accent` token.
        brand: {
          50: "#faf9f6",
          100: "#f3f1ec",
          200: "#e4e1da",
          300: "#ccc8be",
          400: "#a8a39a",
          500: "#6b6860",
          600: "#1f2937",
          700: "#111827",
          800: "#0f172a",
          900: "#1c1b18",
          950: "#0a0a08",
        },
        surface: {
          DEFAULT: "#0b0f1a",
          50: "#f8fafc",
          100: "#f1f5f9",
          800: "#111827",
          900: "#0b0f1a",
          950: "#070a12",
        },
        // Named editorial palette (warm) for the interior. Usable directly:
        // bg-canvas, bg-paper, bg-sand, bg-subtlebg, border-hairline,
        // border-hairline-strong, bg-ink, hover:bg-ink-hover, bg-terracotta,
        // bg-terracotta-soft, text-terracotta-text, border-terracotta-border.
        canvas: "#FAF9F6",
        paper: "#FFFFFF",
        sand: "#F3F1EC",
        subtlebg: "#EFECE6",
        hairline: { DEFAULT: "#E4E1DA", strong: "#CCC8BE" },
        ink: { DEFAULT: "#1F2937", hover: "#111827" },
        terracotta: {
          DEFAULT: "#C26A3E",
          soft: "#F9EEE7",
          border: "#E7C2AE",
          text: "#9E4E28",
        },
        // Forest/mint kept for the login screen (built to the earlier prototype).
        forest: { DEFAULT: "#2D4A36", dark: "#1F3626", light: "#3E624A" },
        mint: { DEFAULT: "#63C78A", soft: "#E8F7EE", deep: "#3CA467" },
      },
      fontFamily: {
        sans: [
          "Inter",
          "ui-sans-serif",
          "system-ui",
          "-apple-system",
          "Segoe UI",
          "Roboto",
          "Helvetica Neue",
          "Arial",
          "sans-serif",
        ],
        serif: ["Newsreader", "Georgia", "Cambria", "Times New Roman", "serif"],
        mono: ["JetBrains Mono", "ui-monospace", "SFMono-Regular", "monospace"],
        display: ["Newsreader", "Georgia", "serif"],
      },
      boxShadow: {
        sm: "0 1px 2px rgba(28,27,24,0.05)",
        glow: "0 0 0 3px rgba(194,106,62,0.16)",
        card: "0 1px 2px rgba(28,27,24,0.05), 0 4px 12px rgba(28,27,24,0.04)",
        soft: "0 1px 2px rgba(28,27,24,0.04), 0 10px 30px rgba(28,27,24,0.06)",
        modal: "0 16px 40px -12px rgba(28,27,24,0.18), 0 2px 8px rgba(28,27,24,0.06)",
        glass: "0 8px 32px rgba(28,27,24,0.12), inset 0 1px 0 rgba(255,255,255,0.6)",
        luxury:
          "0 24px 64px -16px rgba(28,27,24,0.14), 0 8px 24px -8px rgba(28,27,24,0.06), inset 0 1px 0 rgba(255,255,255,0.85)",
      },
      keyframes: {
        "fade-in": {
          from: { opacity: "0" },
          to: { opacity: "1" },
        },
        shimmer: {
          "100%": { transform: "translateX(100%)" },
        },
        "bounce-dot": {
          "0%, 80%, 100%": { transform: "scale(0.6)", opacity: "0.4" },
          "40%": { transform: "scale(1)", opacity: "1" },
        },
      },
      animation: {
        "fade-in": "fade-in 0.3s ease-out both",
        shimmer: "shimmer 1.6s infinite",
      },
    },
  },
  plugins: [],
};
