module.exports = {
  content: ["./src/**/*.{tsx,ts}", "./public/index.html"],
  theme: {
    extend: {
      colors: {
        ink: "#090d12",
        mint: "#80ffcf",
        fog: "#abb8c7",
        edge: "#26323b",
      },
      fontFamily: {
        sans: ["Manrope", "Arial", "sans-serif"],
        display: ["Space", "Arial", "sans-serif"],
      },
    },
  },
};
