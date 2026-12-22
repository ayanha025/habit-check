declare global {
  interface Window {
    habitBack?: () => boolean;
  }
}

/** 안드로이드 뒤로 가기: 열린 시트 · 창을 닫거나 홈 탭으로 간다. 더 할 것이 없으면 false(앱이 뒤로 물러난다) */
export function installBack(goHome: () => boolean): () => void {
  window.habitBack = () => {
    if (document.querySelector('[role="dialog"]:not(.habit-intro), [role="alertdialog"]')) {
      (document.activeElement ?? document.body).dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
      return true;
    }
    return goHome();
  };
  return () => {
    delete window.habitBack;
  };
}
