import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.koidyavol.masterpg',
  appName: 'Eldoria',
  webDir: 'dist',
  backgroundColor: '#0e1512',
  android: {
    allowMixedContent: false,
  },
};

export default config;
