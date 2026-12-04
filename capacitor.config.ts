import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.deutschplan.app',
  appName: 'Deutsch Study Plan',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
};

export default config;
