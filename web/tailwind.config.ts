import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#eef9f0",
          100: "#d6f0da",
          500: "#2E7D32",
          600: "#256628",
          700: "#1b4e1e",
        },
        skybrand: "#1E88E5",
      },
    },
  },
  plugins: [],
};
export default config;
