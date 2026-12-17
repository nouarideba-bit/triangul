/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#0D0D0D',
        linen: '#F2EEE6',
        stone: '#E6DFD2',
        concrete: '#8E8A82',
        bronze: { DEFAULT: '#A27B4E', light: '#C49A68', dark: '#7A5A35' },
        sage: '#8A9A82',
      },
      fontFamily: {
        serif: ['"Fraunces"', 'Georgia', 'serif'],
        sans: ['"Manrope"', 'system-ui', 'sans-serif'],
      },
      letterSpacing: { widest2: '0.32em' },
      transitionTimingFunction: { expo: 'cubic-bezier(0.16, 1, 0.3, 1)' },
    },
  },
  plugins: [],
}
