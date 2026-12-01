/** Return the Stable landing page only for retired, numeric manual URLs. */
export function legacyManualRedirect(pathname, baseUrl = '/') {
  if (!pathname.startsWith(baseUrl)) return null;
  const relativePath = pathname.slice(baseUrl.length);
  return /^manual\/v?\d+\.\d+\.\d+(?:\/|$)/.test(relativePath)
    ? `${baseUrl}manual/`
    : null;
}
