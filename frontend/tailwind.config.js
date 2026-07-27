/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Segoe UI Variable"', '"Segoe UI"', 'Outfit', 'Inter', 'system-ui', 'sans-serif'],
      },
      colors: {
        metro: {
          dark: '#0c0c0e',
          surface: '#16161a',
          card: '#1e1e24',
          border: 'rgba(255, 255, 255, 0.1)',
          blue: '#0078d4',
          cyan: '#00b7c3',
          purple: '#744da9',
          pink: '#e3008c',
          orange: '#f74c00',
          green: '#107c41',
        }
      }
    },
  },
  plugins: [],
}
