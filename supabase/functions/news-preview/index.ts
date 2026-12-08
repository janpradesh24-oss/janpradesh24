// Public Open Graph preview endpoint for WhatsApp/Facebook link unfurling.
// Deploy as Supabase Edge Function: news-preview
const BASE = "https://janpradesh24-oss.github.io/janpradesh24";
const LOGO = BASE + "/assets/janpradesh24-logo.png";
const esc = (value: unknown) => String(value ?? "").replace(/[&<>"']/g, c => ({
  "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"
}[c] as string));
const plain = (value: unknown) => String(value ?? "")
  .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, " ")
  .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, " ")
  .replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ")
  .replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();

Deno.serve(async (req) => {
  if (req.method !== "GET" && req.method !== "HEAD") {
    return new Response("Method Not Allowed", { status: 405, headers: { "Allow": "GET, HEAD" } });
  }
  const id = new URL(req.url).searchParams.get("id");
  if (!id || !/^[0-9]+$/.test(id)) return new Response("खबर नहीं मिली", { status: 404 });
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  if (!supabaseUrl || !anonKey) return new Response("Preview service is not configured", { status: 503 });

  const endpoint = new URL("/rest/v1/news_posts", supabaseUrl);
  endpoint.searchParams.set("select", "id,title,subtitle,content,image_url,gallery_images,created_at,is_published,deleted_at");
  endpoint.searchParams.set("id", "eq." + id);
  endpoint.searchParams.set("is_published", "eq.true");
  endpoint.searchParams.set("limit", "1");
  const result = await fetch(endpoint, { headers: { apikey: anonKey, Authorization: "Bearer " + anonKey } });
  if (!result.ok) return new Response("खबर लोड नहीं हो सकी", { status: 502 });
  const rows = await result.json();
  const post = rows?.[0];
  if (!post || post.deleted_at) return new Response("खबर नहीं मिली", { status: 404 });

  const title = plain(post.title) || "जनप्रदेश 24";
  const description = (plain(post.subtitle) || plain(post.content) || "जनप्रदेश 24 की ताज़ा खबर").slice(0, 220);
  const gallery = Array.isArray(post.gallery_images) ? post.gallery_images : [];
  const candidate = post.image_url || gallery.map((item: any) =>
    typeof item === "string" ? item : (item?.url || item?.image_url)
  ).find(Boolean) || LOGO;
  let image = LOGO;
  try {
    const parsed = new URL(candidate, BASE);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") image = parsed.href;
  } catch { /* use channel logo */ }
  const articleUrl = BASE + "/article.html?id=" + encodeURIComponent(id);
  const shareUrl = new URL(req.url).toString();
  const html = `<!doctype html>
<html lang="hi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)} | जनप्रदेश 24</title>
<meta name="description" content="${esc(description)}">
<meta property="og:type" content="article"><meta property="og:site_name" content="जनप्रदेश 24">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(description)}">
<meta property="og:image" content="${esc(image)}"><meta property="og:image:secure_url" content="${esc(image)}">
<meta property="og:image:alt" content="${esc(title)}"><meta property="og:url" content="${esc(shareUrl)}">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(description)}"><meta name="twitter:image" content="${esc(image)}">
<meta http-equiv="refresh" content="0;url=${esc(articleUrl)}">
<script>location.replace(${JSON.stringify(articleUrl)});</script>
</head><body><h1>${esc(title)}</h1><p>${esc(description)}</p><p><a href="${esc(articleUrl)}">पूरी खबर पढ़ें — जनप्रदेश 24</a></p></body></html>`;
  return new Response(req.method === "HEAD" ? null : html, {
    status: 200,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store, max-age=0",
      "X-Content-Type-Options": "nosniff",
      "Access-Control-Allow-Origin": "*"
    }
  });
});
