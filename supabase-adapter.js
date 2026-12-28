/**
 * محوّل الربط مع Supabase — دوري الميديا بايرز (فريق كنوز)
 *
 * - القراءة العامة: تقرأ من جدول leaderboard_public فقط (بدون تسجيل دخول، وخالية تمامًا من الملاحظات الخاصة).
 * - لوحة الإدارة: تسجيل دخول حقيقي عبر Supabase Auth بالإيميل وكلمة المرور، محصور بسياسات RLS بحساب هادي فقط.
 * - الكتابة والمسودات الخاصة: في جدول seasons_private المحمي بـ RLS لحساب hady0mb@gmail.com فقط.
 * - إذا لم تُضف إعدادات Supabase بعد، يعود المحوّل تلقائيًا لوضع المعاينة المحلية بدون أي أخطاء.
 */
window.KONOUZ_SUPABASE = (function () {
  'use strict';

  const cfg = window.KONOUZ_SUPABASE_CONFIG || {};
  const isConfigured = Boolean(cfg.url && cfg.anonKey && window.supabase && typeof window.supabase.createClient === 'function');
  const client = isConfigured ? window.supabase.createClient(cfg.url, cfg.anonKey) : null;

  async function getSession() {
    if (!client) return null;
    const { data, error } = await client.auth.getSession();
    if (error) return null;
    return data && data.session ? data.session : null;
  }

  async function signIn(email, password) {
    if (!client) {
      return { mode: 'local', email };
    }
    const { data, error } = await client.auth.signInWithPassword({ email, password });
    if (error) {
      throw new Error(error.message || 'تعذّر تسجيل الدخول. تأكد من البريد الإلكتروني وكلمة المرور.');
    }
    return { mode: 'supabase', email: data.user ? data.user.email : email, session: data.session };
  }

  async function signOut() {
    if (!client) return;
    await client.auth.signOut();
  }

  async function loadPublicMonths() {
    if (!client) return null;
    const { data, error } = await client
      .from('leaderboard_public')
      .select('month_key, payload, status, published_at')
      .order('month_key', { ascending: true });

    if (error) {
      console.warn('Supabase public read fallback:', error.message);
      return null;
    }
    const months = {};
    (data || []).forEach((row) => {
      if (row && row.month_key && row.payload) {
        months[row.month_key] = {
          ...row.payload,
          monthKey: row.month_key,
          status: row.status || row.payload.status || 'published',
          publishedAt: row.published_at || row.payload.publishedAt || null
        };
      }
    });
    return months;
  }

  async function loadPrivateMonths() {
    if (!client) return null;
    const { data, error } = await client
      .from('seasons_private')
      .select('month_key, payload, status, updated_at')
      .order('month_key', { ascending: true });

    if (error) {
      throw new Error('لا تملك صلاحية قراءة البيانات الخاصة أو انتهت الجلسة.');
    }
    const months = {};
    (data || []).forEach((row) => {
      if (row && row.month_key && row.payload) {
        months[row.month_key] = {
          ...row.payload,
          monthKey: row.month_key,
          status: row.status || row.payload.status || 'awaiting'
        };
      }
    });
    return months;
  }

  async function savePrivateDraft(monthKey, draftSeason) {
    if (!client) return false;
    const { error } = await client
      .from('seasons_private')
      .upsert({
        month_key: monthKey,
        status: draftSeason.status || 'awaiting',
        payload: draftSeason,
        updated_at: new Date().toISOString()
      }, { onConflict: 'month_key' });

    if (error) {
      throw new Error(error.message || 'تعذّر حفظ المسودة في Supabase.');
    }
    return true;
  }

  async function publishMonth(monthKey, draftSeason, sanitizedPublicSeason) {
    if (!client) return false;
    await savePrivateDraft(monthKey, draftSeason);

    const { error } = await client
      .from('leaderboard_public')
      .upsert({
        month_key: monthKey,
        status: sanitizedPublicSeason.status || 'published',
        payload: sanitizedPublicSeason,
        published_at: sanitizedPublicSeason.publishedAt || new Date().toISOString()
      }, { onConflict: 'month_key' });

    if (error) {
      throw new Error(error.message || 'تعذّر نشر الشهر في لوحة الصدارة العامة.');
    }
    return true;
  }

  return {
    isConfigured,
    getSession,
    signIn,
    signOut,
    loadPublicMonths,
    loadPrivateMonths,
    savePrivateDraft,
    publishMonth
  };
})();
