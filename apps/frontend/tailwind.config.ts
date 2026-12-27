import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: 'class',
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#FBF4F1',
          100: '#F5E5DE',
          200: '#E8C6B8',
          300: '#D6A08B',
          400: '#BE795F',
          500: '#A45D44',
          600: '#8A4933',
          700: '#6F3928',
          800: '#582D20',
          900: '#422118',
        },
      },
    },
  },
  plugins: [],
};

export default config;
