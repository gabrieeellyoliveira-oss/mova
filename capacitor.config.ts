import type { CapacitorConfig } from '@capacitor/cli'

/**
 * App do iPhone (TestFlight, só a Gabi). O app abre o mova publicado na Vercel,
 * então cada deploy chega no app sem gerar build novo. Ver docs/ios.md.
 */
const config: CapacitorConfig = {
  appId: 'com.gabi.mova',
  appName: 'mova',
  webDir: 'dist',
  backgroundColor: '#0C0A0E',
  server: {
    url: 'https://mova-eosin.vercel.app',
    cleartext: false,
  },
  ios: {
    // tela inteira: o layout usa env(safe-area-inset-*) (barra de cima escura sob o relógio)
    contentInset: 'never',
    backgroundColor: '#0C0A0E',
    limitsNavigationsToAppBoundDomains: false,
  },
}

export default config
