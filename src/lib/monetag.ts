const MONETAG_SCRIPT_URLS: readonly string[] = [
  'https://5gvci.com/act/files/tag.min.js?z=12619168',
  'https://quge5.com/88/tag.min.js',
];

const injectedUrls = new Set<string>();

/**
 * Loads unique Monetag ad scripts once per page session on public routes only
 * (never injected on /admin so popups/overlays cannot interfere with site management).
 */
export function loadMonetagScripts(): void {
  if (typeof document === 'undefined') return;
  for (const src of MONETAG_SCRIPT_URLS) {
    if (injectedUrls.has(src)) continue;
    const existing = document.querySelector(`script[src="${src}"]`);
    if (existing) {
      injectedUrls.add(src);
      continue;
    }
    const script = document.createElement('script');
    script.src = src;
    script.async = true;
    script.setAttribute('data-cfasync', 'false');
    document.head.appendChild(script);
    injectedUrls.add(src);
  }
}
