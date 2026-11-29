/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}', '../../shared/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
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
