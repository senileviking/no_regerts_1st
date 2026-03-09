/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: ["class"],
  content: [
    "./src/**/*.{js,jsx,ts,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        syne: ['Syne', 'sans-serif'],
        mono: ['Space Mono', 'monospace'],
      },
      colors: {
        cream: '#FFFDF5',
        void: '#050505',
        neon: {
          green: '#CCFF00',
          pink: '#FF0055',
          purple: '#BF5AF2',
        },
        severity: {
          safe: '#00CC66',
          mild: '#FFCC00',
          questionable: '#FF9900',
          bad: '#FF3300',
          catastrophic: '#660000',
        }
      },
      keyframes: {
        shake: {
          '0%, 100%': { transform: 'translateX(0)' },
          '10%, 30%, 50%, 70%, 90%': { transform: 'translateX(-4px)' },
          '20%, 40%, 60%, 80%': { transform: 'translateX(4px)' },
        },
        'fill-meter': {
          '0%': { width: '0%' },
          '100%': { width: 'var(--fill-width)' },
        },
        'slide-up': {
          '0%': { opacity: '0', transform: 'translateY(20px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'pulse-glow': {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.7' },
        },
        marquee: {
          '0%': { transform: 'translateX(0%)' },
          '100%': { transform: 'translateX(-50%)' },
        },
      },
      animation: {
        shake: 'shake 0.5s ease-in-out',
        'fill-meter': 'fill-meter 1.5s ease-out forwards',
        'slide-up': 'slide-up 0.4s ease-out',
        'pulse-glow': 'pulse-glow 2s ease-in-out infinite',
        marquee: 'marquee 20s linear infinite',
      },
      boxShadow: {
        'brutal': '8px 8px 0px 0px rgba(0,0,0,1)',
        'brutal-sm': '4px 4px 0px 0px rgba(0,0,0,1)',
        'brutal-lg': '12px 12px 0px 0px rgba(0,0,0,1)',
        'brutal-white': '8px 8px 0px 0px rgba(255,255,255,1)',
        'brutal-white-sm': '4px 4px 0px 0px rgba(255,255,255,1)',
        'brutal-white-lg': '12px 12px 0px 0px rgba(255,255,255,1)',
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
}
