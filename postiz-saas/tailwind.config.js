/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./app/**/*.{js,ts,jsx,tsx}", "./components/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        canvas: "#0B0D0F",
        panel: "#15181C",
        line: "#262B31",
        ink: "#EDEDE7",
        dim: "#8A9099",
        signal: "#F5A623", // the one accent: "signal strength" amber
        signalDim: "#F5A62333",
        good: "#4ADE80",
        bad: "#F87171",
      },
      fontFamily: {
        display: ["'Söhne'", "system-ui", "sans-serif"],
        mono: ["'JetBrains Mono'", "ui-monospace", "SFMono-Regular", "monospace"],
      },
    },
  },
  plugins: [],
};
