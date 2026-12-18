const fs = require("fs");
const path = require("path");

const BASE = "https://janpradesh24-oss.github.io/janpradesh24";
const LOGO = BASE + "/assets/janpradesh24-logo.png";
const config = fs.readFileSync("config.js", "utf8");
const url = config.match(/SUPABASE_URL:\s*"([^"]+)"/)?.[1];
const key = config.match(/SUPABASE_ANON_KEY:\s*"([^"]+)"/)?.[1];
if (!url || !key) throw new Error("Supabase public configuration missing");

const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({
  "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"
}[c]));
const plain = value => String(value ?? "").replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, " ")
  .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, " ")
  .replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&")
  .replace(/\s+/g, " ").trim();
const publicImage = (post) => {
  const gallery = Array.isArray(post.gallery_images) ? post.gallery_images : [];
  const candidate = post.image_url || gallery.map(item =>
    typeof item === "string" ? item : (item?.url || item?.image_url)
  ).find(Boolean) || LOGO;
  try {
    const parsed = new URL(candidate, BASE);
    return /^https?:$/.test(parsed.protocol) ? parsed.href : LOGO;
  } catch {
    return LOGO;
  }
};

async function main() {
  const endpoint = url.replace(/\/$/, "") +
    "/rest/v1/news_posts?select=id,title,subtitle,seo_title,seo_description,content,image_url,gallery_images,created_at,updated_at,location,reporter,is_published,deleted_at&is_published=eq.true&deleted_at=is.null&order=created_at.desc&limit=2000";
  const response = await fetch(endpoint, { headers: { apikey: key, Authorization: "Bearer " + key } });
  if (!response.ok) throw new Error("Supabase fetch failed: " + response.status + " " + await response.text());
  const posts = await response.json();
  const urls = [
    ["", "hourly", "1.0"],
    ["/about.html", "monthly", "0.5"],
    ["/contact.html", "yearly", "0.4"],
    ["/team.html", "monthly", "0.4"],
    ["/privacy.html", "yearly", "0.2"],
    ["/disclaimer.html", "yearly", "0.2"]
  ];
  for (const post of posts) {
    if (!post.id || !post.title) continue;
    const dir = path.join("news", String(post.id));
    fs.mkdirSync(dir, { recursive: true });
    const pageUrl = BASE + "/news/" + encodeURIComponent(post.id) + "/";
    const title = plain(post.seo_title || post.title) + " | जनप्रदेश 24 NEWS";
    const description = plain(post.seo_description || post.subtitle || post.content).slice(0, 220) || "जनप्रदेश 24 NEWS की ताज़ा खबर";
    const articleText = plain(post.content);
    const subtitle = plain(post.subtitle);
    const image = publicImage(post);
    const date = post.created_at || new Date().toISOString();
    const html = `<!doctype html>
<html lang="hi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="index,follow,max-image-preview:large">
<title>${esc(title)}</title><meta name="description" content="${esc(description)}">
<link rel="canonical" href="${esc(pageUrl)}">
<meta property="og:type" content="article"><meta property="og:site_name" content="जनप्रदेश 24 NEWS">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(description)}">
<meta property="og:image" content="${esc(image)}"><meta property="og:image:secure_url" content="${esc(image)}"><meta property="og:image:alt" content="${esc(post.title)}">
<meta property="og:url" content="${esc(pageUrl)}"><meta property="article:published_time" content="${esc(date)}">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(description)}"><meta name="twitter:image" content="${esc(image)}">
<script type="application/ld+json">${JSON.stringify({"@context":"https://schema.org","@type":"NewsArticle","headline":post.title,"description":description,"image":[image],"datePublished":date,"dateModified":post.updated_at || date,"author":{"@type":"Organization","name":post.reporter || "जनप्रदेश 24 NEWS"},"publisher":{"@type":"Organization","name":"जनप्रदेश 24 NEWS","logo":{"@type":"ImageObject","url":LOGO}},"mainEntityOfPage":{"@type":"WebPage","@id":pageUrl}}).replace(/</g,"\\u003c")}</script>
</head><body style="font-family:Arial,sans-serif;max-width:760px;margin:24px auto;padding:16px;line-height:1.7">
<header><a href="${esc(BASE + "/")}" style="color:#b5121b;font-weight:bold;text-decoration:none">जनप्रदेश 24 — सच की आवाज़... जनता के साथ</a></header>
<main><article><h1>${esc(post.title)}</h1>${subtitle ? `<h2>${esc(subtitle)}</h2>` : ""}
<p><small>प्रकाशित: ${esc(new Date(date).toLocaleDateString("hi-IN", { timeZone: "Asia/Kolkata" }))} · ${esc(post.location || "मध्यप्रदेश")} · जनप्रदेश 24</small></p>
<img src="${esc(image)}" alt="${esc(post.title)}" style="display:block;width:100%;height:auto;max-height:480px;object-fit:contain">
<p>${esc(articleText || description)}</p>
<p><a href="${esc(pageUrl)}">जनप्रदेश 24 पर इस खबर का स्थायी लिंक</a></p></article></main></body></html>`;
    fs.writeFileSync(path.join(dir, "index.html"), html);
    urls.push(["/news/" + encodeURIComponent(post.id) + "/", "weekly", "0.8", post.updated_at || post.created_at]);
  }
  const xml = '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    urls.map(([p, freq, priority, lastmod]) => '  <url><loc>' + esc(BASE + p) + '</loc>' +
      (lastmod ? '<lastmod>' + esc(new Date(lastmod).toISOString().slice(0,10)) + '</lastmod>' : '') +
      '<changefreq>' + freq + '</changefreq><priority>' + priority + '</priority></url>').join("\n") +
    '\n</urlset>\n';
  fs.writeFileSync("sitemap.xml", xml);
  console.log("Generated " + posts.length + " published-news preview pages and sitemap entries. SEO pages contain crawlable article text and no timed redirect.");
}
main().catch(error => { console.error(error); process.exit(1); });
