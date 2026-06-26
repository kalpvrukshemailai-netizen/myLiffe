/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./app/**/*.{js,jsx,ts,tsx}", "./src/**/*.{js,jsx,ts,tsx}"],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        background: '#000000',
        surface: '#111111',
        primary: '#ffffff',
        text: '#ffffff',
        muted: '#888888',
        border: '#333333'
      }
    },
  },
  plugins: [],
};
