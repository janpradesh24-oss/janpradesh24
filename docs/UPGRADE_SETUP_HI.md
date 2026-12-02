# जनप्रदेश 24 NEWS — Upgrade Setup (हिंदी)

## अभी क्या तैयार है
इस Upgrade Branch में Admin Dashboard, Trash/Restore, Duplicate, Scheduled status, खबर Views, विज्ञापन Click/Impression tracking, Category Manager, SEO Title/Description और एक खबर में कई अतिरिक्त फोटो जोड़ने वाली Gallery के बदलाव तैयार किए गए हैं।

## जरूरी सावधानी
- पहले से प्रकाशित खबरें, उनके UUID और article.html?id=... लिंक नहीं मिटाए जाते।
- **पुरानी `setup.sql` दोबारा न चलाएँ।** वह शुरुआती डेटाबेस बनाने की फाइल है।
- केवल `professional_upgrade.sql` migration चलानी है।
- SQL चलाने से पहले Supabase Dashboard में Database > Backups में उपलब्ध backup स्थिति देख लें। यदि backup सुविधा उपलब्ध नहीं है, तो पहले Database > Backups/Export से सुरक्षित प्रति लें।

## SQL Migration चलाने का तरीका
1. Supabase Dashboard खोलें और जनप्रदेश 24 के project में जाएँ।
2. बाईं ओर **SQL Editor** खोलें।
3. GitHub की इस branch से `professional_upgrade.sql` खोलें:
   `upgrade/professional-newsroom`
4. पूरी SQL फाइल कॉपी करके SQL Editor में पेस्ट करें।
5. **Run** दबाएँ। सफल होने पर कोई error नहीं आना चाहिए।
6. यह migration मौजूदा खबरें delete नहीं करती। यह नए columns, tables/policies और functions जोड़ती है।

## Storage जाँच
Supabase > Storage में `news-media` bucket मौजूद होना चाहिए। शुरुआती `setup.sql` इसे बनाता है। अगर bucket पहले से है तो उसे delete या recreate न करें।

## Admin Login
- Admin URL: `https://janpradesh24-oss.github.io/janpradesh24/admin.html`
- अधिकृत ईमेल: `janpradesh24@gmail.com`
- अपना मौजूदा Supabase Auth password इस्तेमाल करें। पासवर्ड किसी के साथ साझा न करें।

## Scheduling की सीमा
अभी due scheduled news Admin newsroom खुलने पर process होती है। यह अपने-आप तय समय पर publish होने वाली पूर्ण cron व्यवस्था नहीं है। वास्तविक automatic publishing के लिए बाद में Supabase Cron/Edge Function configure करना होगा।

## लागू करने का क्रम
1. PR #1 को main branch में merge करें।
2. ऊपर बताई गई `professional_upgrade.sql` migration एक बार चलाएँ।
3. GitHub Pages deployment पूरा होने दें।
4. Admin में login करके category manager, article save, multiple photo gallery, trash/restore, ad tracking और SEO fields जाँचें।
5. किसी मौजूदा खबर को delete न करें; Trash/Restore का परीक्षण नई test खबर से करें।

## Rollback / समस्या
SQL error आने पर बार-बार Run न करें। Error का पूरा text सुरक्षित रखें और पहले जाँचें। कोई भी पुरानी table, bucket या policy हाथ से delete न करें।
