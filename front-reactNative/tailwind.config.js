module.exports = {
  content: ['./src/**/*.{js,jsx,ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        cherry: '#8A1C14',
        almond: '#F7F2EB',
        seafoam: '#85C1B9',
        charcoal: '#2C2C2C',
      },
    },
  },
  plugins: [],
};