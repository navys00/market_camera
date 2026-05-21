const { withAppBuildGradle } = require('@expo/config-plugins');

/** Ensures ML Kit text recognition dependency is linked on Android. */
function withMlKit(config) {
  return withAppBuildGradle(config, (config) => {
    if (config.modResults.language === 'groovy') {
      const snippet = "implementation 'com.google.mlkit:text-recognition:16.0.1'";
      if (!config.modResults.contents.includes('text-recognition')) {
        config.modResults.contents = config.modResults.contents.replace(
          /dependencies\s*\{/,
          `dependencies {\n        ${snippet}`
        );
      }
    }
    return config;
  });
}

module.exports = withMlKit;
