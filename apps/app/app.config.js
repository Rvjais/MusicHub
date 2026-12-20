// Everything is configured in app.json. This file only lets the web export be
// served from a sub-path (e.g. /app on the website's domain) when
// EXPO_WEB_BASE_URL is set — see apps/web/scripts/build-with-app.mjs.
// Native builds and local `expo start` are unaffected.
module.exports = ({ config }) => {
  const baseUrl = process.env.EXPO_WEB_BASE_URL;
  if (!baseUrl) return config;

  return {
    ...config,
    experiments: { ...config.experiments, baseUrl },
  };
};
