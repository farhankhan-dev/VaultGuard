/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        canvas: '#FAF9F6',
        sidebar: '#1E1F22',
        ink: '#1A1A1A',
        forensic: {
          bg: '#0B0D12',
          surface: '#12151D',
          text: '#E8E6E1',
          gold: '#E0A93B',
        },
        sienna: {
          DEFAULT: '#B5542D',
          hover: '#9E4623',
          light: '#F6EAE4',
        },
        stone: '#D6CFC7',
        warmborder: '#E5E0D8',
        muted: '#6B6B6B',
        threat: {
          red: '#C83E3E',
          amber: '#B8860B',
          safe: '#2E7D5B',
        },
      },
      fontFamily: {
        brand: ['"DM Serif Display"', 'Georgia', 'serif'],
        serif: ['"Playfair Display"', 'Georgia', 'serif'],
        forensic: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      boxShadow: {
        card: '0 1px 3px rgba(26, 26, 26, 0.04), 0 4px 12px rgba(26, 26, 26, 0.03)',
        modal: '0 20px 45px rgba(26, 26, 26, 0.18), 0 4px 12px rgba(26, 26, 26, 0.08)',
      },
    },
  },
  plugins: [],
};
