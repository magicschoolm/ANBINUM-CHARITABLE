import { writeFile } from 'node:fs/promises'

const siteUrl = 'https://anbinum.org'
const apiUrl = 'https://anbinumcharitable-api.anbinum-charity.workers.dev/api/activities'
const publicPages = [
  { path: '/', priority: '1.0' },
  { path: '/about', priority: '0.8' },
  { path: '/mission', priority: '0.8' },
  { path: '/activities', priority: '0.9' },
  { path: '/gallery', priority: '0.7' },
  { path: '/members', priority: '0.7' },
  { path: '/volunteer', priority: '0.7' },
  { path: '/donate', priority: '0.7' },
  { path: '/contact', priority: '0.7' },
  { path: '/blood-connect', priority: '0.7' },
  { path: '/blood-connect/register', priority: '0.6' },
  { path: '/blood-connect/request', priority: '0.6' },
  { path: '/privacy', priority: '0.3' },
]

const escapeXml = value => String(value).replace(/[<>&"']/g, character => ({
  '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;'
})[character])

const entries = publicPages.map(page => ({ ...page, url: `${siteUrl}${page.path}` }))

try {
  const response = await fetch(apiUrl, { signal: AbortSignal.timeout(8000) })
  if (!response.ok) throw new Error(`Activity API returned HTTP ${response.status}`)
  const data = await response.json()
  for (const activity of Array.isArray(data.activities) ? data.activities : []) {
    if (activity.id === undefined || activity.id === null || String(activity.id).trim() === '') continue
    const entry = {
      url: `${siteUrl}/activities/${encodeURIComponent(String(activity.id))}`,
      priority: '0.6',
    }
    const updatedAt = Date.parse(activity.updated_at || activity.created_at || '')
    if (Number.isFinite(updatedAt)) entry.lastmod = new Date(updatedAt).toISOString().slice(0, 10)
    entries.push(entry)
  }
} catch (error) {
  console.warn(`Could not fetch activity pages for the sitemap: ${error.message}`)
}

const uniqueEntries = [...new Map(entries.map(entry => [entry.url, entry])).values()]
const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${uniqueEntries.map(entry => `  <url>
    <loc>${escapeXml(entry.url)}</loc>${entry.lastmod ? `\n    <lastmod>${entry.lastmod}</lastmod>` : ''}
    <priority>${entry.priority}</priority>
  </url>`).join('\n')}
</urlset>
`

await writeFile(new URL('../public/sitemap.xml', import.meta.url), xml, 'utf8')
console.log(`Generated public/sitemap.xml with ${uniqueEntries.length} URLs.`)
