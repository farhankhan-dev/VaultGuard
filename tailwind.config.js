/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        canvas: '#F3F7FA',
        sidebar: '#0F172A',
        ink: '#0F172A',
        forensic: {
          bg: '#0B0D12',
          surface: '#12151D',
          text: '#E8E6E1',
          gold: '#E0A93B',
        },
        sienna: {
          DEFAULT: '#2563EB',
          hover: '#1D4ED8',
          light: '#EFF6FF',
        },
        stone: '#CBD5E1',
        warmborder: '#E2E8F0',
        muted: '#64748B',
        threat: {
          red: '#DC2626',
          amber: '#D97706',
          safe: '#059669',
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
        card: '0 1px 3px rgba(15, 23, 42, 0.05), 0 4px 14px rgba(15, 23, 42, 0.04)',
        modal: '0 20px 45px rgba(15, 23, 42, 0.18), 0 4px 12px rgba(15, 23, 42, 0.08)',
      },
    },
  },
  plugins: [],
};
