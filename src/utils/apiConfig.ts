export function getBackendBaseUrl(): string {
  const stored = localStorage.getItem('fletes_backend_url');
  if (stored) return stored;

  const origin = window.location.origin;
  const href = window.location.href;

  // 1. If we are inside the AI Studio sandboxed iframe, origin might be 'null'
  // but href will be something like https://ais-dev-...run.app/
  if (origin === 'null' || !origin) {
    if (href.startsWith('http://') || href.startsWith('https://')) {
      // In a browser/iframe, return empty to use relative paths which the browser resolves perfectly
      return '';
    }
    // Fallback if not HTTP
    return 'https://ais-pre-b2ln7366iobo4v5w2wwye2-403689654075.us-east1.run.app';
  }

  // 2. If running inside a hybrid app / WebView / APK (file://, capacitor://, ionic://, etc.)
  if (
    origin.startsWith('file:') ||
    origin.startsWith('capacitor:') ||
    origin.startsWith('ionic:') ||
    (origin.includes('localhost') && !origin.includes(':3000'))
  ) {
    // Default production backend URL for the compiled APK
    return 'https://ais-pre-b2ln7366iobo4v5w2wwye2-403689654075.us-east1.run.app';
  }

  // 3. Normal browser (direct tab, run.app, vercel.app, etc.)
  return origin;
}

export function setBackendBaseUrl(url: string) {
  if (!url) {
    localStorage.removeItem('fletes_backend_url');
  } else {
    // Ensure it starts with http/https
    let cleanUrl = url.trim();
    if (!/^https?:\/\//i.test(cleanUrl)) {
      cleanUrl = `https://${cleanUrl}`;
    }
    localStorage.setItem('fletes_backend_url', cleanUrl);
  }
}

export function getApiUrl(path: string): string {
  const base = getBackendBaseUrl().replace(/\/$/, '');
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  return `${base}${cleanPath}`;
}
