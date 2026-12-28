import { useEffect, useRef } from 'react';

/**
 * Intercepts the browser / Android hardware Back button while a modal is open
 * so pressing Back closes the modal instead of leaving the current page.
 * Safe under React StrictMode double-effect invocation and post-submit navigation.
 */
export function useModalBackHandler(onClose: () => void) {
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    const modalId = `tp_modal_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    let pushed = false;
    let closedByPopState = false;

    const handlePopState = () => {
      if (!pushed) return;
      if (window.history.state?.tallerproModalId === modalId) return;
      closedByPopState = true;
      onCloseRef.current();
    };

    // Defer by one tick so React StrictMode's synthetic mount/unmount never pushes/pops history
    const timerId = window.setTimeout(() => {
      window.history.pushState({ ...window.history.state, tallerproModalId: modalId }, '');
      pushed = true;
      window.addEventListener('popstate', handlePopState);
    }, 0);

    return () => {
      window.clearTimeout(timerId);
      window.removeEventListener('popstate', handlePopState);
      if (
        pushed &&
        !closedByPopState &&
        window.history.state?.tallerproModalId === modalId
      ) {
        window.history.back();
      }
    };
  }, []);
}
