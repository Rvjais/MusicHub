/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: ['./src/**/*.{js,jsx,ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        brand: {
          canvas: '#FBF7F8',
          card: '#FFFFFF',
          soft: '#F5EEF0',
          rose: '#FF375C',
          roseStrong: '#E11D48',
          roseDeep: '#BE123C',
          gold: '#FCB404',
          ink: '#1C1418',
          muted: '#786C72',
          sos: '#F04E14',
        },
      },
      fontFamily: {
        display: [
          'PlusJakartaSans_800ExtraBold',
          'PlusJakartaSans_700Bold',
          'sans-serif',
        ],
        sans: [
          'PlusJakartaSans_500Medium',
          'PlusJakartaSans_400Regular',
          'sans-serif',
        ],
        mono: ['JetBrainsMono_700Bold', 'JetBrainsMono_500Medium', 'monospace'],
      },
    },
  },
  plugins: [],
};
