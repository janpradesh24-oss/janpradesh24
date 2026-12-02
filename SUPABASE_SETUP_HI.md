# जनप्रदेश 24 NEWS — सुरक्षित Supabase सेटअप (हिंदी)

यह गाइड मौजूदा वेबसाइट और खबरों को सुरक्षित रखते हुए newsroom upgrade लागू करने के लिए है।

## वर्तमान स्थिति
- Professional newsroom upgrade GitHub के मुख्य branch में merge हो चुका है।
- `professional_upgrade.sql` को Supabase SQL Editor में सफलतापूर्वक चलाया जा चुका है।
- वेबसाइट में SEO metadata, structured data, robots.txt और sitemap.xml जोड़े गए हैं।
- Admin में category delete सुविधा भी है; खबरें हटती नहीं हैं, केवल उनका category reference खाली होता है।

## Admin panel
- URL: https://janpradesh24-oss.github.io/janpradesh24/admin.html
- Admin email: `janpradesh24@gmail.com`
- Draft / Publish / Unpublish / Schedule / Preview / Duplicate / Trash / Restore
- Category manager: जोड़ें, नाम बदलें और हटाएँ
- SEO Title और SEO Description
- मुख्य फोटो, अतिरिक्त gallery photos और वीडियो upload
- Ads manager: banner, placement, active dates, impressions और clicks
- Ticker / website headline
- Dashboard: news counts और views

## ऑटोमैटिक Scheduled Publishing — एक अंतिम SQL
पहले से चलायी गयी `professional_upgrade.sql` को दोबारा न चलाएँ। Background में हर मिनट due news publish करने के लिए अलग optional script बनाई गयी है:

1. Supabase Dashboard → SQL Editor → New Query खोलें।
2. GitHub की `professional_automation.sql` फाइल खोलें और पूरा SQL कॉपी करें।
3. SQL Editor में पेस्ट करके Run करें।
4. यदि pg_cron extension उपलब्ध/अनुमत नहीं है, तो Supabase Dashboard → Database → Extensions में `pg_cron` enable करें और SQL फिर से चलाएँ।
5. Supabase के Cron/Jobs पेज में `janpradesh24-publish-due-news` job दिखाई दे तो scheduler configure हो गया है।

SQL file: https://github.com/janpradesh24-oss/janpradesh24/blob/main/professional_automation.sql

## महत्वपूर्ण सीमाएँ
- GitHub Pages static hosting है। Article page पर JavaScript SEO/OG metadata और NewsArticle structured data सेट करता है, लेकिन WhatsApp/Facebook जैसे crawler JavaScript चलाए बिना metadata पढ़ सकते हैं। इसलिए हर article का custom preview सभी platforms पर सुनिश्चित नहीं है। इसके लिए server-side rendering/prerendering या अलग dynamic HTML hosting चाहिए।
- मौजूदा sitemap में homepage और static informational pages हैं। Supabase में publish होने वाली हर नई खबर sitemap में अपने-आप नहीं जुड़ती; इसके लिए server-side sitemap generator या GitHub Action + सुरक्षित secret configuration चाहिए।
- Views और ad counters सामान्य analytics counters हैं, fraud-proof billing metrics नहीं।
- pg_cron script चलाने पर भी extension permission और job status Supabase में जाँचना आवश्यक है।

## सुरक्षा
- Frontend में केवल Supabase publishable/anon key रखें; service-role key कभी न डालें।
- कोई पुरानी reset/setup SQL script दोबारा न चलाएँ।
- किसी SQL error पर existing tables या policies manually delete न करें; पहले error जाँचें।
- नियमित database backup रखें।
