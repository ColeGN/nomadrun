const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');
const { withNativeWind } = require('nativewind/metro');

const config = getDefaultConfig(__dirname);

// react-native-svg imports Node's `buffer`; pnpm may not hoist it into that package.
config.resolver.extraNodeModules = {
  ...(config.resolver.extraNodeModules ?? {}),
  buffer: path.resolve(__dirname, 'node_modules/buffer'),
};

module.exports = withNativeWind(config, { input: './global.css' });
