// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    // liquid-glass: the Liquid Glass UI kit, copied unchanged from its repository.
    ignores: ['dist/*', 'src/components/liquid-glass/*'],
  },
]);
