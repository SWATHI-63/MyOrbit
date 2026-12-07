/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        orbit: { blue: '#3478F6', navy: '#101D36', canvas: '#F7F9FC' },
      },
    },
  },
  plugins: [],
}