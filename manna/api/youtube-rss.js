export default async function handler(req, res) {
  const channelId = req.query.channel_id || 'UC-JbwIkZI1f3Bings3VO3Sg'
  try {
    const r = await fetch(`https://www.youtube.com/feeds/videos.xml?channel_id=${encodeURIComponent(channelId)}`)
    const text = await r.text()
    res.setHeader('Content-Type', 'application/xml')
    res.setHeader('Cache-Control', 's-maxage=120, stale-while-revalidate=300')
    res.status(r.status).send(text)
  } catch (e) {
    res.status(500).json({ error: e.message })
  }
}
