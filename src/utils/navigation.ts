export const isDevelopment = () => {
  return window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
};

export const isMainSite = () => {
  const hostname = window.location.hostname;
  return hostname === 'lengo360.com' || hostname === 'www.lengo360.com' || isDevelopment();
};

export const isAppDomain = () => {
  const hostname = window.location.hostname;
  return hostname === 'app.lengo360.com' || isDevelopment();
};

export const isPortalDomain = () => {
  const hostname = window.location.hostname;
  return hostname === 'portal.lengo360.com' || isDevelopment();
};

export const getAppUrl = (path: string = '') => {
  if (isDevelopment()) {
    return path || '/';
  }
  return `https://app.lengo360.com${path}`;
};

export const getPortalUrl = (path: string = '') => {
  if (isDevelopment()) {
    return path || '/';
  }
  return `https://portal.lengo360.com${path}`;
};

export const getMainUrl = (path: string = '') => {
  if (isDevelopment()) {
    return path || '/';
  }
  return `https://lengo360.com${path}`;
};

export const navigateToApp = (path: string = '/dashboard', options: { replace?: boolean } = {}) => {
  const targetUrl = isDevelopment() ? path : (!isAppDomain() ? getAppUrl(path) : path);

  if (options.replace) {
    window.location.replace(targetUrl);
  } else {
    window.location.href = targetUrl;
  }
};

export const navigateToPortal = (path: string = '/portal-login', options: { replace?: boolean } = {}) => {
  const targetUrl = isDevelopment() ? path : (!isPortalDomain() ? getPortalUrl(path) : path);

  if (options.replace) {
    window.location.replace(targetUrl);
  } else {
    window.location.href = targetUrl;
  }
};

export const navigateToMain = (path: string = '/', options: { replace?: boolean } = {}) => {
  const targetUrl = isDevelopment() ? path : ((isAppDomain() || isPortalDomain()) ? getMainUrl(path) : path);

  if (options.replace) {
    window.location.replace(targetUrl);
  } else {
    window.location.href = targetUrl;
  }
};

export const navigateToPage = (pageId: string, options: { replace?: boolean } = {}) => {
  console.log('navigateToPage called with:', pageId, options);
  const currentUrl = new URL(window.location.href);
  currentUrl.searchParams.set('page', pageId);

  if (options.replace) {
    window.history.replaceState({ page: pageId }, '', currentUrl.toString());
  } else {
    window.history.pushState({ page: pageId }, '', currentUrl.toString());
  }

  localStorage.setItem('selectedPage', pageId);
  console.log('Navigation complete - triggering popstate event');
  window.dispatchEvent(new PopStateEvent('popstate', { state: { page: pageId } }));
};

export const getCurrentPage = (): string | null => {
  const urlParams = new URLSearchParams(window.location.search);
  const pageFromUrl = urlParams.get('page');

  if (pageFromUrl) {
    return pageFromUrl;
  }

  return localStorage.getItem('selectedPage');
};

export const initializePageNavigation = (callback: (pageId: string) => void) => {
  const handlePopState = (event: PopStateEvent) => {
    const pageId = event.state?.page || getCurrentPage() || 'dashboard';
    callback(pageId);
  };

  window.addEventListener('popstate', handlePopState);

  return () => {
    window.removeEventListener('popstate', handlePopState);
  };
};
