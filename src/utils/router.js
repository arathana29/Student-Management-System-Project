/**
 * Parses a browser pathname into a structured route descriptor.
 */
export function parseRoute(pathname = '/') {
  const cleanPath = pathname.split('?')[0] || '/';
  const normalized = cleanPath.replace(/\/+$/, '') || '/';

  if (normalized === '/') {
    return { page: 'dashboard', path: '/' };
  }

  if (normalized === '/students') {
    return { page: 'directory', path: '/students' };
  }

  if (normalized === '/students/new') {
    return { page: 'create', path: '/students/new' };
  }

  const editMatch = /^\/students\/([^/]+)\/edit$/.exec(normalized);
  if (editMatch) {
    return {
      page: 'edit',
      studentId: decodeURIComponent(editMatch[1]),
      path: normalized,
    };
  }

  const detailMatch = /^\/students\/([^/]+)$/.exec(normalized);
  if (detailMatch) {
    return {
      page: 'details',
      studentId: decodeURIComponent(detailMatch[1]),
      path: normalized,
    };
  }

  return { page: 'notFound', path: normalized };
}

/**
 * Navigates cleanly using History API pushState and notifies route listeners.
 */
export function navigateTo(targetUrl) {
  const current = window.location.pathname + window.location.search;
  if (current !== targetUrl) {
    window.history.pushState({}, '', targetUrl);
    window.dispatchEvent(new PopStateEvent('popstate'));
  }
  window.scrollTo({ top: 0, behavior: 'smooth' });
}
