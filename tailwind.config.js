/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      keyframes: {
        'stat-jump': {
          '0%, 100%': { transform: 'scale(1)' },
          '50%': { transform: 'scale(1.5) translateY(-2px)' },
        },
      },
      animation: {
        'stat-jump': 'stat-jump 0.7s ease-in-out',
      },
    },
  },
  plugins: [],
}
