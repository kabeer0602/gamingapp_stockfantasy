/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        fintech: {
          blue: '#2563EB',
          'blue-hover': '#1D4ED8',
          'blue-light': '#EFF6FF',
          navy: '#0F172A',
          'navy-card': '#111827',
          'navy-surface': '#182235',
          'dark-bg': '#090D16',
          'page-light': '#F5F8FF',
          green: '#10B981',
          'green-bg': '#ECFDF5',
          amber: '#F59E0B',
          'amber-bg': '#FFFBEB',
          red: '#EF4444',
          'red-bg': '#FEF2F2',
          border: '#E2E8F0',
          'border-dark': '#1F2937'
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      }
    },
  },
  plugins: [],
};
