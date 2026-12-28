/**
 * دوري الميديا بايرز | Premier League Media Buyers — فريق كنوز
 * واجهة العرض التفاعلية:
 * - محدد شهر/سنة دائم + كاليندر مواسم (يبدأ من 10/2026 شهر الإطلاق + ?month=YYYY-MM)
 * - مسرح رقصة الفايكينج لبطل الشهر فوق لوحة الصدارة (CSS/JS على الشخصية المعتمدة + بنية جاهزة للفيديو)
 * - كروت الفايكينج المعتمدة من هادي + شريط البيانات الحية للشهر المختار
 * - جدول الترتيب + ملف اللاعب وتاريخه وألقابه عبر الشهور + نجوم الجولات + دولاب الألقاب
 * - لوحة تحكم هادي التجريبية متعددة الشهور (حفظ مسودة ونشر لكل شهر على حدة)
 */

(function () {
  'use strict';

  const ENGINE = window.KONOUZ_ENGINE;
  const STORAGE_KEYS = {
    published: 'konouz_pl_store_published_v4',
    draft: 'konouz_pl_store_draft_v4'
  };

  let publishedStore = loadStore(STORAGE_KEYS.published) || ENGINE.sanitizeStoreForPublic(ENGINE.createInitialStore());
  let draftStore = loadStore(STORAGE_KEYS.draft) || ENGINE.createInitialStore();

  let activeMonthKey = resolveInitialMonthKey();
  let calendarViewYear = ENGINE.parseMonthKey(activeMonthKey).year;
  let calendarOpen = false;
  let extraMaxYear = 2027;

  let cardDisplayMode = 'live'; // 'live' | 'base' | 'champion'
  let selectedPlayerId = 'magdy';
  let profileCardMode = 'auto'; // 'auto' | 'base' | 'champion'

  let adminMonthKey = activeMonthKey;
  let adminActiveTab = 'scores'; // 'scores' | 'renewals' | 'exceptional'
  let adminSelectedWeek = 'w4';
  let adminSessionUser = null; // جلسة معاينة في الذاكرة فقط — لا يتم تخزين أي كلمة مرور في الكود أو المتصفح
  let toastTimer = null;

  function loadStore(key) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || !parsed.months || !parsed.months['2026-10']) return null;
      return parsed;
    } catch (_err) {
      return null;
    }
  }

  function saveStore(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (_err) {
      // في حال تقييد التخزين داخل sandbox يعمل في الذاكرة بسلاسة
    }
  }

  function resolveInitialMonthKey() {
    try {
      const params = new URLSearchParams(window.location.search);
      const q = params.get('month');
      if (q && ENGINE.isValidLeagueMonth(q)) {
        return q;
      }
    } catch (_err) {
      // تجاهل أخطاء قراءة الرابط
    }
    return ENGINE.getLatestPublishedMonthKey(publishedStore);
  }

  function syncMonthToUrl(monthKey) {
    try {
      const url = new URL(window.location.href);
      url.searchParams.set('month', monthKey);
      window.history.replaceState(null, '', url.toString());
    } catch (_err) {
      // بعض بيئات المعاينة المضمنة قد لا تسمح بتعديل history
    }
  }

  function getShareableMonthUrl(monthKey) {
    try {
      const url = new URL(window.location.href);
      if (url.protocol === 'http:' || url.protocol === 'https:') {
        url.searchParams.set('month', monthKey);
        return url.toString();
      }
    } catch (_err) {
      // fallback
    }
    return `?month=${monthKey}`;
  }

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatDecimal(val) {
    if (val === null || val === undefined || Number.isNaN(val)) return '—';
    return Number(val).toFixed(1);
  }

  function formatPct(val) {
    if (val === null || val === undefined || Number.isNaN(val)) return '—';
    return `${Math.round(val)}%`;
  }

  function hasUnpublishedChanges(monthKey) {
    if (monthKey) {
      const d = ENGINE.sanitizeSeasonForPublic(ENGINE.getOrCreateMonth(draftStore, monthKey));
      const p = ENGINE.sanitizeSeasonForPublic(ENGINE.getOrCreateMonth(publishedStore, monthKey));
      return JSON.stringify(d.players) !== JSON.stringify(p.players) || d.status !== p.status;
    }
    const allKeys = new Set([
      ...Object.keys(draftStore.months || {}),
      ...Object.keys(publishedStore.months || {})
    ]);
    for (const mk of allKeys) {
      if (hasUnpublishedChanges(mk)) return true;
    }
    return false;
  }

  function getCrownSvg(size) {
    const s = size || 38;
    return `
      <svg width="${s}" height="${Math.round(s * 0.65)}" viewBox="0 0 64 42" fill="none" aria-hidden="true">
        <defs>
          <linearGradient id="crownGold" x1="0" y1="0" x2="64" y2="42" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#FFF5C0"/>
            <stop offset="48%" stop-color="#F5B731"/>
            <stop offset="100%" stop-color="#B4690E"/>
          </linearGradient>
        </defs>
        <path d="M6 34L2 12L18 22L32 4L46 22L62 12L58 34H6Z" fill="url(#crownGold)" stroke="#FFF8DC" stroke-width="2.5" stroke-linejoin="round"/>
        <rect x="7" y="34" width="50" height="6" rx="3" fill="#D97706" stroke="#FFE58F" stroke-width="1.5"/>
      </svg>`;
  }

  function getTrophySvg(id) {
    switch (id) {
      case 'star':
        return '<svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2l2.9 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l7.1-1.01L12 2z"/></svg>';
      case 'scorer':
        return '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 3"/><path d="M8 3l1 3m7-3l-1 3"/></svg>';
      case 'superstar':
        return '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 2l3 7h7l-5.5 4.5 2 7L12 16.5 5.5 20.5l2-7L2 9h7l3-7z"/></svg>';
      case 'legend':
        return '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 2L4 6v6c0 5.5 3.4 9.8 8 11 4.6-1.2 8-5.5 8-11V6l-8-4z"/><path d="M9 12l2 2 4-4"/></svg>';
      case 'baba':
      default:
        return '<svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M3 18h18v2H3v-2zm0-2L1 6l6 4 5-7 5 7 6-4-2 10H3z"/></svg>';
    }
  }

  function showToast(message) {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = message;
    el.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.classList.remove('is-visible');
    }, 3400);
  }

  function getWeekScoreTier(score) {
    if (score === null || score === undefined) return 'tier-none';
    if (score >= 46) return 'tier-elite';
    if (score >= 42) return 'tier-strong';
    if (score >= 37) return 'tier-solid';
    return 'tier-low';
  }

  function getStatColorClass(pct) {
    if (pct === null || pct === undefined) return 'mid';
    if (pct >= 80) return 'high';
    if (pct < 55) return 'low';
    return 'mid';
  }

  function getActiveSeasonState() {
    const rawSeason = ENGINE.getOrCreateMonth(publishedStore, activeMonthKey);
    return ENGINE.computeLeagueState(rawSeason, window.KONOUZ_APPROVED_ASSETS);
  }

  function selectMonth(monthKey) {
    if (!ENGINE.isValidLeagueMonth(monthKey)) return;
    activeMonthKey = monthKey;
    const parsed = ENGINE.parseMonthKey(monthKey);
    if (parsed) {
      calendarViewYear = parsed.year;
      if (parsed.year > extraMaxYear) extraMaxYear = parsed.year;
    }
    syncMonthToUrl(monthKey);
    renderAll();
  }

  function renderAll() {
    const state = getActiveSeasonState();
    updateDraftIndicator();
    renderSeasonControlBar(state);
    renderHero(state);
    renderPodiumCards(state);
    renderChampionDanceStage(state);
    renderStandingsTable(state);
    renderPlayerProfile(state);
    renderWeeklyStars(state);
    renderTrophyCabinet(state);
  }

  function updateDraftIndicator() {
    const dot = document.getElementById('adminDraftDot');
    if (dot) {
      dot.classList.toggle('visible', Boolean(adminSessionUser) && hasUnpublishedChanges());
    }
  }

  /* ===========================
     شريط اختيار الشهر والسنة + كاليندر المواسم
     =========================== */
  function renderSeasonControlBar(state) {
    const nameEl = document.getElementById('activeMonthName');
    const statusEl = document.getElementById('activeMonthStatus');
    const launchEl = document.getElementById('activeMonthLaunchChip');
    const prevBtn = document.getElementById('prevMonthBtn');
    const calToggleBtn = document.getElementById('toggleCalendarBtn');
    const quickStrip = document.getElementById('quickMonthsStrip');
    const drawer = document.getElementById('calendarDrawer');

    if (nameEl) nameEl.textContent = state.monthLabel;
    if (statusEl) {
      statusEl.textContent = state.statusMeta.label;
      statusEl.className = `status-pill status-${state.statusMeta.code}`;
    }
    if (launchEl) {
      launchEl.style.display = state.isLaunchMonth ? 'inline-flex' : 'none';
    }
    if (prevBtn) {
      prevBtn.disabled = activeMonthKey === ENGINE.LAUNCH_MONTH;
    }
    if (calToggleBtn) {
      calToggleBtn.classList.toggle('is-active', calendarOpen);
      calToggleBtn.setAttribute('aria-expanded', calendarOpen ? 'true' : 'false');
    }

    // شريط تنقل سريع يبدأ من 10/2026 ويعرض الشهور المتاحة + بداية السنة الجديدة
    const quickKeys = ['2026-10', '2026-11', '2026-12', '2027-01', '2027-02', '2027-03'];
    Object.keys(publishedStore.months || {}).forEach((k) => {
      if (!quickKeys.includes(k)) quickKeys.push(k);
    });
    if (!quickKeys.includes(activeMonthKey)) quickKeys.push(activeMonthKey);
    quickKeys.sort();

    if (quickStrip) {
      quickStrip.innerHTML = quickKeys.map((mk) => {
        const s = ENGINE.getOrCreateMonth(publishedStore, mk);
        const st = ENGINE.getSeasonStatusMeta(s);
        return `
          <button
            type="button"
            class="quick-month-pill ${mk === activeMonthKey ? 'is-selected' : ''}"
            data-pick-month="${mk}"
            aria-pressed="${mk === activeMonthKey ? 'true' : 'false'}">
            <span class="quick-month-dot ${st.code}"></span>
            <span>${escapeHtml(ENGINE.getMonthLabelAr(mk))}</span>
            ${mk === ENGINE.LAUNCH_MONTH ? '<span style="font-size:0.68rem;color:#ffadd0;">(الإطلاق)</span>' : ''}
          </button>`;
      }).join('');
    }

    if (drawer) {
      drawer.classList.toggle('is-open', calendarOpen);
      if (calendarOpen) {
        renderCalendarDrawer();
      }
    }
  }

  function renderCalendarDrawer() {
    const yearTabsEl = document.getElementById('calendarYearTabs');
    const gridEl = document.getElementById('calendarMonthsGrid');
    if (!yearTabsEl || !gridEl) return;

    const years = [];
    for (let y = ENGINE.LAUNCH_YEAR; y <= extraMaxYear; y++) {
      years.push(y);
    }

    yearTabsEl.innerHTML = years.map((y) => `
      <button type="button" class="year-tab-btn ${y === calendarViewYear ? 'is-active' : ''}" data-cal-year="${y}">
        ${y}
      </button>`).join('') + `
      <button type="button" class="year-tab-btn" id="addNextYearBtn" title="عرض السنة التالية">+ ${extraMaxYear + 1}</button>`;

    const months = ENGINE.getCalendarYearMonths(publishedStore, calendarViewYear, window.KONOUZ_APPROVED_ASSETS);

    gridEl.innerHTML = months.map((m) => {
      let bodyHtml = '';
      if (m.hasData && m.champions.length > 0) {
        const avatars = m.champions.map((c) => `<img src="${c.avatarChampionSrc}" alt="${escapeHtml(c.name)}" />`).join('');
        const names = m.champions.map((c) => c.shortName).join(' و ');
        bodyHtml = `
          <div class="cal-champ-row">
            <div class="cal-avatar-stack">${avatars}</div>
            <div class="cal-champ-info">
              <span class="cal-champ-names">★ ${escapeHtml(names)}${m.champions.length > 1 ? ' (مناصفة)' : ''}</span>
              <span class="cal-champ-pts">أعلى نقاط: <strong class="num">${m.topPoints}</strong> نقطة</span>
            </div>
          </div>`;
      } else if (m.status === 'awaiting') {
        bodyHtml = '<div class="cal-empty-note">بانتظار إدخال ونشر بيانات الشهر — لا توجد أرقام مسجلة بعد.</div>';
      } else {
        bodyHtml = '<div class="cal-empty-note">موسم قادم — لم تبدأ جولات هذا الشهر بعد.</div>';
      }

      return `
        <button
          type="button"
          class="cal-month-card ${m.monthKey === activeMonthKey ? 'is-selected' : ''} ${m.status === 'published' ? 'is-published' : ''}"
          data-pick-month="${m.monthKey}">
          <div class="cal-card-top">
            <span class="cal-card-name">${escapeHtml(m.fullLabel)}</span>
            <span class="status-pill status-${m.statusMeta.code}">${escapeHtml(m.statusMeta.shortLabel)}</span>
          </div>
          ${m.isLaunchMonth ? '<span class="launch-chip" style="align-self:flex-start;">شهر الإطلاق · الموسم الأول</span>' : ''}
          ${bodyHtml}
        </button>`;
    }).join('');
  }

  /* ===========================
     1. قسم الهيرو
     =========================== */
  function renderHero(state) {
    const seasonBadge = document.getElementById('heroSeasonBadge');
    const heroKpis = document.getElementById('heroKpiGrid');
    const emptyBanner = document.getElementById('monthEmptyBanner');

    if (seasonBadge) {
      seasonBadge.textContent = state.hasData
        ? `${state.seasonTitle} · ${state.evaluatedRoundsCount} جولات مُقيَّمة`
        : `${state.seasonTitle} · ${state.statusMeta.label}`;
    }

    if (emptyBanner) {
      if (!state.hasData) {
        emptyBanner.style.display = 'flex';
        emptyBanner.innerHTML = `
          <span>📅 <strong>${escapeHtml(state.monthLabel)}</strong> في حالة <strong>«${escapeHtml(state.statusMeta.label)}»</strong> — لا توجد درجات أو تجديدات مسجلة بعد.</span>`;
      } else {
        emptyBanner.style.display = 'none';
      }
    }

    const leadersText = state.champions.length > 0
      ? state.champions.map((c) => c.shortName).join(' و ') + (state.champions.length > 1 ? ' (مناصفة)' : '')
      : state.statusMeta.label;

    const peak = state.highestWeekOverall;
    const peakVal = peak ? `${peak.topScore} / 60` : '—';
    const peakFoot = peak
      ? `${peak.winners.map((w) => w.shortName).join(' و ')} · ${peak.label}`
      : 'لا توجد جولات مُقيَّمة بعد';

    const evaluatedLabels = state.weeklyStars.filter((w) => w.evaluated).map((w) => w.shortLabel).join(' · ');
    const unevaluatedLabels = state.weeklyStars.filter((w) => !w.evaluated).map((w) => w.shortLabel).join(' · ');

    const renewalsFoot = !state.hasData
      ? 'بانتظار تسجيل بيانات التجديدات'
      : (state.summary.totalTeamEligible > 0
        ? (state.summary.totalTeamRenewals > 0
          ? `نسبة الفريق <span class="ltr-iso">${Math.round((state.summary.totalTeamRenewals / state.summary.totalTeamEligible) * 100)}%</span>`
          : 'سباق الهداف مفتوح (الشرط <span class="ltr-iso">≥ 75%</span>)')
        : 'لا يوجد عملاء مستحقون');

    heroKpis.innerHTML = `
      <div class="kpi-tile kpi-gold">
        <span class="kpi-label">صدارة ${escapeHtml(state.monthLabel)}</span>
        <div class="kpi-value">
          <span class="num">${state.hasData ? state.summary.topPoints : '—'}</span>
          ${state.hasData ? '<span style="font-size:0.88rem;font-weight:800;"> نقطة</span>' : ''}
        </div>
        <span class="kpi-foot">${escapeHtml(leadersText)}</span>
      </div>
      <div class="kpi-tile" style="--tile-accent: var(--energy-pink);">
        <span class="kpi-label">أعلى جولة في الشهر</span>
        <div class="kpi-value"><span class="num">${escapeHtml(peakVal)}</span></div>
        <span class="kpi-foot">${escapeHtml(peakFoot)}</span>
      </div>
      <div class="kpi-tile" style="--tile-accent: var(--energy-cyan);">
        <span class="kpi-label">الجولات المُقيَّمة</span>
        <div class="kpi-value"><span class="num">${state.evaluatedRoundsCount} / 4</span></div>
        <span class="kpi-foot">${evaluatedLabels ? `مُقيَّم: ${evaluatedLabels}` : 'لم يُقيَّم أي أسبوع بعد'}${evaluatedLabels && unevaluatedLabels ? ` · غير مُقيَّم: ${unevaluatedLabels}` : ''}</span>
      </div>
      <div class="kpi-tile" style="--tile-accent: var(--energy-green);">
        <span class="kpi-label">التجديدات الناجحة</span>
        <div class="kpi-value"><span class="num">${state.hasData ? `${state.summary.totalTeamRenewals} / ${state.summary.totalTeamEligible}` : '—'}</span></div>
        <span class="kpi-foot">${renewalsFoot}</span>
      </div>
    `;
  }

  /* ===========================
     منصة التتويج وكروت الفايكينج المعتمدة (صورة كاملة بجسم الشخصية واسمها + تاج في قمة الإطار + بيانات شهرية ديناميكية تحتها)
     =========================== */
  function getDynamicOvrText(player, hasMonthData) {
    if (player.overallRating !== null) return String(player.overallRating);
    if (hasMonthData && player.evaluatedWeeksCount === 0) return 'NEW';
    return '—';
  }

  function renderPodiumCards(state) {
    const grid = document.getElementById('podiumCardsGrid');
    if (!grid) return;

    document.querySelectorAll('[data-edition-mode]').forEach((btn) => {
      const mode = btn.getAttribute('data-edition-mode');
      const active = mode === cardDisplayMode;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });

    grid.innerHTML = state.standings.map((p) => {
      const showStarEdition =
        cardDisplayMode === 'champion' ||
        (cardDisplayMode === 'live' && p.useStarEdition);
      const showWeekEdition =
        cardDisplayMode === 'week' ||
        (cardDisplayMode === 'live' && !showStarEdition && p.useWeekEdition);

      const cardImgSrc = showStarEdition
        ? p.cardChampionSrc
        : (showWeekEdition ? p.cardWeekSrc : p.cardBaseSrc);
      const isRookieUnrated = state.hasData && p.evaluatedWeeksCount === 0;
      const ovrText = getDynamicOvrText(p, state.hasData);

      const rankLabel = !state.hasData
        ? state.statusMeta.shortLabel
        : (isRookieUnrated
          ? 'NEW'
          : (p.isChampion
            ? (p.isTiedRank ? 'المركز 1 مكرر ★' : 'بطل الشهر ★')
            : `المركز ${p.rank}${p.isTiedRank ? ' مكرر' : ''}`));

      const editionTag = showStarEdition
        ? 'بطل الشهر · احتفال كبير'
        : (showWeekEdition ? 'نجم الأسبوع · STAR OF THE WEEK' : 'إصدار أساسي عادي');

      const titlesHtml = p.titles.length > 0
        ? p.titles.map((t) => `<span class="title-badge tier-${t.tier}">${escapeHtml(t.label)}</span>`).join('')
        : (isRookieUnrated
          ? '<span class="title-badge tier-neutral">NEW · بدون نقاط ولا لقب</span>'
          : `<span class="title-badge tier-neutral">${escapeHtml(p.archetype)} · ${escapeHtml(p.enArchetype)}</span>`);

      const miniStatsHtml = p.criteriaStats.map((c) => {
        const valStr = c.pct !== null ? String(c.pct) : '--';
        return `
          <div class="mini-stat-chip">
            <span>${c.code}</span>
            <strong class="${getStatColorClass(c.pct)}">${valStr}</strong>
          </div>`;
      }).join('');

      const pointsDisplay = !state.hasData
        ? '<span class="num">—</span>'
        : (isRookieUnrated
          ? '<span class="num">NEW</span>'
          : `<span class="num">${p.leaguePoints}</span> ن`);

      const classes = [
        'viking-showcase-card',
        showStarEdition ? 'is-star-edition' : '',
        selectedPlayerId === p.id ? 'is-selected' : ''
      ].filter(Boolean).join(' ');

      return `
        <button
          type="button"
          class="${classes}"
          style="--player-color:${p.color}; --player-light:${p.colorLight}; --player-glow:${p.glowRgba};"
          data-select-player="${p.id}"
          aria-label="عرض تحليل ${escapeHtml(p.name)} في ${escapeHtml(state.monthLabel)}">
          <div class="card-inner-clip">
            <div class="card-plinth-top">
              <span class="card-rank-tag">${escapeHtml(rankLabel)}</span>
              <span class="card-edition-tag">${escapeHtml(editionTag)}</span>
            </div>

            <div class="approved-card-art-wrap">
              <img
                class="approved-card-art-img"
                src="${cardImgSrc}"
                alt="كارت ${escapeHtml(p.name)} الكامل — ${escapeHtml(editionTag)}"
                loading="lazy"
              />
            </div>

            <div class="card-live-strip">
              <div class="card-live-header">
                <div class="card-live-identity">
                  <span class="card-ovr-pill" title="تقييم الشهر ومركز اللاعب"><strong>${ovrText}</strong><span>${p.position}</span></span>
                  <h3 class="card-live-name">${escapeHtml(p.name)}</h3>
                </div>
                <span class="card-live-pts">${pointsDisplay}</span>
              </div>
              <div class="card-live-titles">${titlesHtml}</div>
              <div class="card-live-mini-stats">${miniStatsHtml}</div>
              <div class="card-live-cta">
                <span>${escapeHtml(state.monthLabel)}</span>
                <span>التحليل الكامل ←</span>
              </div>
            </div>
          </div>
        </button>`;
    }).join('');
  }

  /* ===========================
     مسرح الاحتفالات المفرغة لبطل الشهر فوق لوحة الصدارة (بدون خلفية وبمقاسات الشخصيات)
     =========================== */
  function renderChampionDanceStage(state) {
    const el = document.getElementById('championDanceStage');
    if (!el) return;

    const champions = state.champions;

    if (!state.hasData || champions.length === 0) {
      el.innerHTML = `
        <div class="dance-stage-header">
          <div class="dance-stage-title">🏆 منصة احتفال بطل ${escapeHtml(state.monthLabel)}</div>
          <span class="status-pill status-${state.statusMeta.code}">${escapeHtml(state.statusMeta.label)}</span>
        </div>
        <div class="dance-empty-state">
          تنتظر المنصة تتويج بطل <strong>${escapeHtml(state.monthLabel)}</strong> ليحتفل برقصة الفايكينج المفرغة فوق الصدارة فور اعتماد ونشر نتائج الشهر.
        </div>`;
      return;
    }

    const titleLabel = champions.length > 1
      ? `أبطال ${state.monthLabel} مناصفة — احتفال الصدارة`
      : `بطل ${state.monthLabel} — احتفال الصدارة`;

    const dancersHtml = champions.map((c) => `
      <div class="dancer-pod ${c.sizeClass}" style="--player-color:${c.color}; --player-glow:${c.glowRgba};">
        <div class="celebration-figure-wrap">
          <img
            class="celebration-transparent-img"
            src="${c.celebrationSrc}"
            alt="احتفال ${escapeHtml(c.name)} المفرغ — ${escapeHtml(c.celebrationDesc)}"
          />
        </div>
        <div class="dancer-meta">
          <div class="dancer-name">${escapeHtml(c.name)}</div>
          <div class="dancer-desc">${escapeHtml(c.celebrationDesc)}</div>
          <div class="dancer-score-pill">
            <span>★ نجم الشهر</span>
            <span>·</span>
            <span class="num">${c.leaguePoints}</span>
            <span>نقطة</span>
          </div>
        </div>
      </div>`).join('');

    el.innerHTML = `
      <div class="dance-stage-header">
        <div class="dance-stage-title">🏆 ${escapeHtml(titleLabel)}</div>
        <span class="dance-stage-subtitle">${champions.length > 1 ? 'تعادل في الصدارة — يحتفلان معًا فوق الجدول' : 'متصدر الترتيب العام'}</span>
      </div>
      <div class="dancers-row">${dancersHtml}</div>`;
  }

  /* ===========================
     3. جدول الترتيب
     =========================== */
  function renderStandingsTable(state) {
    const titleEl = document.getElementById('standingsTableTitle');
    const tbody = document.getElementById('standingsTableBody');
    if (titleEl) titleEl.textContent = `ترتيب ${state.monthLabel}`;
    if (!tbody) return;

    tbody.innerHTML = state.standings.map((p) => {
      const formPills = ENGINE.WEEKS.map((w) => {
        const val = p.weekTotals[w.id];
        const tier = getWeekScoreTier(val);
        return `
          <span class="form-pill ${tier}" title="${w.label}: ${val !== null ? `${val} من 60` : 'غير مُقيَّم'}">
            <small>${w.shortLabel}</small>
            <strong>${val !== null ? val : '—'}</strong>
          </span>`;
      }).join('');

      const titlesHtml = p.titles.length > 0
        ? p.titles.map((t) => `<span class="title-badge tier-${t.tier}">${escapeHtml(t.label)}</span>`).join(' ')
        : '<span style="color:var(--text-muted);font-size:0.82rem;">—</span>';

      const evalSummary = !state.hasData
        ? '<strong class="num">—</strong> <span class="eval-sub">لا توجد بيانات</span>'
        : (p.evaluatedWeeksCount > 0
          ? `<strong class="num">${p.totalWeeklyEval}</strong> <span class="eval-sub"><span class="num">${formatPct(p.evalPercentage)}</span> (من <span class="num">${p.maxPossibleEval}</span>)</span>`
          : '<strong class="num">0</strong> <span class="eval-sub">غير مُقيَّم</span>');

      const renewalCell = !state.hasData
        ? '<strong class="num">—</strong> <span class="eval-sub">لا توجد بيانات</span>'
        : (p.eligibleRenewals > 0
          ? `<strong class="num">${p.successfulRenewals} / ${p.eligibleRenewals}</strong> <span class="eval-sub"><span class="num">${formatPct(p.renewalRate * 100)}</span> · <span class="num">+${p.renewalBonus}</span> ن</span>`
          : `<strong class="num">${p.successfulRenewals}</strong> <span class="eval-sub">مستحق: <span class="num">0</span></span>`);

      const rowClasses = [
        'standings-row',
        p.isChampion ? 'is-champion' : '',
        selectedPlayerId === p.id ? 'is-selected' : ''
      ].filter(Boolean).join(' ');

      const isRookieUnrated = state.hasData && p.evaluatedWeeksCount === 0;
      const rankDisplay = !state.hasData ? '—' : (isRookieUnrated ? 'NEW' : String(p.rank));
      const ptsCellDisplay = !state.hasData ? '—' : (isRookieUnrated ? 'NEW' : String(p.leaguePoints));

      return `
        <tr class="${rowClasses}" data-select-player="${p.id}" tabindex="0" role="button" aria-label="فتح ملف وتحليل ${escapeHtml(p.name)}">
          <td>
            <div class="rank-cell">
              <span class="rank-num ${p.rank === 1 && p.leaguePoints > 0 ? 'rank-1' : ''}" style="${isRookieUnrated ? 'font-size:0.74rem;color:#fdba74;' : ''}">${rankDisplay}</span>
              ${p.isTiedRank ? '<span class="rank-tied">مكرر</span>' : ''}
            </div>
          </td>
          <td>
            <div class="player-cell">
              <img class="player-mini-avatar" style="--player-color:${p.color};" src="${p.avatarSrc}" alt="${escapeHtml(p.name)}" />
              <div>
                <div class="player-cell-name">${escapeHtml(p.name)}</div>
                <div class="player-cell-sub">${escapeHtml(p.archetype)}${state.hasData ? ` · عملاء: <span class="num">${p.clientsCount}</span>` : ` · ${escapeHtml(state.statusMeta.shortLabel)}`}</div>
              </div>
            </div>
          </td>
          <td><div class="form-pills">${formPills}</div></td>
          <td><span class="points-badge">${ptsCellDisplay}</span></td>
          <td>${evalSummary}</td>
          <td>${renewalCell}</td>
          <td><div style="display:flex;flex-wrap:wrap;gap:5px;">${titlesHtml}</div></td>
        </tr>`;
    }).join('');
  }

  /* ===========================
     4. ملف وتحليل اللاعب + تاريخه وألقابه عبر الشهور
     =========================== */
  function buildWeeklyChartSvg(player) {
    const W = 460;
    const H = 190;
    const padL = 34;
    const padR = 24;
    const padT = 28;
    const padB = 34;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;
    const maxY = 60;

    const points = ENGINE.WEEKS.map((w, idx) => {
      const x = padL + (idx * plotW) / (ENGINE.WEEKS.length - 1);
      const val = player.weekTotals[w.id];
      const y = val !== null ? padT + plotH - (val / maxY) * plotH : null;
      return { ...w, x, y, val };
    });

    const evaluatedPts = points.filter((pt) => pt.y !== null);
    const polyPoints = evaluatedPts.map((pt) => `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`).join(' ');

    const gridLines = [0, 20, 40, 60].map((v) => {
      const y = padT + plotH - (v / maxY) * plotH;
      return `
        <line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="rgba(255,255,255,0.1)" stroke-dasharray="${v === 0 ? '' : '4 4'}"/>
        <text x="${padL - 8}" y="${y + 4}" text-anchor="end" fill="#ac96be" font-size="11" font-weight="700">${v}</text>`;
    }).join('');

    let areaPath = '';
    if (evaluatedPts.length >= 2) {
      const first = evaluatedPts[0];
      const last = evaluatedPts[evaluatedPts.length - 1];
      const baseY = padT + plotH;
      areaPath = `<polygon points="${first.x},${baseY} ${polyPoints} ${last.x},${baseY}" fill="${player.color}" fill-opacity="0.16"/>`;
    }

    const nodes = points.map((pt, idx) => {
      const label = `<text x="${pt.x}" y="${H - 10}" text-anchor="middle" fill="#d4c4e2" font-size="12" font-weight="800">${pt.shortLabel}</text>`;
      if (pt.val === null) {
        return `
          ${label}
          <circle cx="${pt.x}" cy="${padT + plotH - 8}" r="5" fill="rgba(255,255,255,0.12)" stroke="#ac96be" stroke-dasharray="2 2"/>
          <text x="${pt.x}" y="${padT + plotH - 20}" text-anchor="middle" fill="#ac96be" font-size="10" font-weight="700">غير مُقيَّم</text>`;
      }

      let deltaBadge = '';
      for (let prevIdx = idx - 1; prevIdx >= 0; prevIdx--) {
        if (points[prevIdx].val !== null) {
          const diff = pt.val - points[prevIdx].val;
          const sign = diff > 0 ? `+${diff}` : String(diff);
          const diffColor = diff > 0 ? '#00ff85' : (diff < 0 ? '#ff6ea8' : '#d4c4e2');
          deltaBadge = `<text x="${pt.x}" y="${pt.y - 24}" text-anchor="middle" direction="ltr" unicode-bidi="isolate" fill="${diffColor}" font-size="10" font-weight="800">(${sign})</text>`;
          break;
        }
      }

      return `
        ${label}
        <circle cx="${pt.x}" cy="${pt.y}" r="7" fill="#12041d" stroke="${player.color}" stroke-width="3.5"/>
        <text x="${pt.x}" y="${pt.y - 11}" text-anchor="middle" fill="#ffffff" font-size="12" font-weight="900">${pt.val}</text>
        ${deltaBadge}`;
    }).join('');

    return `
      <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="منحنى التطور الأسبوعي للاعب ${escapeHtml(player.name)}">
        ${gridLines}
        ${areaPath}
        ${evaluatedPts.length >= 2 ? `<polyline points="${polyPoints}" fill="none" stroke="${player.color}" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>` : ''}
        ${nodes}
      </svg>`;
  }

  function renderPlayerProfile(state) {
    const tabsEl = document.getElementById('playerTabs');
    const panelEl = document.getElementById('playerProfilePanel');
    if (!tabsEl || !panelEl) return;

    const player = state.playersById[selectedPlayerId] || state.standings[0];
    if (!player) {
      tabsEl.innerHTML = '';
      panelEl.innerHTML = `<div class="dance-empty-state">لا يوجد لاعبون مسجَّلون في تشكيلة ${escapeHtml(state.monthLabel)}.</div>`;
      return;
    }

    const history = ENGINE.computePlayerHistory(publishedStore, player.id, window.KONOUZ_APPROVED_ASSETS);

    tabsEl.innerHTML = state.standings.map((p) => `
      <button
        type="button"
        class="player-tab-btn ${p.id === player.id ? 'is-active' : ''}"
        style="--player-color:${p.color};"
        data-select-player="${p.id}"
        aria-pressed="${p.id === player.id ? 'true' : 'false'}">
        <img class="player-tab-avatar" src="${p.avatarSrc}" alt="" />
        <span>${escapeHtml(p.name)}</span>
        <span class="num" style="opacity:0.8;font-size:0.82rem;">(${state.hasData ? p.leaguePoints : '—'})</span>
      </button>`).join('');

    const showChampCard =
      profileCardMode === 'champion' ||
      (profileCardMode === 'auto' && player.useStarEdition);
    const showWeekCard =
      profileCardMode === 'week' ||
      (profileCardMode === 'auto' && !showChampCard && player.useWeekEdition);
    const activeCardImg = showChampCard
      ? player.cardChampionSrc
      : (showWeekCard ? player.cardWeekSrc : player.cardBaseSrc);

    const titlesHtml = player.titles.length > 0
      ? player.titles.map((t) => `<span class="title-badge tier-${t.tier}">${escapeHtml(t.label)}</span>`).join('')
      : '<span class="title-badge tier-neutral">بدون لقب مسجَّل في هذا الشهر</span>';

    const criteriaHtml = player.criteriaStats.map((c) => {
      const pct = c.pct !== null ? c.pct : 0;
      const miniWeeks = ENGINE.WEEKS.map((w, i) => {
        const v = c.weeklyValues[i];
        return `<span>${w.shortLabel}: <strong class="num">${v !== null ? v : '—'}</strong></span>`;
      }).join(' · ');

      return `
        <div class="criterion-row">
          <div class="criterion-head">
            <div class="criterion-label-group">
              <span class="criterion-code">${c.code}</span>
              <span>${escapeHtml(c.label)}</span>
            </div>
            <div class="criterion-score-text">
              <span class="num">${c.avg10 !== null ? `${formatDecimal(c.avg10)} / 10` : '—'}</span>
              <span class="num" style="color:var(--energy-cyan);">${c.pct !== null ? `${c.pct}%` : ''}</span>
            </div>
          </div>
          <div class="criterion-track">
            <div class="criterion-fill" style="width:${pct}%; --player-color:${player.color};"></div>
          </div>
          <div class="criterion-weeks-mini">${miniWeeks}</div>
        </div>`;
    }).join('');

    let strengthTitle = 'لا توجد بيانات مُقيَّمة بعد';
    let strengthDetail = `لم تُسجَّل جولات مُقيَّمة في ${state.monthLabel} بعد.`;
    let focusTitle = 'بانتظار التقييم';
    let focusDetail = 'تُحسب تلقائيًا من الأسابيع المُقيَّمة فعليًا فقط.';

    if (player.evaluatedWeeksCount > 0) {
      strengthTitle = player.strongestCriteria.map((c) => c.label).join(' و ');
      const topC = player.strongestCriteria[0];
      strengthDetail = `متوسط ${formatDecimal(topC.avg10)} من 10 (${topC.pct}%) خلال ${player.evaluatedWeeksCount} جولات مُقيَّمة.`;

      focusTitle = player.weakestCriteria.map((c) => c.label).join(' و ');
      const lowC = player.weakestCriteria[0];
      const evalVals = lowC.weeklyValues.filter((v) => v !== null);
      const trendHint = evalVals.length >= 2 && evalVals[evalVals.length - 1] > evalVals[0]
        ? ` — مع تحسن واضح من ${evalVals[0]} إلى ${evalVals[evalVals.length - 1]}`
        : '';
      focusDetail = `متوسط ${formatDecimal(lowC.avg10)} من 10 (${lowC.pct}%)${trendHint}.`;
    }

    let goldenBootStatusHtml = '';
    if (player.eligibleRenewals === 0) {
      goldenBootStatusHtml = `
        <p style="margin:0;color:var(--text-secondary);font-size:0.88rem;">
          إجمالي العملاء: <strong class="num">${player.clientsCount}</strong> · عملاء مستحقون للتجديد: <strong class="num">0</strong>.<br/>
          لا توجد عقود مستحقة للتجديد في ${escapeHtml(state.monthLabel)}؛ يدخل اللاعب سباق الهداف فور وجود عملاء مستحقين.
        </p>`;
    } else {
      const ratePct = Math.round((player.renewalRate || 0) * 100);
      const qualifiedMsg = player.qualifiesGoldenBoot
        ? `<span style="color:var(--energy-green);font-weight:800;">مؤهَّل لسباق الهداف (حقق <span class="ltr-iso">${ratePct}% ≥ 75%</span>)</span>`
        : `<span style="color:var(--gold-bright);font-weight:800;">يحتاج ${player.remainingFor75} تجديد ناجح على الأقل للوصول لشرط <span class="ltr-iso">75%</span> (<span class="num">${player.minRenewalsNeededFor75} / ${player.eligibleRenewals}</span>)</span>`;

      goldenBootStatusHtml = `
        <div style="display:flex;flex-wrap:wrap;justify-content:space-between;gap:8px;font-size:0.86rem;color:var(--text-secondary);">
          <span>عملاء: <strong class="num" style="color:#fff;">${player.clientsCount}</strong> · مستحق: <strong class="num" style="color:#fff;">${player.eligibleRenewals}</strong> · ناجح: <strong class="num" style="color:#fff;">${player.successfulRenewals}</strong></span>
          <strong class="num" style="color:var(--energy-cyan);">${ratePct}%</strong>
        </div>
        <div class="golden-boot-bar-wrap" style="padding-top:20px;">
          <div class="golden-boot-track">
            <div class="golden-boot-fill" style="width:${Math.min(100, ratePct)}%;"></div>
            <div class="golden-boot-threshold"></div>
            <span class="golden-boot-threshold-label">شرط <span class="ltr-iso">75%</span></span>
          </div>
        </div>
        <div style="font-size:0.82rem;margin-top:8px;">${qualifiedMsg}</div>`;
    }

    const progressionBadge = player.progressionDelta !== null
      ? `<span style="font-size:0.82rem;font-weight:800;color:${player.progressionDelta >= 0 ? 'var(--energy-green)' : 'var(--energy-pink)'};">تطور أسبوعي: <span class="ltr-iso">${player.progressionDelta >= 0 ? `+${player.progressionDelta}` : player.progressionDelta}</span> نقطة</span>`
      : '<span style="font-size:0.8rem;color:var(--text-muted);">لا توجد جولات كافية</span>';

    const historyItemsHtml = history.entries.length > 0
      ? history.entries.map((h) => {
        const hTitles = h.titles.length > 0
          ? h.titles.map((t) => `<span class="title-badge tier-${t.tier}">${escapeHtml(t.label)}</span>`).join('')
          : '<span style="font-size:0.75rem;color:var(--text-muted);">بدون ألقاب</span>';

        return `
          <button type="button" class="history-month-item ${h.monthKey === activeMonthKey ? 'is-current' : ''}" data-pick-month="${h.monthKey}">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">
              <strong style="color:#fff;font-size:0.94rem;">${escapeHtml(h.monthLabel)}</strong>
              <span class="num" style="font-weight:900;color:${h.isChampion ? 'var(--gold-bright)' : 'var(--energy-cyan)'};">${h.leaguePoints} ن</span>
            </div>
            <div style="font-size:0.78rem;color:var(--text-secondary);">
              ${h.evaluatedWeeksCount > 0 ? `المركز <strong class="num">${h.rank}</strong>${h.isTiedRank ? ' مكرر' : ''} · OVR <strong class="num">${h.overallRating}</strong> · تجديدات <strong class="num">${h.successfulRenewals}</strong>` : 'لم يُقيَّم في هذا الشهر'}
            </div>
            <div style="display:flex;flex-wrap:wrap;gap:5px;">${hTitles}</div>
          </button>`;
      }).join('')
      : '<p style="margin:0;color:var(--text-muted);font-size:0.86rem;">لا توجد شهور منشورة بعد.</p>';

    panelEl.innerHTML = `
      <div class="profile-hero" style="--player-color:${player.color}; --player-light:${player.colorLight}; --player-glow:${player.glowRgba};">
        <div class="profile-card-col">
          <div class="profile-card-wrap ${showChampCard ? 'is-star-edition' : ''}">
            <div class="profile-card-frame">
              <img class="profile-card-img" src="${activeCardImg}" alt="كارت ${escapeHtml(player.name)} الكامل" />
            </div>
          </div>
          <div class="profile-edition-toggle" role="group" aria-label="تبديل إصدار كارت اللاعب">
            <button type="button" class="${!showChampCard && !showWeekCard ? 'is-active' : ''}" data-profile-edition="base">أساسي</button>
            <button type="button" class="${showWeekCard ? 'is-active' : ''}" data-profile-edition="week">نجم الأسبوع</button>
            <button type="button" class="champ-btn ${showChampCard ? 'is-active' : ''}" data-profile-edition="champion">بطل الشهر 🔥</button>
          </div>
        </div>

        <div>
          <div class="profile-header-top">
            <h3 class="profile-name">${escapeHtml(player.name)}</h3>
            <span class="profile-rank-pill">${player.evaluatedWeeksCount > 0 ? `المركز ${player.rank}${player.isTiedRank ? ' مكرر' : ''} · ${state.monthLabel}` : `${state.monthLabel} · غير مُقيَّم`}</span>
            ${titlesHtml}
          </div>
          <p class="profile-archetype"><strong style="color:#ffffff;">${escapeHtml(player.archetype)}</strong> · ${escapeHtml(player.bio)}</p>

          <div class="profile-metrics-row">
            <div class="metric-box">
              <div class="metric-box-label">نقاط الدوري (${escapeHtml(ENGINE.getMonthShortAr(state.monthKey))})</div>
              <div class="metric-box-val num">${state.hasData ? player.leaguePoints : '—'}</div>
              <div class="metric-box-sub">التقييم + (10 × التجديدات)</div>
            </div>
            <div class="metric-box">
              <div class="metric-box-label">مجموع التقييم</div>
              <div class="metric-box-val num">${state.hasData ? player.totalWeeklyEval : '—'}</div>
              <div class="metric-box-sub">${player.evaluatedWeeksCount > 0 ? `<span class="num">${formatPct(player.evalPercentage)}</span> من <span class="num">${player.maxPossibleEval}</span>` : '0 جولات مُقيَّمة'}</div>
            </div>
            <div class="metric-box">
              <div class="metric-box-label">متوسط الجولة</div>
              <div class="metric-box-val num">${player.avgPerWeek !== null ? formatDecimal(player.avgPerWeek) : '—'}</div>
              <div class="metric-box-sub">من 60 (<span class="num">${player.evaluatedWeeksCount}</span> جولات)</div>
            </div>
            <div class="metric-box">
              <div class="metric-box-label">التجديدات الناجحة</div>
              <div class="metric-box-val num">${state.hasData ? player.successfulRenewals : '—'}</div>
              <div class="metric-box-sub">مستحق: <span class="num">${player.eligibleRenewals}</span> · <span class="num">+${player.renewalBonus}</span> ن</div>
            </div>
          </div>
        </div>
      </div>

      <div class="profile-body-grid">
        <div class="sub-card">
          <h4 class="sub-card-title">
            <span>المعايير الستة في ${escapeHtml(state.monthLabel)}</span>
            <span class="num" style="font-size:0.84rem;color:var(--energy-cyan);">OVR ${player.overallRating !== null ? player.overallRating : '—'}</span>
          </h4>
          <div class="criteria-list">${criteriaHtml}</div>
        </div>

        <div class="profile-side-stack">
          <div class="insight-grid">
            <div class="insight-box strength">
              <span class="insight-tag">★ نقطة القوة الأبرز</span>
              <div class="insight-main">${escapeHtml(strengthTitle)}</div>
              <div class="insight-detail">${escapeHtml(strengthDetail)}</div>
            </div>
            <div class="insight-box focus">
              <span class="insight-tag">▲ أولوية التطوير</span>
              <div class="insight-main">${escapeHtml(focusTitle)}</div>
              <div class="insight-detail">${escapeHtml(focusDetail)}</div>
            </div>
          </div>

          <div class="sub-card">
            <h4 class="sub-card-title">
              <span>حالة سباق الهداف (التجديدات)</span>
              <span style="font-size:0.78rem;color:var(--gold-bright);">الشرط <span class="ltr-iso">≥ 75%</span></span>
            </h4>
            ${goldenBootStatusHtml}
          </div>

          <div class="sub-card">
            <h4 class="sub-card-title">
              <span>التطور الأسبوعي (من 60)</span>
              ${progressionBadge}
            </h4>
            <div class="chart-svg-wrap">${buildWeeklyChartSvg(player)}</div>
          </div>
        </div>
      </div>

      <div class="sub-card history-card">
        <h4 class="sub-card-title">
          <span>سجل ${escapeHtml(player.name)} وألقابه عبر الشهور المنشورة</span>
          <span style="font-size:0.8rem;color:var(--gold-bright);">
            مواسم منشورة: <strong class="num">${history.totalPublishedMonths}</strong> · تتويجات الصدارة: <strong class="num">${history.championshipsCount}</strong> · إجمالي نقاط المسيرة: <strong class="num">${history.totalCareerPoints}</strong>
          </span>
        </h4>
        <div class="history-grid">${historyItemsHtml}</div>
      </div>`;
  }

  /* ===========================
     5. نجوم الجولات الأسبوعية
     =========================== */
  function renderWeeklyStars(state) {
    const grid = document.getElementById('weeklyStarsGrid');
    if (!grid) return;

    const peakId = state.highestWeekOverall ? state.highestWeekOverall.id : null;

    grid.innerHTML = state.weeklyStars.map((w) => {
      if (!w.evaluated) {
        return `
          <article class="round-card">
            <div class="round-head">
              <span class="round-badge">${w.label}</span>
              <span style="font-size:0.76rem;color:var(--text-muted);font-weight:700;">غير مُقيَّمة</span>
            </div>
            <div class="round-empty">لا توجد درجات مُقيَّمة في ${w.label} خلال ${escapeHtml(state.monthLabel)} — لا تدخل في حساب النسب المئوية.</div>
          </article>`;
      }

      const isPeak = w.id === peakId;
      const primaryWinner = w.winners[0];
      const namesText = w.winners.map((p) => p.name).join(' و ');

      return `
        <article class="round-card is-evaluated ${isPeak ? 'is-highest' : ''}" style="--round-color:${primaryWinner.color};">
          <div class="round-head">
            <span class="round-badge">${w.label}</span>
            ${isPeak ? '<span class="round-peak-tag">★ أعلى جولة بالشهر</span>' : '<span style="font-size:0.76rem;color:var(--energy-cyan);font-weight:700;">STAR OF THE WEEK</span>'}
          </div>
          <div class="round-week-card-wrap">
            <img class="round-week-card-img" src="${primaryWinner.cardWeekSrc}" alt="كارت نجم الأسبوع — ${escapeHtml(namesText)}" loading="lazy" />
          </div>
          <div class="round-winner-row">
            <div>
              <div class="round-winner-name">${escapeHtml(namesText)}</div>
              <div style="font-size:0.76rem;color:var(--text-secondary);">${w.winners.length > 1 ? 'تعادل في صدارة الجولة' : `نجم ${w.label}`}</div>
            </div>
            <div class="round-score">${w.topScore} <span>/ 60</span></div>
          </div>
        </article>`;
    }).join('');
  }

  /* ===========================
     6. دولاب الألقاب
     =========================== */
  function renderTrophyCabinet(state) {
    const grid = document.getElementById('trophiesGrid');
    if (!grid) return;

    grid.innerHTML = state.trophies.map((t) => {
      const claimed = t.winners.length > 0;
      const winnersHtml = claimed
        ? t.winners.map((w) => `
            <div class="trophy-winner-chip">
              <img src="${w.avatarChampionSrc}" alt="${escapeHtml(w.name)}" />
              <span>${escapeHtml(w.name)}</span>
            </div>`).join('')
        : `<div style="font-size:0.84rem;color:var(--text-muted);font-weight:700;">لم يُحسم في ${escapeHtml(state.monthLabel)}</div>`;

      return `
        <article class="trophy-card ${claimed ? 'is-claimed' : ''}">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;">
            <div class="trophy-icon-wrap">${getTrophySvg(t.id)}</div>
            <span class="trophy-status ${claimed ? 'claimed' : 'open'}">${claimed ? 'مُتوَّج' : 'مفتوح'}</span>
          </div>
          <div>
            <h3 class="trophy-name">${escapeHtml(t.name)}</h3>
            <span class="trophy-en">${escapeHtml(t.enName)}</span>
          </div>
          <p class="trophy-cond">${escapeHtml(t.condition)}</p>
          <div class="trophy-winners-wrap">
            ${winnersHtml}
            <div class="trophy-metric">${escapeHtml(t.metricText)}</div>
          </div>
        </article>`;
    }).join('');
  }

  /* ===========================
     لوحة تحكم هادي (Admin Studio — متعدد الشهور)
     =========================== */
  function ensureDraftMonth(monthKey) {
    if (!draftStore.months[monthKey]) {
      draftStore.months[monthKey] = ENGINE.createEmptyMonthSeason(monthKey, monthKey >= '2027-01' ? 'upcoming' : 'awaiting');
    }
    return draftStore.months[monthKey];
  }

  const SUPA = window.KONOUZ_SUPABASE || { isConfigured: false };

  function syncAdminGateView() {
    const loginView = document.getElementById('adminLoginView');
    const editorView = document.getElementById('adminEditorView');
    const openBtn = document.getElementById('openAdminBtn');
    const errEl = document.getElementById('adminLoginError');

    if (errEl) errEl.style.display = 'none';
    if (openBtn) openBtn.classList.toggle('is-authenticated', Boolean(adminSessionUser));

    if (adminSessionUser) {
      if (loginView) loginView.style.display = 'none';
      if (editorView) editorView.style.display = 'flex';
      renderAdminBody();
    } else {
      if (editorView) editorView.style.display = 'none';
      if (loginView) loginView.style.display = 'block';
      const userInput = document.getElementById('adminUsernameInput');
      if (userInput) setTimeout(() => userInput.focus(), 40);
    }
  }

  function openAdminModal(targetMonthKey) {
    adminMonthKey = targetMonthKey && ENGINE.isValidLeagueMonth(targetMonthKey)
      ? targetMonthKey
      : activeMonthKey;
    ensureDraftMonth(adminMonthKey);

    const backdrop = document.getElementById('adminModalBackdrop');
    if (!backdrop) return;
    backdrop.classList.add('is-open');
    backdrop.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    syncAdminGateView();
  }

  function closeAdminModal() {
    const backdrop = document.getElementById('adminModalBackdrop');
    if (!backdrop) return;
    backdrop.classList.remove('is-open');
    backdrop.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }

  async function logoutAdmin() {
    if (SUPA.isConfigured && SUPA.signOut) {
      try { await SUPA.signOut(); } catch (_err) { /* ignore */ }
    }
    adminSessionUser = null;
    const passInput = document.getElementById('adminPasswordInput');
    if (passInput) {
      passInput.value = '';
      passInput.type = 'password';
    }
    const toggleBtn = document.getElementById('togglePasswordBtn');
    if (toggleBtn) toggleBtn.textContent = 'إظهار';
    syncAdminGateView();
    closeAdminModal();
    showToast('تم تسجيل الخروج من لوحة الإدارة.');
  }

  function updateAdminStatusBar() {
    const el = document.getElementById('adminStatusText');
    if (!el) return;
    const label = ENGINE.getMonthLabelAr(adminMonthKey);
    if (hasUnpublishedChanges(adminMonthKey)) {
      el.textContent = `يوجد تعديلات مسودة لشهر ${label} لم تُنشر بعد في لوحة الصدارة.`;
      el.classList.add('has-changes');
    } else {
      el.textContent = `بيانات ${label} متطابقة مع النسخة الحالية في لوحة الصدارة.`;
      el.classList.remove('has-changes');
    }
    updateDraftIndicator();
  }

  function collectAllKnownPlayers() {
    const map = {};
    ENGINE.PLAYER_ORDER.forEach((id) => {
      const m = ENGINE.CHARACTER_ROSTER[id];
      map[id] = { id, name: m.name, archetype: m.archetype, color: m.color, customMeta: null };
    });
    const scanStore = (st) => {
      Object.values((st && st.months) || {}).forEach((monthObj) => {
        (monthObj.players || []).forEach((p) => {
          if (!map[p.id]) {
            const m = ENGINE.resolvePlayerMeta(p);
            map[p.id] = { id: p.id, name: m.name, archetype: m.archetype, color: m.color, customMeta: p.customMeta || null };
          }
        });
      });
    };
    scanStore(publishedStore);
    scanStore(draftStore);
    return Object.values(map);
  }

  function renderAdminMonthToolbar() {
    const toolbar = document.getElementById('adminMonthToolbar');
    if (!toolbar) return;

    const existingKeys = new Set([
      '2026-10', '2026-11', '2026-12', '2027-01',
      ...Object.keys(draftStore.months || {}),
      ...Object.keys(publishedStore.months || {}),
      adminMonthKey
    ]);
    const sortedKeys = Array.from(existingKeys).sort();

    const optionsHtml = sortedKeys.map((mk) => {
      const m = ENGINE.getOrCreateMonth(draftStore, mk);
      const st = ENGINE.getSeasonStatusMeta(m);
      return `<option value="${mk}" ${mk === adminMonthKey ? 'selected' : ''}>${ENGINE.getMonthLabelAr(mk)} (${st.shortLabel})</option>`;
    }).join('');

    const curMonth = ensureDraftMonth(adminMonthKey);
    const curStatus = ENGINE.getSeasonStatusMeta(curMonth);

    toolbar.innerHTML = `
      <div class="admin-month-controls">
        <label for="adminMonthSelect" style="font-size:0.84rem;font-weight:800;color:var(--text-secondary);">الشهر قيد التعديل:</label>
        <select id="adminMonthSelect" class="admin-select">${optionsHtml}</select>
        <span class="status-pill status-${curStatus.code}">${escapeHtml(curStatus.label)}</span>
      </div>
      <div class="admin-month-controls">
        <input type="month" id="newMonthPicker" class="admin-select" min="2026-10" value="${ENGINE.getAdjacentMonthKey(sortedKeys[sortedKeys.length - 1], 1)}" aria-label="اختيار شهر جديد لفتحه" />
        <button type="button" class="btn-ghost" id="openNewMonthBtn">+ فتح شهر جديد</button>
      </div>`;
  }

  function renderAdminBody() {
    const body = document.getElementById('adminBody');
    if (!body) return;

    renderAdminMonthToolbar();
    const draftSeason = ensureDraftMonth(adminMonthKey);

    document.querySelectorAll('[data-admin-tab]').forEach((btn) => {
      const active = btn.getAttribute('data-admin-tab') === adminActiveTab;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', active ? 'true' : 'false');
    });

    if (adminActiveTab === 'scores') {
      const weekPills = ENGINE.WEEKS.map((w) => `
        <button type="button" class="week-pill-btn ${adminSelectedWeek === w.id ? 'is-active' : ''}" data-admin-week="${w.id}">
          ${w.label} (${w.shortLabel})
        </button>`).join('');

      const rows = draftSeason.players.map((p) => {
        const meta = ENGINE.resolvePlayerMeta(p);
        const scores = p.weeks[adminSelectedWeek];
        const isEval = Array.isArray(scores);
        const weekSum = isEval ? scores.reduce((a, b) => a + Number(b || 0), 0) : 0;

        const inputs = ENGINE.CRITERIA.map((c, idx) => `
          <td>
            <input
              type="number"
              class="admin-num-input"
              min="0"
              max="10"
              step="1"
              value="${isEval ? scores[idx] : ''}"
              placeholder="—"
              ${isEval ? '' : 'disabled'}
              aria-label="${escapeHtml(meta.name)} - ${c.label}"
              data-score-player="${p.id}"
              data-score-idx="${idx}"
            />
          </td>`).join('');

        return `
          <tr>
            <td>
              <div style="font-weight:800;color:#fff;">${escapeHtml(meta.name)}</div>
              <label class="toggle-label">
                <input type="checkbox" ${isEval ? 'checked' : ''} data-toggle-week-eval="${p.id}" />
                <span>مُقيَّم في ${ENGINE.WEEKS.find((w) => w.id === adminSelectedWeek).shortLabel}</span>
              </label>
            </td>
            ${inputs}
            <td><strong class="num" style="font-size:1.1rem;color:${isEval ? 'var(--energy-green)' : 'var(--text-muted)'};" id="admin-sum-${p.id}">${isEval ? weekSum : '—'}</strong></td>
          </tr>`;
      }).join('');

      body.innerHTML = `
        <div class="week-selector-row">${weekPills}</div>
        <div class="table-scroll">
          <table class="admin-score-table">
            <thead>
              <tr>
                <th>اللاعب وحالة الجولة</th>
                ${ENGINE.CRITERIA.map((c) => `<th>${c.shortLabel}<br/><span class="num" style="font-size:0.7rem;color:var(--energy-cyan);">${c.code} (10)</span></th>`).join('')}
                <th>المجموع<br/><span class="num" style="font-size:0.7rem;">/ 60</span></th>
              </tr>
            </thead>
            <tbody>${rows || '<tr><td colspan="8" style="color:var(--text-muted);padding:18px;">لا يوجد لاعبون في هذا الشهر. يمكنك إضافتهم من تبويب «تشكيلة الشهر».</td></tr>'}</tbody>
          </table>
        </div>`;
    } else if (adminActiveTab === 'renewals') {
      const rows = draftSeason.players.map((p) => {
        const meta = ENGINE.resolvePlayerMeta(p);
        const rate = p.eligibleRenewals > 0 ? Math.round((p.successfulRenewals / p.eligibleRenewals) * 100) : null;
        const qualified = p.eligibleRenewals > 0 && p.successfulRenewals > 0 && (p.successfulRenewals / p.eligibleRenewals) >= ENGINE.GOLDEN_BOOT_MIN_RATE;
        return `
          <tr>
            <td><strong style="color:#fff;">${escapeHtml(meta.name)}</strong></td>
            <td><input type="number" class="admin-num-input" min="0" value="${p.clientsCount}" data-renewal-player="${p.id}" data-renewal-field="clientsCount" aria-label="عملاء ${escapeHtml(meta.name)}"/></td>
            <td><input type="number" class="admin-num-input" min="0" value="${p.eligibleRenewals}" data-renewal-player="${p.id}" data-renewal-field="eligibleRenewals" aria-label="مستحق تجديد ${escapeHtml(meta.name)}"/></td>
            <td><input type="number" class="admin-num-input" min="0" value="${p.successfulRenewals}" data-renewal-player="${p.id}" data-renewal-field="successfulRenewals" aria-label="تجديدات ناجحة ${escapeHtml(meta.name)}"/></td>
            <td>
              <span class="num" style="font-weight:900;color:${qualified ? 'var(--energy-green)' : 'var(--text-secondary)'};">
                ${rate !== null ? `${rate}%` : '—'}
              </span>
              <div style="font-size:0.74rem;color:${qualified ? 'var(--energy-green)' : 'var(--text-muted)'};">
                ${qualified ? 'مؤهَّل للهداف ✓' : `<span class="num">+${p.successfulRenewals * 10}</span> نقطة`}
              </div>
            </td>
          </tr>`;
      }).join('');

      const privateInputs = draftSeason.players.map((p) => {
        const meta = ENGINE.resolvePlayerMeta(p);
        return `
          <div style="margin-bottom:10px;">
            <label style="display:block;font-size:0.8rem;font-weight:800;margin-bottom:4px;color:var(--text-secondary);">ملاحظات خاصة — ${escapeHtml(meta.name)} (${escapeHtml(ENGINE.getMonthLabelAr(adminMonthKey))})</label>
            <input type="text" class="admin-text-input" value="${escapeHtml(p.privateNotes || '')}" placeholder="ملاحظات داخلية لا تظهر في الصفحة العامة..." data-private-note="${p.id}" />
          </div>`;
      }).join('');

      body.innerHTML = `
        <div class="table-scroll">
          <table class="admin-score-table">
            <thead>
              <tr>
                <th>اللاعب</th>
                <th>إجمالي العملاء</th>
                <th>المستحقون للتجديد</th>
                <th>التجديدات الناجحة (×10 ن)</th>
                <th>نسبة التحقيق (شرط ≥ 75%)</th>
              </tr>
            </thead>
            <tbody>${rows}</tbody>
          </table>
        </div>
        <div class="private-shield-box">
          <div class="private-shield-title">🔒 ملاحظات داخلية خاصة بالإدارة (لا تُنشر للعامة)</div>
          <p style="margin:0 0 12px;font-size:0.8rem;color:var(--text-secondary);">
            تُحفظ هذه الملاحظات داخل سجل الإدارة فقط وتُحذف تلقائيًا قبل النشر إلى لوحة الصدارة العامة.
          </p>
          ${privateInputs}
        </div>`;
    } else if (adminActiveTab === 'exceptional') {
      const rows = draftSeason.players.map((p) => {
        const meta = ENGINE.resolvePlayerMeta(p);
        return `
          <tr>
            <td><strong style="color:#fff;">${escapeHtml(meta.name)}</strong></td>
            <td>
              <label class="toggle-label">
                <input type="checkbox" ${p.exceptionalApproved ? 'checked' : ''} data-exceptional-toggle="${p.id}" />
                <span>اعتماد لقب «أسطورة»</span>
              </label>
            </td>
            <td>
              <input
                type="text"
                class="admin-text-input"
                value="${escapeHtml(p.exceptionalSummary || '')}"
                placeholder="وصف عام للنتيجة الاستثنائية (بدون أسماء عملاء)..."
                data-exceptional-summary="${p.id}"
              />
            </td>
          </tr>`;
      }).join('');

      body.innerHTML = `
        <p style="margin:0 0 14px;font-size:0.86rem;color:var(--text-secondary);">
          اعتماد نتيجة استثنائية في <strong>${escapeHtml(ENGINE.getMonthLabelAr(adminMonthKey))}</strong> يمنح اللاعب لقب <strong>«أسطورة»</strong>، وإذا جمع معها «سوبر ستار» يتوَّج بلقب <strong>«البابا»</strong>.
        </p>
        <div class="table-scroll">
          <table class="admin-score-table">
            <thead>
              <tr>
                <th>اللاعب</th>
                <th>اعتماد النتيجة الاستثنائية</th>
                <th>عنوان عام للإنجاز (يظهر في دولاب الألقاب)</th>
              </tr>
            </thead>
            <tbody>${rows}</tbody>
          </table>
        </div>`;
    } else if (adminActiveTab === 'roster') {
      const currentIds = new Set(draftSeason.players.map((p) => p.id));
      const allKnown = collectAllKnownPlayers();
      const availableToAdd = allKnown.filter((p) => !currentIds.has(p.id));
      const monthLabel = ENGINE.getMonthLabelAr(adminMonthKey);

      const currentRowsHtml = draftSeason.players.map((p) => {
        const meta = ENGINE.resolvePlayerMeta(p);
        return `
          <div class="roster-item">
            <div class="roster-item-info">
              <span class="roster-color-swatch" style="background:${meta.color};"></span>
              <div>
                <div style="font-weight:800;color:#fff;font-size:0.92rem;">${escapeHtml(meta.name)}</div>
                <div style="font-size:0.75rem;color:var(--text-muted);">${escapeHtml(meta.archetype)}${meta.isCustomPlayer ? ' · لاعب مضاف بالاسم' : ''}</div>
              </div>
            </div>
            <button type="button" class="btn-remove-player" data-remove-month-player="${p.id}">إزالة من ${escapeHtml(ENGINE.getMonthShortAr(adminMonthKey))}</button>
          </div>`;
      }).join('');

      const addExistingHtml = availableToAdd.length > 0
        ? `
          <div class="roster-add-row">
            <select id="addExistingPlayerSelect" class="admin-select" aria-label="اختر لاعبًا لإضافته لهذا الشهر">
              ${availableToAdd.map((p) => `<option value="${escapeHtml(p.id)}">${escapeHtml(p.name)} (${escapeHtml(p.archetype)})</option>`).join('')}
            </select>
            <button type="button" class="btn-ghost" id="addExistingPlayerBtn">+ إضافة للشهر</button>
          </div>`
        : '<div style="font-size:0.8rem;color:var(--text-muted);">جميع اللاعبين المسجلين موجودون بالفعل في تشكيلة هذا الشهر.</div>';

      body.innerHTML = `
        <p style="margin:0 0 14px;font-size:0.84rem;color:var(--text-secondary);">
          تعديل التشكيلة هنا يخص <strong>${escapeHtml(monthLabel)}</strong> فقط، ولا يؤثر أبدًا على الشهور السابقة أو تاريخ وألقاب اللاعبين فيها.
        </p>
        <div class="roster-section-grid">
          <div class="roster-panel">
            <h3>تشكيلة ${escapeHtml(monthLabel)} الحالية (${draftSeason.players.length})</h3>
            ${currentRowsHtml || '<div style="color:var(--text-muted);font-size:0.84rem;">لا يوجد لاعبون في هذا الشهر حاليًا.</div>'}
          </div>

          <div style="display:flex;flex-direction:column;gap:14px;">
            <div class="roster-panel">
              <h3>إضافة لاعب من القائمة الحالية</h3>
              ${addExistingHtml}
            </div>

            <div class="roster-panel">
              <h3>إضافة لاعب جديد بالاسم</h3>
              <div class="login-field">
                <label for="newPlayerNameInput">اسم اللاعب</label>
                <input type="text" id="newPlayerNameInput" class="admin-text-input" placeholder="مثال: أحمد طارق" />
              </div>
              <div class="login-field">
                <label for="newPlayerRoleInput">اللقب أو الدور (اختياري)</label>
                <input type="text" id="newPlayerRoleInput" class="admin-text-input" placeholder="مثال: المحارب الجديد" />
              </div>
              <div class="roster-add-row">
                <label for="newPlayerColorInput" style="font-size:0.8rem;font-weight:800;color:var(--text-secondary);">اللون المميز:</label>
                <input type="color" id="newPlayerColorInput" value="#06b6d4" style="width:48px;height:40px;border:none;border-radius:8px;background:transparent;cursor:pointer;" />
                <button type="button" class="btn-publish" id="addCustomPlayerBtn" style="flex:1;">+ إضافة لاعب جديد للشهر</button>
              </div>
              <div style="font-size:0.75rem;color:var(--text-muted);">يظهر اللاعب فورًا بكارت مؤقت باسمه ويمكن ربط شخصيته وكارته الرسمي لاحقًا.</div>
            </div>
          </div>
        </div>`;
    }

    updateAdminStatusBar();
  }

  /* ===========================
     إدارة الأحداث
     =========================== */
  function attachEvents() {
    document.addEventListener('click', (e) => {
      // تنقل الشهور السابق/التالي
      if (e.target.closest('#prevMonthBtn')) {
        selectMonth(ENGINE.getAdjacentMonthKey(activeMonthKey, -1));
        return;
      }
      if (e.target.closest('#nextMonthBtn')) {
        selectMonth(ENGINE.getAdjacentMonthKey(activeMonthKey, 1));
        return;
      }

      // فتح/إغلاق كاليندر المواسم
      if (e.target.closest('#toggleCalendarBtn')) {
        calendarOpen = !calendarOpen;
        renderSeasonControlBar(getActiveSeasonState());
        return;
      }

      // اختيار سنة في الكاليندر أو إضافة سنة جديدة
      const yearBtn = e.target.closest('[data-cal-year]');
      if (yearBtn) {
        calendarViewYear = Number(yearBtn.getAttribute('data-cal-year'));
        renderCalendarDrawer();
        return;
      }
      if (e.target.closest('#addNextYearBtn')) {
        extraMaxYear += 1;
        calendarViewYear = extraMaxYear;
        renderCalendarDrawer();
        return;
      }

      // اختيار شهر من الشريط السريع أو الكاليندر أو تاريخ اللاعب
      const pickMonthBtn = e.target.closest('[data-pick-month]');
      if (pickMonthBtn) {
        const mk = pickMonthBtn.getAttribute('data-pick-month');
        calendarOpen = false;
        selectMonth(mk);
        showToast(`تم عرض بيانات ${ENGINE.getMonthLabelAr(mk)} (${mk})`);
        return;
      }

      // نسخ رابط الشهر القابل للمشاركة
      if (e.target.closest('#copyMonthLinkBtn')) {
        const shareUrl = getShareableMonthUrl(activeMonthKey);
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(shareUrl).then(() => {
            showToast(`تم نسخ رابط الشهر: ?month=${activeMonthKey}`);
          }).catch(() => {
            showToast(`رابط الشهر: ${shareUrl}`);
          });
        } else {
          showToast(`رابط الشهر: ${shareUrl}`);
        }
        return;
      }

      // تبديل إصدار البطاقات
      const edBtn = e.target.closest('[data-edition-mode]');
      if (edBtn) {
        cardDisplayMode = edBtn.getAttribute('data-edition-mode');
        renderPodiumCards(getActiveSeasonState());
        return;
      }

      // تبديل إصدار الكارت في ملف اللاعب
      const profEdBtn = e.target.closest('[data-profile-edition]');
      if (profEdBtn) {
        profileCardMode = profEdBtn.getAttribute('data-profile-edition');
        renderPlayerProfile(getActiveSeasonState());
        return;
      }

      // اختيار لاعب من الكروت أو الجدول أو ألسنة الملف
      const selectEl = e.target.closest('[data-select-player]');
      if (selectEl) {
        const pid = selectEl.getAttribute('data-select-player');
        const shouldScroll = selectEl.classList.contains('viking-showcase-card') || selectEl.classList.contains('standings-row');
        selectedPlayerId = pid;
        profileCardMode = 'auto';
        renderAll();
        if (shouldScroll) {
          const section = document.getElementById('player-profile');
          if (section) section.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
        return;
      }

      // فتح وإغلاق نافذة الإدارة وتسجيل الخروج وإظهار كلمة المرور
      if (e.target.closest('#openAdminBtn')) {
        openAdminModal(activeMonthKey);
        return;
      }
      if (e.target.closest('[data-close-admin]') || e.target.id === 'adminModalBackdrop') {
        closeAdminModal();
        return;
      }
      if (e.target.closest('#adminLogoutBtn')) {
        logoutAdmin();
        return;
      }
      if (e.target.closest('#togglePasswordBtn')) {
        const passInput = document.getElementById('adminPasswordInput');
        const toggleBtn = document.getElementById('togglePasswordBtn');
        if (passInput && toggleBtn) {
          const showing = passInput.type === 'text';
          passInput.type = showing ? 'password' : 'text';
          toggleBtn.textContent = showing ? 'إظهار' : 'إخفاء';
        }
        return;
      }

      // فتح شهر جديد في الأدمن
      if (e.target.closest('#openNewMonthBtn')) {
        const picker = document.getElementById('newMonthPicker');
        if (picker && ENGINE.isValidLeagueMonth(picker.value)) {
          adminMonthKey = picker.value;
          ensureDraftMonth(adminMonthKey);
          renderAdminBody();
          showToast(`تم فتح مسودة ${ENGINE.getMonthLabelAr(adminMonthKey)} للتعديل.`);
        } else {
          showToast('يرجى اختيار شهر بدايةً من 10/2026 (شهر الإطلاق) وما بعده.');
        }
        return;
      }

      // تبويبات وأسابيع الأدمن
      const tabBtn = e.target.closest('[data-admin-tab]');
      if (tabBtn) {
        adminActiveTab = tabBtn.getAttribute('data-admin-tab');
        renderAdminBody();
        return;
      }
      const weekBtn = e.target.closest('[data-admin-week]');
      if (weekBtn) {
        adminSelectedWeek = weekBtn.getAttribute('data-admin-week');
        renderAdminBody();
        return;
      }

      // إزالة لاعب من الشهر الحالي فقط (لا يؤثر على الشهور السابقة)
      const removePlayerBtn = e.target.closest('[data-remove-month-player]');
      if (removePlayerBtn) {
        const pid = removePlayerBtn.getAttribute('data-remove-month-player');
        const draftSeason = ensureDraftMonth(adminMonthKey);
        const target = draftSeason.players.find((p) => p.id === pid);
        const targetName = target ? ENGINE.resolvePlayerMeta(target).name : pid;
        draftSeason.players = draftSeason.players.filter((p) => p.id !== pid);
        renderAdminBody();
        showToast(`تمت إزالة ${targetName} من تشكيلة ${ENGINE.getMonthLabelAr(adminMonthKey)} فقط.`);
        return;
      }

      // إضافة لاعب من القائمة الحالية للشهر
      if (e.target.closest('#addExistingPlayerBtn')) {
        const sel = document.getElementById('addExistingPlayerSelect');
        if (sel && sel.value) {
          const draftSeason = ensureDraftMonth(adminMonthKey);
          if (!draftSeason.players.some((p) => p.id === sel.value)) {
            const known = collectAllKnownPlayers().find((p) => p.id === sel.value);
            draftSeason.players.push(ENGINE.createEmptyPlayerRecord(sel.value, known ? known.customMeta : null));
            renderAdminBody();
            showToast(`تمت إضافة ${known ? known.name : sel.value} إلى ${ENGINE.getMonthLabelAr(adminMonthKey)}.`);
          }
        }
        return;
      }

      // إضافة لاعب جديد بالاسم للشهر الحالي
      if (e.target.closest('#addCustomPlayerBtn')) {
        const nameInput = document.getElementById('newPlayerNameInput');
        const roleInput = document.getElementById('newPlayerRoleInput');
        const colorInput = document.getElementById('newPlayerColorInput');
        const name = nameInput ? nameInput.value.trim() : '';
        if (!name) {
          showToast('يرجى كتابة اسم اللاعب أولًا.');
          return;
        }
        const archetype = (roleInput && roleInput.value.trim()) || 'عضو الفريق';
        const color = (colorInput && colorInput.value) || '#06b6d4';
        const slug = 'player_' + Date.now().toString(36);
        const draftSeason = ensureDraftMonth(adminMonthKey);
        draftSeason.players.push(ENGINE.createEmptyPlayerRecord(slug, {
          name,
          shortName: name.split(/\s+/)[0] || name,
          archetype,
          bio: 'عضو جديد في تشكيلة الدوري لهذا الشهر.',
          color
        }));
        renderAdminBody();
        showToast(`تمت إضافة ${name} إلى تشكيلة ${ENGINE.getMonthLabelAr(adminMonthKey)}.`);
        return;
      }

      // حفظ مسودة الشهر
      if (e.target.closest('#saveDraftBtn')) {
        const draftSeason = ensureDraftMonth(adminMonthKey);
        if (SUPA.isConfigured && SUPA.savePrivateDraft) {
          SUPA.savePrivateDraft(adminMonthKey, draftSeason)
            .then(() => {
              saveStore(STORAGE_KEYS.draft, draftStore);
              updateAdminStatusBar();
              showToast(`تم حفظ مسودة ${ENGINE.getMonthLabelAr(adminMonthKey)} بنجاح.`);
            })
            .catch((err) => showToast(err.message || 'تعذّر حفظ المسودة.'));
        } else {
          saveStore(STORAGE_KEYS.draft, draftStore);
          updateAdminStatusBar();
          showToast(`تم حفظ مسودة ${ENGINE.getMonthLabelAr(adminMonthKey)} (لم تُنشر للعامة بعد).`);
        }
        return;
      }

      // نشر الشهر في لوحة الصدارة العامة (بعد تنقية الحقول الخاصة)
      if (e.target.closest('#publishDraftBtn')) {
        const draftSeason = ensureDraftMonth(adminMonthKey);
        const hasAnyScores = draftSeason.players.some(
          (p) => Object.values(p.weeks).some((w) => Array.isArray(w)) || p.successfulRenewals > 0 || p.exceptionalApproved
        );
        draftSeason.status = hasAnyScores ? 'published' : (adminMonthKey >= '2027-01' ? 'upcoming' : 'awaiting');
        draftSeason.publishedAt = hasAnyScores ? new Date().toISOString() : null;
        const sanitizedPublic = ENGINE.sanitizeSeasonForPublic(draftSeason);

        const finishPublish = () => {
          saveStore(STORAGE_KEYS.draft, draftStore);
          publishedStore.months[adminMonthKey] = sanitizedPublic;
          saveStore(STORAGE_KEYS.published, publishedStore);

          activeMonthKey = adminMonthKey;
          const parsed = ENGINE.parseMonthKey(activeMonthKey);
          if (parsed) {
            calendarViewYear = parsed.year;
            if (parsed.year > extraMaxYear) extraMaxYear = parsed.year;
          }
          syncMonthToUrl(activeMonthKey);
          renderAll();
          updateAdminStatusBar();
          closeAdminModal();
          showToast(`تم نشر ${ENGINE.getMonthLabelAr(adminMonthKey)}! تحديث فوري للصدارة والألقاب.`);
        };

        if (SUPA.isConfigured && SUPA.publishMonth) {
          SUPA.publishMonth(adminMonthKey, draftSeason, sanitizedPublic)
            .then(finishPublish)
            .catch((err) => showToast(err.message || 'تعذّر نشر الشهر.'));
        } else {
          finishPublish();
        }
        return;
      }

      // استعادة البيانات الرسمية الأولية
      if (e.target.closest('#resetOctBtn')) {
        draftStore = ENGINE.createInitialStore();
        publishedStore = ENGINE.sanitizeStoreForPublic(draftStore);
        saveStore(STORAGE_KEYS.draft, draftStore);
        saveStore(STORAGE_KEYS.published, publishedStore);
        activeMonthKey = ENGINE.LAUNCH_MONTH;
        adminMonthKey = ENGINE.LAUNCH_MONTH;
        calendarViewYear = ENGINE.LAUNCH_YEAR;
        syncMonthToUrl(activeMonthKey);
        renderAll();
        renderAdminBody();
        showToast('تمت استعادة البيانات الرسمية (أكتوبر 2026 مكتمل + نوفمبر وديسمبر بانتظار البيانات).');
      }
    });

    // إرسال نموذج تسجيل دخول الأدمن (بدون أي كلمة مرور مخزنة في الكود)
    const loginForm = document.getElementById('adminLoginForm');
    if (loginForm) {
      loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const userInput = document.getElementById('adminUsernameInput');
        const passInput = document.getElementById('adminPasswordInput');
        const submitBtn = document.getElementById('adminLoginSubmitBtn');
        const errEl = document.getElementById('adminLoginError');

        const email = userInput ? userInput.value.trim() : '';
        const password = passInput ? passInput.value : '';

        if (!email || !password) {
          if (errEl) {
            errEl.textContent = 'يرجى إدخال البريد الإلكتروني وكلمة المرور للمتابعة.';
            errEl.style.display = 'block';
          }
          return;
        }

        if (errEl) errEl.style.display = 'none';
        if (submitBtn) submitBtn.disabled = true;

        try {
          if (!SUPA.isConfigured || !SUPA.signIn) {
            throw new Error('تعذّر تسجيل الدخول حاليًا. يرجى المحاولة لاحقًا.');
          }
          const res = await SUPA.signIn(email, password);
          let privMonths = null;
          try {
            privMonths = await SUPA.loadPrivateMonths();
          } catch (privErr) {
            if (SUPA.signOut) {
              try { await SUPA.signOut(); } catch (_err) { /* ignore */ }
            }
            adminSessionUser = null;
            throw privErr;
          }
          adminSessionUser = res.email;
          draftStore.months = {
            ...ENGINE.deepClone(publishedStore.months),
            ...draftStore.months,
            ...(privMonths || {})
          };
          saveStore(STORAGE_KEYS.draft, draftStore);

          if (passInput) {
            passInput.value = '';
            passInput.type = 'password';
          }
          const toggleBtn = document.getElementById('togglePasswordBtn');
          if (toggleBtn) toggleBtn.textContent = 'إظهار';

          syncAdminGateView();
          showToast('تم تسجيل الدخول بنجاح.');
        } catch (err) {
          if (errEl) {
            errEl.textContent = err.message || 'بيانات الدخول غير صحيحة.';
            errEl.style.display = 'block';
          }
        } finally {
          if (submitBtn) submitBtn.disabled = false;
        }
      });
    }

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeAdminModal();
      }
      if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('.standings-row')) {
        e.preventDefault();
        selectedPlayerId = e.target.getAttribute('data-select-player');
        profileCardMode = 'auto';
        renderAll();
        const section = document.getElementById('player-profile');
        if (section) section.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });

    document.addEventListener('change', (e) => {
      const t = e.target;

      if (t.id === 'adminMonthSelect') {
        adminMonthKey = t.value;
        ensureDraftMonth(adminMonthKey);
        renderAdminBody();
        return;
      }

      const draftSeason = ensureDraftMonth(adminMonthKey);

      if (t.matches('[data-toggle-week-eval]')) {
        const pid = t.getAttribute('data-toggle-week-eval');
        const player = draftSeason.players.find((p) => p.id === pid);
        if (player) {
          player.weeks[adminSelectedWeek] = t.checked ? [7, 7, 7, 7, 7, 7] : null;
          renderAdminBody();
        }
        return;
      }

      if (t.matches('[data-exceptional-toggle]')) {
        const pid = t.getAttribute('data-exceptional-toggle');
        const player = draftSeason.players.find((p) => p.id === pid);
        if (player) {
          player.exceptionalApproved = t.checked;
          updateAdminStatusBar();
        }
      }
    });

    document.addEventListener('input', (e) => {
      const t = e.target;
      const draftSeason = ensureDraftMonth(adminMonthKey);

      if (t.matches('[data-score-player]')) {
        const pid = t.getAttribute('data-score-player');
        const idx = Number(t.getAttribute('data-score-idx'));
        let val = Number(t.value);
        if (Number.isNaN(val)) val = 0;
        val = Math.max(0, Math.min(10, Math.round(val)));
        const player = draftSeason.players.find((p) => p.id === pid);
        if (player && Array.isArray(player.weeks[adminSelectedWeek])) {
          player.weeks[adminSelectedWeek][idx] = val;
          const sum = player.weeks[adminSelectedWeek].reduce((a, b) => a + Number(b || 0), 0);
          const sumEl = document.getElementById(`admin-sum-${pid}`);
          if (sumEl) sumEl.textContent = String(sum);
          updateAdminStatusBar();
        }
        return;
      }

      if (t.matches('[data-renewal-player]')) {
        const pid = t.getAttribute('data-renewal-player');
        const field = t.getAttribute('data-renewal-field');
        const val = Math.max(0, Math.round(Number(t.value) || 0));
        const player = draftSeason.players.find((p) => p.id === pid);
        if (player) {
          player[field] = val;
          renderAdminBody();
        }
        return;
      }

      if (t.matches('[data-private-note]')) {
        const pid = t.getAttribute('data-private-note');
        const player = draftSeason.players.find((p) => p.id === pid);
        if (player) player.privateNotes = t.value;
        return;
      }

      if (t.matches('[data-exceptional-summary]')) {
        const pid = t.getAttribute('data-exceptional-summary');
        const player = draftSeason.players.find((p) => p.id === pid);
        if (player) {
          player.exceptionalSummary = t.value;
          updateAdminStatusBar();
        }
      }
    });
  }

  async function hydrateFromSupabaseIfConfigured() {
    if (!SUPA.isConfigured) return;
    try {
      const pubMonths = await SUPA.loadPublicMonths();
      if (pubMonths && Object.keys(pubMonths).length > 0) {
        const baseMonths = ENGINE.sanitizeStoreForPublic(ENGINE.createInitialStore()).months;
        publishedStore.months = { ...baseMonths, ...pubMonths };
        saveStore(STORAGE_KEYS.published, publishedStore);
        if (!new URLSearchParams(window.location.search).get('month')) {
          activeMonthKey = ENGINE.getLatestPublishedMonthKey(publishedStore);
        }
        const parsed = ENGINE.parseMonthKey(activeMonthKey);
        if (parsed) {
          calendarViewYear = parsed.year;
          if (parsed.year > extraMaxYear) extraMaxYear = parsed.year;
        }
        renderAll();
      }
      const session = await SUPA.getSession();
      if (session && session.user && session.user.email) {
        try {
          const privMonths = await SUPA.loadPrivateMonths();
          adminSessionUser = session.user.email;
          draftStore.months = {
            ...ENGINE.deepClone(publishedStore.months),
            ...draftStore.months,
            ...(privMonths || {})
          };
          saveStore(STORAGE_KEYS.draft, draftStore);
          syncAdminGateView();
        } catch (_privErr) {
          adminSessionUser = null;
          syncAdminGateView();
        }
      }
    } catch (_err) {
      // في حالة انقطاع الشبكة يعمل الموقع بالبيانات المحملة بسلاسة
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    attachEvents();
    renderAll();
    hydrateFromSupabaseIfConfigured();
  });
})();
