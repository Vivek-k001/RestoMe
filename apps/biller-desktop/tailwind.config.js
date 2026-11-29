/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}', '../../shared/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Plus Jakarta Sans', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
        display: ['Bebas Neue', 'Plus Jakarta Sans', 'sans-serif'],
        mono: ['JetBrains Mono', 'Courier New', 'monospace'],
      },
      colors: {
        coral: '#FF5A52',
        tangerine: '#FF9500',
        sunflower: '#FFCC00',
        mint: '#34C759',
        sky: '#30B0C7',
        royal: '#007AFF',
        violet: '#AF52DE',
      },
    },
  },
  plugins: [],
};
