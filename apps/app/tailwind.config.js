/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: ['./src/**/*.{js,jsx,ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        brand: {
          canvas: '#F5F7FA',
          card: '#FFFFFF',
          soft: '#EFF3F8',
          blue: '#1B5EFF',
          blueDark: '#1246CC',
          ink: '#0F172A',
          muted: '#64748B',
          sos: '#EF4444',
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
