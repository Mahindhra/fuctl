/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        obsidian: '#050807',
        charcoal: '#0b120f',
        forest: {
          950: '#04120c',
          900: '#071f15',
          800: '#0d3323',
          700: '#134932',
        },
        emerald: {
          glow: '#34d399',
          deep: '#059669',
        },
        gold: {
          soft: '#e7c873',
          muted: '#b59449',
          bright: '#f6df9b',
        },
        ivory: '#f4f7f5',
      },
      fontFamily: {
        display: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      boxShadow: {
        emerald: '0 0 40px -10px rgba(52, 211, 153, 0.35)',
        gold: '0 0 35px -10px rgba(231, 200, 115, 0.3)',
        glass: '0 20px 60px -15px rgba(0, 0, 0, 0.7)',
      },
      backgroundImage: {
        'botanical-radial':
          'radial-gradient(ellipse at 50% 0%, rgba(16, 185, 129, 0.14), rgba(5, 8, 7, 0.96) 70%)',
        'gold-sheen':
          'linear-gradient(120deg, rgba(231, 200, 115, 0.12), rgba(52, 211, 153, 0.08), transparent)',
      },
    },
  },
  plugins: [],
};
