// Everything is configured in app.json. This file only lets the web export be
// served from a sub-path (e.g. /app on the website's domain) when
// EXPO_WEB_BASE_URL is set — see apps/web/scripts/build-with-app.mjs.
// Native builds and local `expo start` are unaffected.
const fs = require('node:fs');
const path = require('node:path');

module.exports = ({ config }) => {
  // Firebase file for Android push alerts; used as soon as it is added here.
  if (fs.existsSync(path.join(__dirname, 'google-services.json'))) {
    config.android = {
      ...config.android,
      googleServicesFile: './google-services.json',
    };
  }

  const baseUrl = process.env.EXPO_WEB_BASE_URL;
  if (!baseUrl) return config;

  return {
    ...config,
    experiments: { ...config.experiments, baseUrl },
  };
};
