export default async function handler(req, res) {
  const url = req.query.url
  const format = req.query.format || 'json'
  if (!url) return res.status(400).json({ error: 'url required' })
  try {
    const r = await fetch(`https://www.youtube.com/oembed?url=${encodeURIComponent(url)}&format=${format}`)
    const text = await r.text()
    res.setHeader('Content-Type', 'application/json')
    res.setHeader('Cache-Control', 's-maxage=30, stale-while-revalidate=60')
    res.status(r.status).send(text)
  } catch (e) {
    res.status(500).json({ error: e.message })
  }
}
