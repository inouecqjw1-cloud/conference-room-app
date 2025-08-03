/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}", // このように修正
  ],
  theme: {
    extend: {},
  },
  plugins: [],
}