# دوري الميديا بايرز | Premier League Media Buyers — فريق كنوز

الموقع الرسمي للوحة الصدارة وكاليندر المواسم الشهري لفريق كنوز، مجهّز للنشر على **GitHub Pages** (`media-buyers-league`) مع حماية الدخول والبيانات الخاصة عبر **Supabase Auth + Row Level Security (RLS)**.

## بنية الملفات والأمان
- `index.html`, `styles.css`, `data.js`, `app.js`: الموقع العام (قراءة عامة بدون تسجيل دخول) + زرار «أدمن» صغير في الشريط العلوي يفتح بوابة دخول بالإيميل وكلمة المرور.
- `supabase-config.js`: يحتوي فقط على `url` و `anonKey` العامين عند الربط (ممنوع وضع أي كلمة مرور أو `service_role` key).
- `supabase-adapter.js`: محوّل المصادقة والقراءة/الكتابة الآمنة مع Supabase (يعود تلقائيًا لوضع المعاينة المحلية إذا كانت الإعدادات فارغة).
- `supabase/schema.sql`: إنشاء جدولي `leaderboard_public` (قراءة عامة، كتابة لحساب `hady0mb@gmail.com` فقط) و`seasons_private` (قراءة وكتابة لحساب `hady0mb@gmail.com` فقط).
- `assets/cards/`, `assets/celebrations/`, `assets/avatars/`: الأصول الرسمية الدائمة المعتمدة من هادي (موثّقة في `assets/ASSETS_MANIFEST.md`).
- `.nojekyll`: لتفعيل النشر المباشر على GitHub Pages بدون معالجة Jekyll.
