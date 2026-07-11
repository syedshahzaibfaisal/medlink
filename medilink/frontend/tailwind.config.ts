import type { Config } from "tailwindcss";

export default {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        primary: { DEFAULT: "#0d9488", dark: "#0f766e" }, // teal — healthcare, calm/trustworthy
      },
    },
  },
  plugins: [],
} satisfies Config;
