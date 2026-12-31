/** Resolve retired numeric manuals and links to the former Scalars guide. */
export function legacyManualRedirect(pathname, baseUrl = '/', hash = '') {
  if (!pathname.startsWith(baseUrl)) return null;
  const relativePath = pathname.slice(baseUrl.length);
  const scalars = relativePath.match(/^(manual\/(?:next\/)?)stdlib\/scalars\/?$/);
  if (scalars) {
    const member = hash.toLowerCase().split('--')[0].match(/^#(int|float|bool)([a-z0-9]*)$/);
    const root = baseUrl + scalars[1];
    if (!member) return root + 'stdlib/overview';
    const [, module, name] = member;
    return root + 'stdlib/' + module + (name ? '#' + module + name : '');
  }
  return /^manual\/v?\d+\.\d+\.\d+(?:\/|$)/.test(relativePath)
    ? `${baseUrl}manual/`
    : null;
}
