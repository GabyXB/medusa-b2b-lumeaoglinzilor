module.exports = {
  darkMode: "class",
  presets: [require("@medusajs/ui-preset")],
  content: [
    "./src/app/**/*.{js,ts,jsx,tsx}",
    "./src/pages/**/*.{js,ts,jsx,tsx}",
    "./src/components/**/*.{js,ts,jsx,tsx}",
    "./src/modules/**/*.{js,ts,jsx,tsx}",
    "./node_modules/@medusajs/ui/dist/**/*.{js,jsx,ts,tsx}",
    "../../node_modules/@medusajs/ui/dist/**/*.{js,jsx,ts,tsx}",
  ],
  theme: {
    extend: {
      maxWidth: {
        "8xl": "100rem",
      },
      screens: {
        "2xsmall": "320px",
        xsmall: "512px",
        small: "1024px",
        medium: "1280px",
        large: "1440px",
        xlarge: "1680px",
        "2xlarge": "1920px",
      },
      fontFamily: {
        sans: ["var(--font-geist-sans)"],
        display: [
          "var(--font-marcellus)",
          "Marcellus",
          "Georgia",
          "Cambria",
          "serif",
        ],
      },
      colors: {
        // "Vitrina" design world — the shop looked into from the street at dusk.
        // `street-*` is the exterior chrome (header, hero frame, footer);
        // `lamp-*` is the lit interior where shopping actually happens;
        // `brass` is the single accent shared by both.
        street: {
          900: "#1c2530",
          800: "#26313d",
          700: "#35434f",
          ink: "#eae3d3",
          muted: "#9aa7ac",
          line: "#3c4a55",
        },
        lamp: {
          bg: "#f6efe1",
          surface: "#fffdf7",
          raised: "#fbf5ea",
          ink: "#241f1a",
          muted: "#6b6156",
          line: "#e3d8c4",
        },
        brass: {
          DEFAULT: "#b6893f",
          deep: "#8a6222",
          tint: "#efe2c6",
        },
      },
      keyframes: {
        "accordion-open": {
          from: { height: 0 },
          to: { height: "var(--radix-accordion-content-height)" },
        },
        "accordion-close": {
          from: { height: "var(--radix-accordion-content-height)" },
          to: { height: 0 },
        },
        // The shop lights coming on: used once, on the hero, orchestrated.
        "lamp-in": {
          from: { opacity: 0, transform: "translateY(12px)" },
          to: { opacity: 1, transform: "translateY(0)" },
        },
        "glass-sheen": {
          from: { transform: "translateX(-120%) skewX(-12deg)" },
          to: { transform: "translateX(220%) skewX(-12deg)" },
        },
      },
      animation: {
        "accordion-open": "accordion-open 0.3s ease-out",
        "accordion-close": "accordion-close 0.3s ease-out",
        "lamp-in": "lamp-in 0.7s cubic-bezier(0.22, 1, 0.36, 1) both",
        "glass-sheen": "glass-sheen 2.6s ease-in-out 0.4s both",
      },
    },
  },
}
