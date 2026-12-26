import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: 'class',
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#F2F5FA',
          100: '#E3EAF4',
          200: '#C7D5E8',
          300: '#9BB3D4',
          400: '#6F8FBC',
          500: '#4F70A3',
          600: '#3A5787',
          700: '#2D456E',
          800: '#223658',
          900: '#192742',
        },
      },
    },
  },
  plugins: [],
};

export default config;
