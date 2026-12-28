/**
 * محوّل البيانات والدخول — دوري الميديا بايرز (فريق كنوز)
 *
 * - القراءة العامة: تقرأ مباشرة من جدول leaderboard_public عبر fetch مع cache: 'no-store' (بدون اعتماد على تحميل CDN، وخالية من الملاحظات الخاصة).
 * - لوحة الإدارة: تسجيل دخول حقيقي بالبريد الإلكتروني وكلمة المرور مع تحقق صلاحيات الأدمن عبر الخادم.
 * - الكتابة والمسودات الخاصة: في جدول seasons_private المحمي بصلاحيات قاعدة البيانات للأدمن فقط.
 */
window.KONOUZ_SUPABASE = (function () {
  'use strict';

  const cfg = window.KONOUZ_SUPABASE_CONFIG || {};
  const hasConfig = Boolean(cfg.url && cfg.anonKey);
  const client = hasConfig && window.supabase && typeof window.supabase.createClient === 'function'
    ? window.supabase.createClient(cfg.url, cfg.anonKey)
    : null;
  const isConfigured = hasConfig;

  function stripPrivateFromSeason(season) {
    if (!season || typeof season !== 'object') return season;
    const copy = JSON.parse(JSON.stringify(season));
    if (Array.isArray(copy.players)) {
      copy.players = copy.players.map((p) => {
        if (!p || typeof p !== 'object') return p;
        const { privateNotes, ...publicFields } = p;
        return publicFields;
      });
    }
    return copy;
  }

  function seasonPayloadHasScores(payload) {
    if (!payload || !Array.isArray(payload.players)) return false;
    return payload.players.some((p) => {
      if (!p || typeof p !== 'object') return false;
      const hasWeeks = p.weeks && Object.values(p.weeks).some((w) => Array.isArray(w) && w.length > 0);
      return Boolean(hasWeeks || Number(p.successfulRenewals) > 0 || p.exceptionalApproved);
    });
  }

  function delay(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  async function checkIsAdmin() {
    if (!client) return false;
    const { data, error } = await client.rpc('is_konouz_admin');
    return Boolean(!error && data === true);
  }

  async function getSession() {
    if (!client) return null;
    const { data, error } = await client.auth.getSession();
    if (error || !data || !data.session) return null;
    const isAdmin = await checkIsAdmin();
    if (!isAdmin) {
      try { await client.auth.signOut(); } catch (_err) { /* ignore */ }
      return null;
    }
    return data.session;
  }

  async function signIn(email, password) {
    if (!client) {
      throw new Error('تعذّر تسجيل الدخول حاليًا.');
    }
    const { data, error } = await client.auth.signInWithPassword({ email, password });
    if (error) {
      const msg = String(error.message || '');
      if (/invalid login credentials/i.test(msg)) {
        throw new Error('البريد الإلكتروني أو كلمة المرور غير صحيحة.');
      }
      throw new Error(msg || 'تعذّر تسجيل الدخول. تأكد من البريد الإلكتروني وكلمة المرور.');
    }
    const isAdmin = await checkIsAdmin();
    if (!isAdmin) {
      try { await client.auth.signOut(); } catch (_err) { /* ignore */ }
      throw new Error('هذا الحساب غير مصرّح له بالدخول إلى لوحة الإدارة.');
    }
    return {
      mode: 'remote',
      email: data && data.user ? data.user.email : email,
      session: data ? data.session : null
    };
  }

  async function signOut() {
    if (!client) return;
    await client.auth.signOut();
  }

  async function fetchPublicLeaderboardRows() {
    const endpoint = `${String(cfg.url).replace(/\/$/, '')}/rest/v1/leaderboard_public?select=month_key,payload,status,published_at&order=month_key.asc`;
    const res = await fetch(endpoint, {
      method: 'GET',
      cache: 'no-store',
      headers: {
        apikey: cfg.anonKey,
        Accept: 'application/json'
      }
    });
    if (!res.ok) {
      let errText = '';
      try { errText = await res.text(); } catch (_err) { /* ignore */ }
      throw new Error(`HTTP ${res.status}${errText ? `: ${errText}` : ''}`);
    }
    const data = await res.json();
    return Array.isArray(data) ? data : [];
  }

  async function loadPublicMonths() {
    if (!hasConfig) return null;
    let rows = null;
    for (let attempt = 0; attempt < 2; attempt += 1) {
      try {
        rows = await fetchPublicLeaderboardRows();
        break;
      } catch (err) {
        if (attempt === 0) {
          await delay(1200);
          continue;
        }
        console.warn('Public leaderboard read error:', err && err.message ? err.message : err);
        return null;
      }
    }

    const months = {};
    (rows || []).forEach((row) => {
      if (row && row.month_key && row.payload) {
        const cleanPayload = stripPrivateFromSeason(row.payload);
        const effectiveStatus = (
          seasonPayloadHasScores(cleanPayload) ||
          row.status === 'published' ||
          cleanPayload.status === 'published'
        )
          ? 'published'
          : (row.status || cleanPayload.status || 'awaiting');
        months[row.month_key] = {
          ...cleanPayload,
          monthKey: row.month_key,
          status: effectiveStatus,
          publishedAt: row.published_at || cleanPayload.publishedAt || null
        };
      }
    });
    return months;
  }

  async function loadPrivateMonths() {
    if (!client) {
      throw new Error('تعذّر قراءة البيانات الخاصة حاليًا.');
    }
    const { data, error } = await client
      .from('seasons_private')
      .select('month_key, payload, status, updated_at')
      .order('month_key', { ascending: true });

    if (error) {
      if (error.code === '42501') {
        throw new Error('تعذّر قراءة البيانات الخاصة: نقص صلاحيات الجدول (42501).');
      }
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
    if (!client) {
      throw new Error('تعذّر حفظ المسودة حاليًا.');
    }
    const { error } = await client
      .from('seasons_private')
      .upsert({
        month_key: monthKey,
        status: draftSeason.status || 'awaiting',
        payload: draftSeason,
        updated_at: new Date().toISOString()
      }, { onConflict: 'month_key' });

    if (error) {
      throw new Error(
        error.code === '42501'
          ? 'تعذّر حفظ المسودة: نقص صلاحيات الجدول (42501).'
          : (error.message || 'تعذّر حفظ المسودة.')
      );
    }
    return true;
  }

  async function publishMonth(monthKey, draftSeason, sanitizedPublicSeason) {
    if (!client) {
      throw new Error('تعذّر نشر الشهر حاليًا.');
    }
    await savePrivateDraft(monthKey, draftSeason);

    const cleanPublic = stripPrivateFromSeason(sanitizedPublicSeason);
    const { error } = await client
      .from('leaderboard_public')
      .upsert({
        month_key: monthKey,
        status: cleanPublic.status || 'published',
        payload: cleanPublic,
        published_at: cleanPublic.publishedAt || new Date().toISOString()
      }, { onConflict: 'month_key' });

    if (error) {
      throw new Error(
        error.code === '42501'
          ? 'تعذّر نشر الصدارة: نقص صلاحيات الجدول (42501).'
          : (error.message || 'تعذّر نشر الشهر في لوحة الصدارة العامة.')
      );
    }
    return true;
  }

  return {
    isConfigured,
    checkIsAdmin,
    getSession,
    signIn,
    signOut,
    loadPublicMonths,
    loadPrivateMonths,
    savePrivateDraft,
    publishMonth
  };
})();
