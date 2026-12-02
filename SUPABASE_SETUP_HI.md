# जनप्रदेश 24 NEWS — सुरक्षित Supabase सेटअप (हिंदी)

यह गाइड मौजूदा वेबसाइट और मौजूदा खबरों को सुरक्षित रखते हुए Professional Newsroom Upgrade लागू करने के लिए है।

## अभी क्या स्थिति है
- Upgrade की फाइलें GitHub के `upgrade/professional-newsroom` branch और PR #1 में हैं।
- PR merge होने से पहले लाइव वेबसाइट में बदलाव नहीं दिखेंगे।
- Supabase में नई migration अभी तक चलायी नहीं गयी है।
- मौजूदा `news_posts`, `news_categories`, खबरों के UUID/URL और Storage media को मिटाने की कोई जरूरत नहीं है।

## सबसे पहले सुरक्षा
1. Supabase Dashboard खोलें और सही project चुनें: `hzxasyumqgmvjdatorot.supabase.co`.
2. Database का backup/export लें। कम-से-कम `news_posts` और `news_categories` का CSV export सुरक्षित रखें।
3. SQL Editor में कोई पुरानी setup/reset script दोबारा न चलाएँ।
4. किसी को भी `service_role` key न दें और उसे वेबसाइट की JavaScript में न डालें।

## Upgrade लागू करने का क्रम
1. GitHub PR #1 को review/merge करने के बाद ही अगला चरण करें।
2. Supabase Dashboard → SQL Editor → New query खोलें।
3. Repository की `professional_upgrade.sql` फाइल का पूरा SQL कॉपी करके चलाएँ।
4. यह migration additive और repeatable रखी गयी है: मौजूदा खबरें delete नहीं करती। यह soft-trash, scheduling, views, SEO fields, gallery images, ads और ticker के लिए columns/tables/functions/policies जोड़ती है।
5. SQL सफल होने के बाद वेबसाइट और Admin panel खोलकर जाँचें।

## Admin panel में जाँच
- Admin email: `janpradesh24@gmail.com`
- Draft / Publish / Unpublish / Schedule / Preview / Duplicate / Trash / Restore
- Category manager: नई श्रेणी जोड़ना और नाम बदलना
- SEO Title और SEO Description
- एक मुख्य फोटो, कई अतिरिक्त gallery photos और एक वीडियो upload
- Ads manager: banner, placement, active dates, impressions और clicks
- Ticker / website headline
- Dashboard: news counts और views

## जरूरी सीमाएँ
- Scheduled publishing अभी Admin के खुलने पर due posts को publish करता है। यह अपने-आप रात-दिन background में नहीं चलता। वास्तविक automatic publishing के लिए बाद में Supabase Cron/Edge Function जैसे scheduler को configure करना होगा।
- View और ad counters public RPC से update होते हैं; ये सामान्य analytics counters हैं, fraud-proof billing metrics नहीं।
- SEO/OG tags article खुलने पर update होते हैं। GitHub Pages static hosting के कारण crawler preview हर platform पर तुरंत या समान रूप से update हो, इसकी गारंटी नहीं है।
- Supabase migration चलाए बिना नए admin features का database हिस्सा काम नहीं करेगा।

## अगर SQL में error आए
- Error का पूरा text सुरक्षित रखें।
- बार-बार अलग-अलग scripts न चलाएँ।
- Existing tables या policies manually delete न करें। पहले error देखकर migration को ठीक करें।

**सुरक्षा नियम:** कोई भी कदम मौजूदा खबरें, IDs, URLs, Supabase project या logo delete/reset नहीं करता।