import { registerRootComponent } from 'expo';
import { Platform } from 'react-native';

import App from './App';

registerRootComponent(App);

// 웹에 올린 버전은 인터넷이 없어도 열리도록 한다 (public/sw.js)
if (Platform.OS === 'web' && !__DEV__ && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js').catch((error) => console.warn('오프라인 준비 실패', error));
}
