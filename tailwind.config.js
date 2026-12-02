/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './index.html',
    './src/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'Poppins', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['Poppins', '"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
      },
      colors: {
        brand: {
          DEFAULT: '#146ef5',
          hover: '#2f7bf6',
          soft: '#5f97f7',
        },
        ink: '#080808',
        hairline: '#e0e0e0',
        surface: '#ffffff',
        subtle: '#fafafa',
        muted: '#f3f3f3',
        alert: '#d92d20',
      },
    },
  },
  plugins: [],
};
