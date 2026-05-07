import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#fdf6f0",
          100: "#f9e7d6",
          200: "#f0c89d",
          300: "#e6a25e",
          400: "#dd8434",
          500: "#c66722",
          600: "#a04d18",
          700: "#7e3a13",
          800: "#5b2a0e",
          900: "#3d1c09",
        },
      },
      fontFamily: {
        sans: [
          "ui-sans-serif",
          "system-ui",
          "-apple-system",
          "Segoe UI",
          "Roboto",
          "Inter",
          "sans-serif",
        ],
      },
    },
  },
  plugins: [],
};

export default config;
