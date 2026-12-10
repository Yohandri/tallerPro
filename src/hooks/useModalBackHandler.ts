import { useEffect, useRef } from 'react';

/**
 * Intercepts the browser / Android hardware Back button while a modal is open
 * so pressing Back closes the modal instead of leaving the current page.
 */
export function useModalBackHandler(onClose: () => void) {
  const onCloseRef = useRef(onClose);
  const closedByPopStateRef = useRef(false);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    closedByPopStateRef.current = false;
    window.history.pushState({ tallerproModal: true }, '');

    const handlePopState = () => {
      closedByPopStateRef.current = true;
      onCloseRef.current();
    };

    window.addEventListener('popstate', handlePopState);

    return () => {
      window.removeEventListener('popstate', handlePopState);
      if (!closedByPopStateRef.current && window.history.state?.tallerproModal) {
        window.history.back();
      }
    };
  }, []);
}
