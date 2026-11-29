/**
 * app.json дээр нэмэлт тохиргоо:
 *  - EXPO_BASE_URL=/app — вэб хувилбарыг сайтын /app дор байрлуулахад (production build)
 */
module.exports = ({ config }) => ({
  ...config,
  experiments: {
    ...config.experiments,
    ...(process.env.EXPO_BASE_URL ? { baseUrl: process.env.EXPO_BASE_URL } : {}),
  },
});
