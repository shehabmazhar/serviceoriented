import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: 'class',
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#EFF4F0',
          100: '#DCE6DE',
          200: '#BDCEBF',
          300: '#96B29B',
          400: '#6D8F74',
          500: '#507258',
          600: '#3E5B45',
          700: '#304836',
          800: '#243729',
          900: '#1A291E',
        },
      },
    },
  },
  plugins: [],
};

export default config;
