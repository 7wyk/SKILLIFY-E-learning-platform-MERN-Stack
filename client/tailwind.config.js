/** @type {import('tailwindcss').Config} */
export default {
    content: ['./index.html', './src/**/*.{js,jsx}'],
    theme: {
        extend: {
            colors: {
                primary: {
                    DEFAULT: '#CDFF00',
                    50: '#F5FFE6',
                    100: '#EBFFCC',
                    200: '#DCFF99',
                    300: '#CDFF66',
                    400: '#CDFF33',
                    500: '#CDFF00',
                    600: '#A3CC00',
                    700: '#7A9900',
                    800: '#526600',
                    900: '#293300',
                },
                dark: {
                    DEFAULT: '#000000',
                    50: '#1A1A1A',
                    100: '#0D0D0D',
                },
            },
            fontFamily: {
                sans: ['Inter', 'system-ui', 'sans-serif'],
                display: ['Outfit', 'Inter', 'sans-serif'],
            },
            boxShadow: {
                'glow': '0 0 20px rgba(205, 255, 0, 0.3)',
                'glow-lg': '0 0 40px rgba(205, 255, 0, 0.4)',
            },
            animation: {
                'fade-in': 'fadeIn 0.5s ease-in-out',
                'slide-up': 'slideUp 0.5s ease-out',
                'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
            },
            keyframes: {
                fadeIn: {
                    '0%': { opacity: '0' },
                    '100%': { opacity: '1' },
                },
                slideUp: {
                    '0%': { transform: 'translateY(20px)', opacity: '0' },
                    '100%': { transform: 'translateY(0)', opacity: '1' },
                },
            },
        },
    },
    plugins: [],
};
