/** @type {import('tailwindcss').Config} */
import typography from '@tailwindcss/typography';

export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Kanit', 'sans-serif'],
      },
      typography: {
        DEFAULT: {
          css: {
            a: {
              color: '#00EAEA',
              fontWeight: '600',
              textDecoration: 'underline',
              textUnderlineOffset: '0.18em',
              textDecorationThickness: '1.5px',
              transition: 'color 0.2s ease',
            },
            'a:hover': {
              color: '#7FFBFF',
            },
            'a code': {
              color: 'inherit',
            },
            strong: {
              fontWeight: '800',
            },
            b: {
              fontWeight: '800',
            },
          },
        },
        invert: {
          css: {
            '--tw-prose-links': '#00EAEA',
            '--tw-prose-invert-links': '#00EAEA',
            a: {
              color: '#00EAEA',
              textDecoration: 'underline',
              textUnderlineOffset: '0.18em',
              textDecorationThickness: '1.5px',
              fontWeight: '600',
            },
            'a:hover': {
              color: '#7FFBFF',
            },
            'a code': {
              color: 'inherit',
            },
            strong: {
              color: '#FFFFFF',
              fontWeight: '800',
            },
            b: {
              color: '#FFFFFF',
              fontWeight: '800',
            },
          },
        },
      },
      colors: {
        brand: {
          teal: '#00EAEA',
          'teal-dark': '#00A8B5',
          'teal-mid': '#01C8CE',
          gray: '#324752',
          black: '#192429',
          surface: '#EFF0F1',
          purple: '#6202EE',
          eggplant: '#3B0664',
        },
      },
    },
  },
  plugins: [typography],
}