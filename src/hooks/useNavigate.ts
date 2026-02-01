import { useState, useEffect, useCallback } from 'react';
import { navigateToPage, getCurrentPage, initializePageNavigation } from '../utils/navigation';

export function useNavigate() {
  const navigate = (path: string, replace: boolean = false) => {
    if (replace) {
      window.history.replaceState(null, '', path);
    } else {
      window.history.pushState(null, '', path);
    }

    window.dispatchEvent(new PopStateEvent('popstate'));
  };

  return navigate;
}

export function usePageNavigation(defaultPage: string = 'dashboard') {
  const [currentPage, setCurrentPage] = useState(() => getCurrentPage() || defaultPage);

  useEffect(() => {
    const initialPage = getCurrentPage() || defaultPage;

    if (initialPage !== currentPage) {
      setCurrentPage(initialPage);
    }

    const cleanup = initializePageNavigation((pageId) => {
      setCurrentPage(pageId);
      localStorage.setItem('selectedPage', pageId);
    });

    return cleanup;
  }, []);

  const navigate = useCallback((pageId: string, options?: { replace?: boolean }) => {
    navigateToPage(pageId, options);
    setCurrentPage(pageId);
  }, []);

  return { currentPage, navigate };
}
