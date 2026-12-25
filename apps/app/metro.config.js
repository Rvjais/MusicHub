const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');
const { withNativeWind } = require('nativewind/metro');

const projectRoot = __dirname;
const sharedRoot = path.resolve(projectRoot, '../../packages/shared');

const config = getDefaultConfig(projectRoot);

config.watchFolders = [...(config.watchFolders || []), sharedRoot];
config.resolver = {
  ...config.resolver,
  extraNodeModules: {
    ...(config.resolver?.extraNodeModules || {}),
    '@showwale/shared': path.join(sharedRoot, 'src/index.ts'),
  },
};

module.exports = withNativeWind(config, {
  input: './src/global.css',
  // NativeWind counts 1rem as 14 on phones but browsers use 16, which made the
  // whole Android app smaller than the web app.
  inlineRem: 16,
});
