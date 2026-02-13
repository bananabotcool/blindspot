/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        bg: '#0a0a0f',
        card: '#14141f',
        accent: '#6c5ce7',
        teal: '#00cec9',
        pink: '#fd79a8',
        text: '#dfe6e9',
        muted: '#636e72',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
