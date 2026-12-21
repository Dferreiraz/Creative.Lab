/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./index.html",
    "./school-escape-game/**/*.{html,js}",
    "./reddit-insights/**/*.{html,js}",
    "./nexus-digital/**/*.{html,js}",
    "./pixel-art-editor/**/*.{html,js}",
    "./sorting-visualizer/**/*.{html,js}"
  ],
  theme: {
    extend: {
      colors: {
        bg: "var(--c-bg)",
        "bg-2": "var(--c-bg-2)",
        card: "var(--c-card)",
        "card-hover": "var(--c-card-hover)",
        badge: "var(--c-badge)",
        line: "var(--c-border)",
        "line-strong": "var(--c-border-strong)",
        ink: "var(--c-text)",
        muted: "var(--c-muted)",
        brand: "var(--c-primary)",
        brand2: "var(--c-secondary)",
        accent: "var(--c-accent)",
        accent2: "var(--c-accent-2)",
        warn: "var(--c-warn)",
        danger: "var(--c-danger)",
        ok: "var(--c-ok)"
      },
      fontFamily: {
        heading: "var(--font-heading)",
        body: "var(--font-body)"
      }
    }
  },
  plugins: []
};
