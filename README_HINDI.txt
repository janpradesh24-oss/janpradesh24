जनप्रदेश 24 NEWS — Complete Website + Admin Feature Update

इस ZIP में आपकी भेजी हुई जनप्रदेश 24 NEWS की ब्रांडिंग/लोगो, सार्वजनिक वेबसाइट के सुधार और Ads Manager वाला Admin Panel शामिल है।

इस अपडेट में:
• Admin Newsroom: खबर जोड़ना/एडिट/डिलीट, Publish/Draft, Breaking, फोटो/वीडियो, Preview, autosave, search/filter।
• Ads Manager: विज्ञापन जोड़ना/एडिट/डिलीट, बैनर, URL, placement (Top/Feed/Article), ON/OFF, तारीख और क्रम।
• Ticker/Headline settings।
• Public homepage: responsive layout, category filters, खबर खोजें, breaking ticker, video news, ads slots।
• Article page: WhatsApp share, Copy Link, native share, related news, article ads, dynamic browser title/description।
• About, Contact, Team, Privacy Policy और Disclaimer pages।
• आपकी भेजी हुई channel logo image को header में लगाया गया है।

पुरानी खबरें:
खबरें Supabase के news_posts/news_categories database में रहती हैं। यह package उन tables को delete या खाली नहीं करता। उसी config.js और उसी Supabase project का उपयोग करें; आपकी पुरानी खबरें वहीं से load होंगी। ZIP में config.js जानबूझकर नहीं रखा गया, क्योंकि उसमें आपकी project settings हैं।

एक बार का setup:
1) Supabase SQL Editor में ads_ticker_setup.sql पूरा Run करें। यह additive migration है; news tables को नहीं हटाता।
2) GitHub repository में ZIP के root files को उसी root में upload/replace करें और assets/ folder में logo replace करें।
3) config.js को अपने repo में जैसा है वैसा रहने दें।
4) Commit changes करें और Pages deployment पूरा होने दें।
5) Admin खोलें: https://janpradesh24-oss.github.io/janpradesh24/admin.html

ध्यान दें:
• वेबसाइट को यहाँ से आपके GitHub account में सीधे deploy नहीं किया गया है। ZIP तैयार है; upload/commit आपके account से होगा।
• Ads की public rendering, Admin editing और scheduled date filtering शामिल है। Impressions/click analytics और automated revenue accounting इस package में अभी नहीं हैं।
• GitHub Pages static site पर WhatsApp/Facebook crawler कभी-कभी JavaScript से बदले गए Open Graph metadata को नहीं पढ़ते। इसलिए article page में share buttons हैं, लेकिन हर article के लिए server-rendered social preview की 100% गारंटी नहीं है; उसके लिए prerender/server-side metadata service चाहिए।
• पहले backup के रूप में repository की ZIP download कर लें। SQL migration destructive नहीं है, फिर भी backup रखना अच्छा है।
