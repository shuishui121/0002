/** @type {import('tailwindcss').Config} */

export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    container: {
      center: true,
    },
    extend: {
      colors: {
        'ink': {
          50: '#f3f5f0',
          100: '#dfe6d6',
          200: '#b8c9a7',
          300: '#88a473',
          400: '#5e8348',
          500: '#426430',
          600: '#314c24',
          700: '#283c1e',
          800: '#1a2e1a',
          900: '#0e1c0e',
        },
        'bamboo': {
          100: '#f0e4c2',
          200: '#e2cd8e',
          300: '#d4b35a',
          400: '#c9a96e',
          500: '#b0893f',
          600: '#8a6a2f',
          700: '#654d22',
        },
        'vermilion': {
          400: '#c0392b',
          500: '#8b2500',
          600: '#6b1c00',
        },
        'bronze': '#4a7c59',
        'iron': '#555555',
        'flame': '#d4600a',
      },
      fontFamily: {
        'serif-cn': ['"ZCOOL XiaoWei"', '"FangSong"', '"STFangsong"', 'serif'],
      },
      boxShadow: {
        'bamboo': '0 2px 12px rgba(40, 60, 30, 0.25)',
      },
    },
  },
  plugins: [],
};
