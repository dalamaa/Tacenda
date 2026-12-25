import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
        mono: ["var(--font-mono)", "ui-monospace", "monospace"],
      },
      colors: {
        vault: {
          bg: "#090A0D",
          surface: "#111318",
          elevated: "#181B22",
          border: "rgba(255, 255, 255, 0.08)",
          accent: "#38BDF8",
          shield: "#10B981",
        },
      },
    },
  },
  plugins: [],
};
export default config;
