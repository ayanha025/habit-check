import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import 'pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css';
import 'white-ds/style.css';
import './app.css';
import { App } from './App';
import './native/saveFile';

document.documentElement.dataset.brand = 'habit';

if (import.meta.env.PROD && !window.HabitAndroid) {
  // 인터넷 없이도 열리게(pwa.ts), 저장 공간이 모자랄 때 기록이 지워지지 않게. 안 돼도 앱은 그대로 쓴다
  navigator.serviceWorker?.register('./sw.js').catch(() => {});
  navigator.storage?.persist?.().catch(() => {});
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
