// plugins/withWidgetExported.js
// This plugin ensures all widget receivers have android:exported="true"
// which is required for Android 12+ to allow the system launcher to discover widgets.
const { withAndroidManifest } = require('@expo/config-plugins');

const withWidgetExported = (config) => {
  return withAndroidManifest(config, async (config) => {
    const application = config.modResults.manifest.application[0];
    const receivers = application.receiver || [];

    const widgetNames = ['TodayWidget', 'LargeTaskWidget', 'DashboardWidget'];

    receivers.forEach((receiver) => {
      const name = receiver.$?.['android:name'] || '';
      const isWidget = widgetNames.some((w) => name.includes(w));
      if (isWidget) {
        receiver.$['android:exported'] = 'true';
      }
    });

    return config;
  });
};

module.exports = withWidgetExported;
