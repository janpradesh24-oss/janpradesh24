# जनप्रदेश 24 NEWS — सुरक्षित Supabase सेटअप (हिंदी)

यह गाइड मौजूदा वेबसाइट और खबरों को सुरक्षित रखते हुए newsroom upgrade लागू करने के लिए है।

## वर्तमान स्थिति
- Professional newsroom upgrade GitHub के मुख्य branch में merge हो चुका है (PR #1)।
- उपयोगकर्ता ने `professional_upgrade.sql` को Supabase SQL Editor में सफलतापूर्वक चलाने की पुष्टि की है।
- इसलिए migration को दोबारा चलाने की जरूरत नहीं है।
- मौजूदा `news_posts`, `news_categories`, खबरों के UUID/URL और Storage media को delete/reset न करें।

## Admin panel
- URL: https://janpradesh24-oss.github.io/janpradesh24/admin.html
- Admin email: `janpradesh24@gmail.com`
- Draft / Publish / Unpublish / Schedule / Preview / Duplicate / Trash / Restore
- Category manager: नई श्रेणी जोड़ना और नाम बदलना
- SEO Title और SEO Description
- मुख्य फोटो, अतिरिक्त gallery photos और वीडियो upload
- Ads manager: banner, placement, active dates, impressions और clicks
- Ticker / website headline
- Dashboard: news counts और views

## महत्वपूर्ण सीमाएँ और बाकी सुधार
1. **Scheduled publishing:** अभी due posts केवल Admin panel खुलने पर process होते हैं। Background में अपने-आप publish कराने के लिए Supabase Cron या Edge Function scheduler configure करना बाकी है।
2. **SEO/social preview:** Article के SEO/OG tags browser में article load होने पर update होते हैं। Static GitHub Pages पर कुछ social crawlers को हर article का अलग preview metadata न मिले—इसके लिए prerendering या server-side metadata व्यवस्था बेहतर होगी।
3. **Search indexing:** Repository में अभी `robots.txt` और `sitemap.xml` नहीं हैं। इन्हें जोड़ना Google discovery के लिए अगला उपयोगी सुधार है।
4. **Category manager:** Add और rename उपलब्ध हैं; category delete control अभी नहीं है। पुरानी खबरों के category references सुरक्षित रखने के लिए delete सुविधा सावधानी से बनानी चाहिए।
5. **Analytics:** Views और ad counters public RPC से update होते हैं; ये सामान्य counters हैं, fraud-proof billing metrics नहीं।

## सुरक्षा
- Frontend में केवल Supabase publishable/anon key रखें; service-role key कभी न डालें।
- कोई पुरानी reset/setup SQL script दोबारा न चलाएँ।
- किसी SQL error पर existing tables या policies manually delete न करें; पहले error जाँचें।
- नियमित database backup रखें।
