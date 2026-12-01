/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#17211c',
        muted: '#69746d',
        paper: '#f6f5f0',
        line: '#e5e6df',
        forest: '#285b45',
        lime: '#c4e86b',
        clay: '#e27451'
      },
      fontFamily: {
        sans: ['DM Sans', 'sans-serif'],
        display: ['Manrope', 'sans-serif']
      },
      boxShadow: {
        soft: '0 20px 60px rgba(23, 33, 28, 0.08)'
      }
    }
  },
  plugins: []
}
