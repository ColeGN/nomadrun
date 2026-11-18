/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./app/**/*.{js,jsx,ts,tsx}', './components/**/*.{js,jsx,ts,tsx}'],
  darkMode: 'class',
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        bg: '#0B0B0F',
        surface: '#15161C',
        'surface-2': '#1C1D26',
        border: '#2A2B36',
        primary: '#7CFF4F',
        secondary: '#FF7A29',
        muted: {
          DEFAULT: '#8B8E9A',
          foreground: '#8B8E9A',
        },
        ink: '#F4F5F7',
        danger: '#FF4D6A',
        warn: '#FFC857',
        background: '#0B0B0F',
        foreground: '#F4F5F7',
        card: {
          DEFAULT: '#15161C',
          foreground: '#F4F5F7',
        },
        ring: '#7CFF4F',
      },
      fontFamily: {
        display: ['System'],
      },
    },
  },
  plugins: [],
};
