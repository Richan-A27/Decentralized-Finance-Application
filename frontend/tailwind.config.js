/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        darkBg: "#0f111a",
        darkPanel: "#161b22",
        brandAccent: "#4f46e5",
        brandHighlight: "#38bdf8",
        success: "#10b981",
        danger: "#ef4444"
      },
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
      }
    },
  },
  plugins: [],
}
