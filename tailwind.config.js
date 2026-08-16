/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./app/**/*.{js,jsx,ts,tsx}', './src/**/*.{js,jsx,ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        beer: {
          50: '#fff8eb',
          100: '#ffecc7',
          200: '#ffd68a',
          300: '#ffba4d',
          400: '#ff9a1f',
          500: '#f97c07',
          600: '#dd5a02',
          700: '#b73c06',
          800: '#942f0c',
          900: '#7a280d',
          950: '#461204',
        },
        night: {
          900: '#1a1208',
          800: '#2a1f10',
          700: '#3d2e18',
        },
      },
    },
  },
  plugins: [],
};
