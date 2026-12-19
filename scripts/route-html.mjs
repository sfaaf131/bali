// Applies route-specific metadata to the Vite HTML template. Every replacement is strict: if the
// emitted index.html shape drifts (attribute order, self-closing syntax), the build fails loudly
// instead of silently shipping homepage metadata on every route shell. Replacement callbacks keep
// catalog text containing `$&`/`$1` from being interpreted as String.replace patterns.
export const escapeHtml = (value) => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')

function replaceTag(html, pattern, replacement, label) {
  if (!pattern.test(html)) throw new Error(`route html: missing ${label} marker in the HTML template`)
  return html.replace(pattern, () => replacement)
}

function removeTag(html, pattern, label) {
  if (!pattern.test(html)) throw new Error(`route html: missing ${label} marker in the HTML template`)
  return html.replace(pattern, () => '')
}

export function applyRouteMeta(html, origin, { title, description, path, pathname = path, robots = 'index,follow', canonical = true }) {
  const cleanOrigin = String(origin).replace(/\/+$/, '')
  const url = `${cleanOrigin}${pathname}`
  const safeTitle = escapeHtml(title)
  const safeDescription = escapeHtml(description)
  const safeUrl = escapeHtml(url)
  let out = html
  out = replaceTag(out, /<title>[\s\S]*?<\/title>/, `<title>${safeTitle}</title>`, 'title')
  out = replaceTag(out, /<meta name="description" content="[^"]*"\s*\/?>/, `<meta name="description" content="${safeDescription}" />`, 'description')
  out = replaceTag(out, /<meta name="robots" content="[^"]*"\s*\/?>/, `<meta name="robots" content="${robots}" />`, 'robots')
  out = replaceTag(out, /<meta property="og:url" content="[^"]*"\s*\/?>/, `<meta property="og:url" content="${safeUrl}" />`, 'og:url')
  out = replaceTag(out, /<meta property="og:title" content="[^"]*"\s*\/?>/, `<meta property="og:title" content="${safeTitle}" />`, 'og:title')
  out = replaceTag(out, /<meta property="og:description" content="[^"]*"\s*\/?>/, `<meta property="og:description" content="${safeDescription}" />`, 'og:description')
  out = replaceTag(out, /<meta name="twitter:title" content="[^"]*"\s*\/?>/, `<meta name="twitter:title" content="${safeTitle}" />`, 'twitter:title')
  out = replaceTag(out, /<meta name="twitter:description" content="[^"]*"\s*\/?>/, `<meta name="twitter:description" content="${safeDescription}" />`, 'twitter:description')
  if (canonical) out = replaceTag(out, /<link rel="canonical" href="[^"]*"\s*\/?>/, `<link rel="canonical" href="${safeUrl}" />`, 'canonical')
  else out = removeTag(out, /\s*<link rel="canonical" href="[^"]*"\s*\/?>/, 'canonical')
  return out
}
