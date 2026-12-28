/**
 * دوري الميديا بايرز | Premier League Media Buyers — فريق كنوز
 * محرك المواسم الشهرية (بدءًا من 10/2026 شهر الإطلاق) + الأصول المعتمدة من هادي
 *
 * ملاحظة معمارية للمرحلة الثانية (GitHub Pages + Supabase):
 * - الدالة sanitizeStoreForPublic() تفصل تمامًا الحقول الخاصة بهادي (privateNotes)
 *   عن جميع الشهور قبل النشر إلى لوحة الصدارة العامة.
 * - يمكن تبديل وضع رقصة الفايكينج من أنيميشن CSS/JS إلى ملفات الفيديو الحقيقية لاحقًا
 *   عبر تفعيل MEDIA_CONFIG.USE_VIDEO_DANCE = true ووضع الملفات في assets/videos/ دون تغيير التصميم.
 */

window.KONOUZ_ENGINE = (function () {
  'use strict';

  const LAUNCH_MONTH = '2026-10';
  const LAUNCH_YEAR = 2026;
  const LAUNCH_MONTH_NUM = 10;

  // إعدادات وسائط رقصة الفايكينج (تسمح بالتبديل للفيديو الحقيقي لاحقًا بدون تغيير التصميم)
  const MEDIA_CONFIG = {
    USE_VIDEO_DANCE: false,
    VIDEO_DIR: 'assets/videos'
  };

  const ARABIC_MONTHS = [
    'يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو',
    'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'
  ];

  const CRITERIA = [
    { key: 'com', code: 'COM', label: 'الالتزام بالمواعيد', shortLabel: 'الالتزام' },
    { key: 'res', code: 'RES', label: 'تحمل المسؤولية', shortLabel: 'المسؤولية' },
    { key: 'eff', code: 'EFF', label: 'السعي والاجتهاد', shortLabel: 'السعي' },
    { key: 'han', code: 'HAN', label: 'الهندلة والتعاملات', shortLabel: 'الهندلة' },
    { key: 'dev', code: 'DEV', label: 'التطوير الذاتي', shortLabel: 'التطوير' },
    { key: 'team', code: 'TEAM', label: 'روح الفريق والتعاون', shortLabel: 'الفريق' }
  ];

  const WEEKS = [
    { id: 'w1', label: 'الأسبوع 1', shortLabel: 'أ1' },
    { id: 'w2', label: 'الأسبوع 2', shortLabel: 'أ2' },
    { id: 'w3', label: 'الأسبوع 3', shortLabel: 'أ3' },
    { id: 'w4', label: 'الأسبوع 4', shortLabel: 'أ4' }
  ];

  const RENEWAL_POINTS_EACH = 10;
  const GOLDEN_BOOT_MIN_RATE = 0.75; // 75% على الأقل من المستحقين

  // الشخصيات الخمس المعتمدة والمقفلة من هادي (أصول رسمية دائمة + أوصاف مهنية للأداء والدور فقط)
  const CHARACTER_ROSTER = {
    magdy: {
      id: 'magdy',
      name: 'محمد مجدي',
      shortName: 'مجدي',
      position: 'MB',
      archetype: 'الكابتن',
      enArchetype: 'THE CAPTAIN',
      bio: 'قائد الفريق ونجم تحمل المسؤولية، حضوره ثابت في الجولات الصعبة وبيعرف يلم الفريق وقت الضغط.',
      celebrationDesc: 'الكابتن · قائد الفريق ونجم تحمل المسؤولية',
      sizeClass: 'size-magdy',
      color: '#2563EB',
      colorLight: '#93C5FD',
      colorDeep: '#1E3A8A',
      glowRgba: 'rgba(37, 99, 235, 0.44)',
      cardBasePath: 'assets/cards/magdy-base.webp',
      cardWeekPath: 'assets/cards/magdy-week.webp',
      cardChampionPath: 'assets/cards/magdy-champion.webp',
      avatarBasePath: 'assets/avatars/magdy-base.webp',
      avatarChampionPath: 'assets/avatars/magdy-champion.webp',
      celebrationPath: 'assets/celebrations/magdy-dance-transparent.webp'
    },
    mona: {
      id: 'mona',
      name: 'منى',
      shortName: 'منى',
      position: 'MB',
      archetype: 'المحاربة',
      enArchetype: 'THE WARRIOR',
      bio: 'الأعلى التزامًا بالمواعيد، ثابتة في مستواها وبتقفل مهامها من غير ما حد يفكرها.',
      celebrationDesc: 'المحاربة · الأعلى التزامًا بالمواعيد',
      sizeClass: 'size-mona',
      color: '#EC4899',
      colorLight: '#F9A8D4',
      colorDeep: '#BE185D',
      secondaryColor: '#F5B731',
      glowRgba: 'rgba(236, 72, 153, 0.44)',
      cardBasePath: 'assets/cards/mona-base.webp',
      cardWeekPath: 'assets/cards/mona-week.webp',
      cardChampionPath: 'assets/cards/mona-champion.webp',
      avatarBasePath: 'assets/avatars/mona-base.webp',
      avatarChampionPath: 'assets/avatars/mona-champion.webp',
      celebrationPath: 'assets/celebrations/mona-dance-transparent.webp'
    },
    ali: {
      id: 'ali',
      name: 'علي محمد',
      shortName: 'علي',
      position: 'MB',
      archetype: 'الرامي',
      enArchetype: 'THE ARCHER',
      bio: 'دقيق في الهندلة والتعامل مع العملاء، وأعلى واحد في التطوير الذاتي على مستوى الفريق.',
      celebrationDesc: 'الرامي · دقيق في الهندلة والتطوير الذاتي',
      sizeClass: 'size-ali',
      color: '#10B981',
      colorLight: '#6EE7B7',
      colorDeep: '#047857',
      glowRgba: 'rgba(16, 185, 129, 0.4)',
      cardBasePath: 'assets/cards/ali-base.webp',
      cardWeekPath: 'assets/cards/ali-week.webp',
      cardChampionPath: 'assets/cards/ali-champion.webp',
      avatarBasePath: 'assets/avatars/ali-base.webp',
      avatarChampionPath: 'assets/avatars/ali-champion.webp',
      celebrationPath: 'assets/celebrations/ali-dance-transparent.webp'
    },
    omar: {
      id: 'omar',
      name: 'عمر سليمان',
      shortName: 'عمر',
      position: 'MB',
      archetype: 'الرمح',
      enArchetype: 'THE SPEAR',
      bio: 'سريع وحاسم في التنفيذ، طاقته عالية وبيضغط لقدام في كل جولة.',
      celebrationDesc: 'الرمح · سريع وحاسم في التنفيذ',
      sizeClass: 'size-omar',
      color: '#8B5CF6',
      colorLight: '#C4B5FD',
      colorDeep: '#6D28D9',
      glowRgba: 'rgba(139, 92, 246, 0.42)',
      cardBasePath: 'assets/cards/omar-base.webp',
      cardWeekPath: 'assets/cards/omar-week.webp',
      cardChampionPath: 'assets/cards/omar-champion.webp',
      avatarBasePath: 'assets/avatars/omar-base.webp',
      avatarChampionPath: 'assets/avatars/omar-champion.webp',
      celebrationPath: 'assets/celebrations/omar-dance-transparent.webp'
    },
    mostafa: {
      id: 'mostafa',
      name: 'مصطفى',
      shortName: 'مصطفى',
      position: 'MB',
      archetype: 'الصاعد العبقري',
      enArchetype: 'THE ROOKIE',
      bio: 'وجه جديد في الدوري بعقلية مختلفة، لسه بيبني خبرته وبيجهز لأول موسم كامل له مع الفريق، والمتوقع منه كتير.',
      celebrationDesc: 'الصاعد العبقري · وجه جديد بعقلية مختلفة',
      sizeClass: 'size-mostafa',
      color: '#F97316',
      colorLight: '#FDBA74',
      colorDeep: '#C2410C',
      glowRgba: 'rgba(249, 115, 22, 0.42)',
      cardBasePath: 'assets/cards/mostafa-base.webp',
      cardWeekPath: 'assets/cards/mostafa-week.webp',
      cardChampionPath: 'assets/cards/mostafa-champion.webp',
      avatarBasePath: 'assets/avatars/mostafa-base.webp',
      avatarChampionPath: 'assets/avatars/mostafa-champion.webp',
      celebrationPath: 'assets/celebrations/mostafa-dance-transparent.webp'
    }
  };

  const PLAYER_ORDER = ['magdy', 'mona', 'ali', 'omar', 'mostafa'];

  function parseMonthKey(monthKey) {
    const match = /^(\d{4})-(\d{2})$/.exec(String(monthKey || ''));
    if (!match) return null;
    const year = Number(match[1]);
    const month = Number(match[2]);
    if (month < 1 || month > 12) return null;
    return { year, month };
  }

  function formatMonthKey(year, month) {
    return `${year}-${String(month).padStart(2, '0')}`;
  }

  function isValidLeagueMonth(monthKey) {
    const p = parseMonthKey(monthKey);
    if (!p) return false;
    if (p.year < LAUNCH_YEAR) return false;
    if (p.year === LAUNCH_YEAR && p.month < LAUNCH_MONTH_NUM) return false;
    return true;
  }

  function getMonthLabelAr(monthKey) {
    const p = parseMonthKey(monthKey);
    if (!p) return monthKey;
    return `${ARABIC_MONTHS[p.month - 1]} ${p.year}`;
  }

  function getMonthShortAr(monthKey) {
    const p = parseMonthKey(monthKey);
    if (!p) return monthKey;
    return ARABIC_MONTHS[p.month - 1];
  }

  function getAdjacentMonthKey(monthKey, delta) {
    const p = parseMonthKey(monthKey);
    if (!p) return LAUNCH_MONTH;
    let total = p.year * 12 + (p.month - 1) + delta;
    const minTotal = LAUNCH_YEAR * 12 + (LAUNCH_MONTH_NUM - 1);
    if (total < minTotal) total = minTotal;
    const ny = Math.floor(total / 12);
    const nm = (total % 12) + 1;
    return formatMonthKey(ny, nm);
  }

  function createEmptyMonthSeason(monthKey, status) {
    const label = getMonthLabelAr(monthKey);
    const defaultStatus = status || (monthKey >= '2027-01' ? 'upcoming' : 'awaiting');
    return {
      monthKey,
      seasonTitle: monthKey === LAUNCH_MONTH ? `${label} · شهر الإطلاق` : `موسم ${label}`,
      isLaunchMonth: monthKey === LAUNCH_MONTH,
      status: defaultStatus, // 'published' | 'awaiting' | 'upcoming'
      publishedAt: null,
      players: PLAYER_ORDER.map((id) => ({
        id,
        weeks: { w1: null, w2: null, w3: null, w4: null },
        clientsCount: 0,
        eligibleRenewals: 0,
        successfulRenewals: 0,
        exceptionalApproved: false,
        exceptionalSummary: '',
        privateNotes: ''
      }))
    };
  }

  function createOctober2026Season() {
    return {
      monthKey: '2026-10',
      seasonTitle: 'أكتوبر 2026 · شهر الإطلاق',
      isLaunchMonth: true,
      status: 'published',
      publishedAt: '2026-10-31T20:00:00Z',
      players: [
        {
          id: 'magdy',
          // أ1 غير مُقيَّم، أ2 [6,9,7,7,2,7]=38، أ3 [7,9,8,7,5,7]=43، أ4 [8,10,9,8,7,6]=48
          weeks: {
            w1: null,
            w2: [6, 9, 7, 7, 2, 7],
            w3: [7, 9, 8, 7, 5, 7],
            w4: [8, 10, 9, 8, 7, 6]
          },
          clientsCount: 13,
          eligibleRenewals: 5,
          successfulRenewals: 0,
          exceptionalApproved: false,
          exceptionalSummary: '',
          privateNotes: ''
        },
        {
          id: 'mona',
          // أ1 غير مُقيَّم، أ2 [9,7,7,7,2,8]=40، أ3 [8,7,8,7,5,7]=42، أ4 [10,7,9,8,7,6]=47
          weeks: {
            w1: null,
            w2: [9, 7, 7, 7, 2, 8],
            w3: [8, 7, 8, 7, 5, 7],
            w4: [10, 7, 9, 8, 7, 6]
          },
          clientsCount: 13,
          eligibleRenewals: 5,
          successfulRenewals: 0,
          exceptionalApproved: false,
          exceptionalSummary: '',
          privateNotes: ''
        },
        {
          id: 'ali',
          // أ1 غير مُقيَّم، أ2 [6,6,7,8,4,6]=37، أ3 [7,7,8,7,5,8]=42، أ4 [6,7,9,8,8,6]=44
          weeks: {
            w1: null,
            w2: [6, 6, 7, 8, 4, 6],
            w3: [7, 7, 8, 7, 5, 8],
            w4: [6, 7, 9, 8, 8, 6]
          },
          clientsCount: 4,
          eligibleRenewals: 0,
          successfulRenewals: 0,
          exceptionalApproved: false,
          exceptionalSummary: '',
          privateNotes: ''
        },
        {
          id: 'omar',
          // أ1 غير مُقيَّم، أ2 [6,5,7,7,2,7]=34، أ3 [7,7,8,7,5,8]=42، أ4 [9,7,9,8,7,6]=46
          weeks: {
            w1: null,
            w2: [6, 5, 7, 7, 2, 7],
            w3: [7, 7, 8, 7, 5, 8],
            w4: [9, 7, 9, 8, 7, 6]
          },
          clientsCount: 7,
          eligibleRenewals: 2,
          successfulRenewals: 0,
          exceptionalApproved: false,
          exceptionalSummary: '',
          privateNotes: ''
        },
        {
          id: 'mostafa',
          // لا درجات مسجلة ولا عملاء في أكتوبر
          weeks: { w1: null, w2: null, w3: null, w4: null },
          clientsCount: 0,
          eligibleRenewals: 0,
          successfulRenewals: 0,
          exceptionalApproved: false,
          exceptionalSummary: '',
          privateNotes: ''
        }
      ]
    };
  }

  /**
   * إنشاء قاعدة المواسم الأولية:
   * - 2026-10: مكتمل ومنشور (بيانات أكتوبر 2026 الرسمية)
   * - 2026-11 و 2026-12: بانتظار البيانات (بدون أرقام مخترعة)
   * - 2027-01 وما بعده: قادم (يُنشأ تلقائيًا عند العرض أو فتحه في الأدمن)
   */
  function createInitialStore() {
    return {
      teamName: 'فريق كنوز',
      launchMonth: LAUNCH_MONTH,
      months: {
        '2026-10': createOctober2026Season(),
        '2026-11': createEmptyMonthSeason('2026-11', 'awaiting'),
        '2026-12': createEmptyMonthSeason('2026-12', 'awaiting')
      }
    };
  }

  function deepClone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function sanitizeSeasonForPublic(seasonData) {
    const clean = deepClone(seasonData);
    clean.players = clean.players.map((p) => {
      const { privateNotes, ...publicFields } = p;
      return publicFields;
    });
    return clean;
  }

  function sanitizeStoreForPublic(store) {
    const clean = deepClone(store);
    Object.keys(clean.months || {}).forEach((mk) => {
      clean.months[mk] = sanitizeSeasonForPublic(clean.months[mk]);
    });
    return clean;
  }

  function getOrCreateMonth(store, monthKey) {
    if (store.months && store.months[monthKey]) {
      return store.months[monthKey];
    }
    return createEmptyMonthSeason(monthKey, monthKey >= '2027-01' ? 'upcoming' : 'awaiting');
  }

  function seasonHasRecordedData(season) {
    if (!season || !Array.isArray(season.players)) return false;
    return season.players.some((p) => {
      if (!p) return false;
      const hasWeeks = p.weeks && Object.values(p.weeks).some((w) => Array.isArray(w) && w.length > 0);
      return Boolean(hasWeeks || Number(p.successfulRenewals) > 0 || p.exceptionalApproved);
    });
  }

  function getLatestPublishedMonthKey(store) {
    const publishedKeys = Object.keys(store.months || {})
      .filter((k) => {
        const m = store.months[k];
        return m && (m.status === 'published' || seasonHasRecordedData(m));
      })
      .sort();
    return publishedKeys.length > 0 ? publishedKeys[publishedKeys.length - 1] : LAUNCH_MONTH;
  }

  function getSeasonStatusMeta(season) {
    if (season && (season.status === 'published' || seasonHasRecordedData(season))) {
      return { code: 'published', label: 'مكتمل ومنشور', shortLabel: 'مكتمل' };
    }
    if (season && season.status === 'awaiting') {
      return { code: 'awaiting', label: 'بانتظار البيانات', shortLabel: 'بانتظار البيانات' };
    }
    return { code: 'upcoming', label: 'موسم قادم', shortLabel: 'قادم' };
  }

  function buildFallbackSvgDataUri(name, color, isCard) {
    const initial = String(name || '؟').trim().charAt(0) || '؟';
    const safeColor = /^#[0-9a-fA-F]{6}$/.test(color || '') ? color : '#00E5FF';
    const svg = isCard
      ? `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 624"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#2b0c42"/><stop offset="100%" stop-color="#12041d"/></linearGradient></defs><rect width="360" height="624" fill="url(#g)"/><rect x="16" y="16" width="328" height="592" rx="22" fill="none" stroke="${safeColor}" stroke-width="4" stroke-opacity="0.75"/><circle cx="180" cy="245" r="88" fill="${safeColor}" fill-opacity="0.16" stroke="${safeColor}" stroke-width="3"/><text x="180" y="274" text-anchor="middle" fill="#ffffff" font-family="Cairo,sans-serif" font-size="84" font-weight="900">${initial}</text><rect x="44" y="492" width="272" height="58" rx="14" fill="#f5b731" fill-opacity="0.2" stroke="#f5b731" stroke-width="2"/><text x="180" y="530" text-anchor="middle" fill="#ffe58f" font-family="Cairo,sans-serif" font-size="28" font-weight="900">${String(name || '').replace(/[<>&"']/g, '')}</text></svg>`
      : `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><rect width="200" height="200" rx="28" fill="#1e0830"/><circle cx="100" cy="100" r="72" fill="${safeColor}" fill-opacity="0.2" stroke="${safeColor}" stroke-width="4"/><text x="100" y="124" text-anchor="middle" fill="#ffffff" font-family="Cairo,sans-serif" font-size="78" font-weight="900">${initial}</text></svg>`;
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }

  function resolvePlayerMeta(raw) {
    if (CHARACTER_ROSTER[raw.id]) {
      return CHARACTER_ROSTER[raw.id];
    }
    const c = raw.customMeta || {};
    const name = (c.name || raw.id || 'لاعب جديد').trim();
    const color = c.color || '#06B6D4';
    return {
      id: raw.id,
      name,
      shortName: c.shortName || name.split(/\s+/)[0] || name,
      position: 'MB',
      archetype: (c.archetype || 'عضو الفريق').trim(),
      enArchetype: 'MEDIA BUYER',
      bio: (c.bio || 'عضو جديد في تشكيلة الدوري لهذا الشهر.').trim(),
      celebrationDesc: (c.archetype || 'عضو الفريق').trim(),
      sizeClass: 'size-magdy',
      color,
      colorLight: c.colorLight || '#A5F3FC',
      colorDeep: c.colorDeep || '#0E7490',
      glowRgba: c.glowRgba || 'rgba(6, 182, 212, 0.38)',
      isCustomPlayer: true
    };
  }

  function resolvePlayerMedia(raw, meta, mediaOverrides) {
    if (meta.isCustomPlayer) {
      const cardFallback = buildFallbackSvgDataUri(meta.name, meta.color, true);
      const avFallback = buildFallbackSvgDataUri(meta.name, meta.color, false);
      return {
        cardBaseSrc: cardFallback,
        cardWeekSrc: cardFallback,
        cardChampionSrc: cardFallback,
        avatarBaseSrc: avFallback,
        avatarChampionSrc: avFallback,
        celebrationSrc: avFallback
      };
    }
    const playerId = raw.id;
    const cardsOv = mediaOverrides && mediaOverrides.cards && mediaOverrides.cards[playerId];
    const avatarsOv = mediaOverrides && mediaOverrides.avatars && mediaOverrides.avatars[playerId];
    const celOv = mediaOverrides && mediaOverrides.celebrations && mediaOverrides.celebrations[playerId];
    return {
      cardBaseSrc: (cardsOv && cardsOv.base) || meta.cardBasePath,
      cardWeekSrc: (cardsOv && cardsOv.week) || meta.cardWeekPath,
      cardChampionSrc: (cardsOv && cardsOv.champion) || meta.cardChampionPath,
      avatarBaseSrc: (avatarsOv && avatarsOv.base) || meta.avatarBasePath,
      avatarChampionSrc: (avatarsOv && avatarsOv.champion) || meta.avatarChampionPath,
      celebrationSrc: celOv || meta.celebrationPath
    };
  }

  function createEmptyPlayerRecord(id, customMeta) {
    const rec = {
      id,
      weeks: { w1: null, w2: null, w3: null, w4: null },
      clientsCount: 0,
      eligibleRenewals: 0,
      successfulRenewals: 0,
      exceptionalApproved: false,
      exceptionalSummary: '',
      privateNotes: ''
    };
    if (customMeta) {
      rec.customMeta = customMeta;
    }
    return rec;
  }

  /**
   * حساب جميع المؤشرات والترتيب والألقاب ونجوم الجولات لشهر محدد من البيانات الفعلية فقط
   */
  function computeLeagueState(seasonData, mediaOverrides) {
    const statusMeta = getSeasonStatusMeta(seasonData);
    const playersComputed = (seasonData.players || []).map((raw) => {
      const meta = resolvePlayerMeta(raw);
      const media = resolvePlayerMedia(raw, meta, mediaOverrides);

      const weekTotals = {};
      const evaluatedWeekIds = [];
      let totalWeeklyEval = 0;
      const criterionSums = [0, 0, 0, 0, 0, 0];

      WEEKS.forEach((w) => {
        const scores = raw.weeks[w.id];
        if (Array.isArray(scores) && scores.length === 6) {
          const sum = scores.reduce((acc, v) => acc + Number(v || 0), 0);
          weekTotals[w.id] = sum;
          evaluatedWeekIds.push(w.id);
          totalWeeklyEval += sum;
          scores.forEach((v, idx) => {
            criterionSums[idx] += Number(v || 0);
          });
        } else {
          weekTotals[w.id] = null;
        }
      });

      const evaluatedWeeksCount = evaluatedWeekIds.length;
      const maxPossibleEval = evaluatedWeeksCount * 60;
      const evalPercentage = evaluatedWeeksCount > 0 ? (totalWeeklyEval / maxPossibleEval) * 100 : null;
      const overallRating = evalPercentage !== null ? Math.round(evalPercentage) : null;
      const avgPerWeek = evaluatedWeeksCount > 0 ? totalWeeklyEval / evaluatedWeeksCount : null;

      const criteriaStats = CRITERIA.map((c, idx) => {
        const sum = criterionSums[idx];
        const avg10 = evaluatedWeeksCount > 0 ? sum / evaluatedWeeksCount : null;
        const pct = evaluatedWeeksCount > 0 ? Math.round((sum / (evaluatedWeeksCount * 10)) * 100) : null;
        const weeklyValues = WEEKS.map((w) => {
          const arr = raw.weeks[w.id];
          return Array.isArray(arr) ? Number(arr[idx]) : null;
        });
        return { ...c, sum, avg10, pct, weeklyValues };
      });

      let strongestCriteria = [];
      let weakestCriteria = [];
      if (evaluatedWeeksCount > 0) {
        const maxPct = Math.max(...criteriaStats.map((s) => s.pct));
        const minPct = Math.min(...criteriaStats.map((s) => s.pct));
        strongestCriteria = criteriaStats.filter((s) => s.pct === maxPct);
        weakestCriteria = criteriaStats.filter((s) => s.pct === minPct);
      }

      let progressionDelta = null;
      if (evaluatedWeekIds.length >= 2) {
        progressionDelta = weekTotals[evaluatedWeekIds[evaluatedWeekIds.length - 1]] - weekTotals[evaluatedWeekIds[0]];
      }

      const clientsCount = Math.max(0, Number(raw.clientsCount || 0));
      const eligibleRenewals = Math.max(0, Number(raw.eligibleRenewals || 0));
      const successfulRenewals = Math.max(0, Number(raw.successfulRenewals || 0));
      const renewalBonus = successfulRenewals * RENEWAL_POINTS_EACH;
      const renewalRate = eligibleRenewals > 0 ? successfulRenewals / eligibleRenewals : null;
      const qualifiesGoldenBoot =
        eligibleRenewals > 0 && successfulRenewals > 0 && renewalRate >= GOLDEN_BOOT_MIN_RATE;
      const minRenewalsNeededFor75 =
        eligibleRenewals > 0 ? Math.ceil(eligibleRenewals * GOLDEN_BOOT_MIN_RATE) : 0;
      const remainingFor75 = Math.max(0, minRenewalsNeededFor75 - successfulRenewals);

      const leaguePoints = totalWeeklyEval + renewalBonus;

      return {
        ...meta,
        ...media,
        cardSrc: media.cardBaseSrc,
        avatarSrc: media.avatarBaseSrc,
        raw,
        weeks: raw.weeks,
        weekTotals,
        evaluatedWeekIds,
        evaluatedWeeksCount,
        maxPossibleEval,
        totalWeeklyEval,
        evalPercentage,
        overallRating,
        avgPerWeek,
        criteriaStats,
        strongestCriteria,
        weakestCriteria,
        progressionDelta,
        clientsCount,
        eligibleRenewals,
        successfulRenewals,
        renewalBonus,
        renewalRate,
        qualifiesGoldenBoot,
        minRenewalsNeededFor75,
        remainingFor75,
        exceptionalApproved: Boolean(raw.exceptionalApproved),
        exceptionalSummary: (raw.exceptionalSummary || '').trim(),
        leaguePoints,
        isStarOfMonth: false,
        titles: []
      };
    });

    const hasAnyScoredPlayer = playersComputed.some((p) => p.evaluatedWeeksCount > 0 || p.leaguePoints > 0);

    // 1. نجم الشهر: أعلى مجموع تقييم أسبوعي (> 0)
    const maxEvalScore = playersComputed.length > 0
      ? Math.max(...playersComputed.map((p) => p.totalWeeklyEval))
      : 0;
    const starWinners = maxEvalScore > 0
      ? playersComputed.filter((p) => p.totalWeeklyEval === maxEvalScore)
      : [];

    // 2. هداف الشهر: أكبر عدد تجديدات ناجحة بشرط تحقيق ≥ 75% من المستحقين
    const goldenBootQualifiers = playersComputed.filter((p) => p.qualifiesGoldenBoot);
    const maxQualifyingRenewals = goldenBootQualifiers.length > 0
      ? Math.max(...goldenBootQualifiers.map((p) => p.successfulRenewals))
      : 0;
    const scorerWinners = maxQualifyingRenewals > 0
      ? goldenBootQualifiers.filter((p) => p.successfulRenewals === maxQualifyingRenewals)
      : [];

    // 3. سوبر ستار: نجم + هداف
    const starIds = new Set(starWinners.map((p) => p.id));
    const scorerIds = new Set(scorerWinners.map((p) => p.id));
    const superstarWinners = playersComputed.filter((p) => starIds.has(p.id) && scorerIds.has(p.id));
    const superstarIds = new Set(superstarWinners.map((p) => p.id));

    // 4. أسطورة: نتيجة استثنائية معتمدة
    const legendWinners = playersComputed.filter((p) => p.exceptionalApproved);
    const legendIds = new Set(legendWinners.map((p) => p.id));

    // 5. البابا: سوبر ستار + أسطورة
    const babaWinners = playersComputed.filter((p) => superstarIds.has(p.id) && legendIds.has(p.id));
    const babaIds = new Set(babaWinners.map((p) => p.id));

    playersComputed.forEach((p) => {
      p.isStarOfMonth = starIds.has(p.id);
      if (babaIds.has(p.id)) p.titles.push({ id: 'baba', label: 'البابا', tier: 'mythic' });
      if (superstarIds.has(p.id)) p.titles.push({ id: 'superstar', label: 'سوبر ستار', tier: 'gold' });
      if (legendIds.has(p.id)) p.titles.push({ id: 'legend', label: 'أسطورة', tier: 'legend' });
      if (starIds.has(p.id)) p.titles.push({ id: 'star', label: 'نجم الشهر', tier: 'gold' });
      if (scorerIds.has(p.id)) p.titles.push({ id: 'scorer', label: 'هداف الشهر', tier: 'cyan' });
    });

    const standings = [...playersComputed].sort((a, b) => {
      if (b.leaguePoints !== a.leaguePoints) return b.leaguePoints - a.leaguePoints;
      if (b.totalWeeklyEval !== a.totalWeeklyEval) return b.totalWeeklyEval - a.totalWeeklyEval;
      if (b.successfulRenewals !== a.successfulRenewals) return b.successfulRenewals - a.successfulRenewals;
      const ia = PLAYER_ORDER.indexOf(a.id);
      const ib = PLAYER_ORDER.indexOf(b.id);
      if (ia !== -1 && ib !== -1) return ia - ib;
      if (ia !== -1) return -1;
      if (ib !== -1) return 1;
      return a.name.localeCompare(b.name, 'ar');
    });

    let currentRank = 1;
    standings.forEach((player, idx) => {
      if (idx > 0 && player.leaguePoints < standings[idx - 1].leaguePoints) {
        currentRank = idx + 1;
      }
      player.rank = hasAnyScoredPlayer ? currentRank : null;
    });

    const rankCounts = {};
    standings.forEach((p) => {
      if (p.rank !== null) rankCounts[p.rank] = (rankCounts[p.rank] || 0) + 1;
    });
    const topPoints = hasAnyScoredPlayer ? standings[0].leaguePoints : 0;

    standings.forEach((p) => {
      p.isTiedRank = p.rank !== null && rankCounts[p.rank] > 1 && p.leaguePoints > 0;
      p.isChampion = topPoints > 0 && p.rank === 1;
      p.useStarEdition = p.isChampion || p.isStarOfMonth;
      p.cardSrc = p.useStarEdition ? p.cardChampionSrc : p.cardBaseSrc;
      p.avatarSrc = p.useStarEdition ? p.avatarChampionSrc : p.avatarBaseSrc;
    });

    const weeklyStars = WEEKS.map((w) => {
      const scored = playersComputed
        .filter((p) => p.weekTotals[w.id] !== null)
        .map((p) => ({ player: p, score: p.weekTotals[w.id] }));

      if (scored.length === 0) {
        return { ...w, evaluated: false, topScore: null, winners: [] };
      }
      const topScore = Math.max(...scored.map((s) => s.score));
      const winners = scored.filter((s) => s.score === topScore).map((s) => s.player);
      return { ...w, evaluated: true, topScore, winners };
    });

    // حساب عدد مرات فوز كل لاعب بلقب نجم الأسبوع خلال الشهر لتفعيل كارت نجم الأسبوع تلقائيًا
    playersComputed.forEach((p) => { p.weeklyStarWinsCount = 0; });
    weeklyStars.forEach((w) => {
      w.winners.forEach((winner) => {
        winner.weeklyStarWinsCount += 1;
      });
    });
    standings.forEach((p) => {
      p.useWeekEdition = !p.useStarEdition && p.weeklyStarWinsCount > 0;
      p.cardSrc = p.useStarEdition
        ? p.cardChampionSrc
        : (p.useWeekEdition ? p.cardWeekSrc : p.cardBaseSrc);
    });

    const evaluatedRounds = weeklyStars.filter((w) => w.evaluated);
    const highestWeekOverall = evaluatedRounds.length > 0
      ? evaluatedRounds.reduce((best, cur) => (cur.topScore > best.topScore ? cur : best))
      : null;

    const totalTeamRenewals = playersComputed.reduce((acc, p) => acc + p.successfulRenewals, 0);
    const totalTeamEligible = playersComputed.reduce((acc, p) => acc + p.eligibleRenewals, 0);
    const totalTeamClients = playersComputed.reduce((acc, p) => acc + p.clientsCount, 0);

    const trophies = [
      {
        id: 'star',
        name: 'نجم الشهر',
        enName: 'PLAYER OF THE MONTH',
        condition: 'أعلى مجموع تقييم أسبوعي خلال الشهر (التعادل يُمنح لجميع المتصدرين).',
        winners: starWinners,
        metricText: starWinners.length > 0 ? `${maxEvalScore} نقطة تقييم` : 'لم تُسجَّل درجات في هذا الشهر'
      },
      {
        id: 'scorer',
        name: 'هداف الشهر',
        enName: 'GOLDEN BOOT',
        condition: 'أكبر عدد تجديدات ناجحة بشرط تحقيق 75% على الأقل من العملاء المستحقين.',
        winners: scorerWinners,
        metricText: scorerWinners.length > 0
          ? `${maxQualifyingRenewals} تجديدات ناجحة`
          : (hasAnyScoredPlayer ? `0 من ${totalTeamEligible} مستحق` : 'بانتظار بيانات الشهر')
      },
      {
        id: 'superstar',
        name: 'سوبر ستار',
        enName: 'SUPERSTAR',
        condition: 'الجمع بين لقبي «نجم الشهر» و«هداف الشهر» في الشهر نفسه.',
        winners: superstarWinners,
        metricText: superstarWinners.length > 0 ? 'تتويج مزدوج' : 'يتطلب الجمع بين النجم والهداف'
      },
      {
        id: 'legend',
        name: 'أسطورة',
        enName: 'LEGENDS HALL',
        condition: 'تحقيق نتيجة استثنائية فارقة ومعتمدة من إدارة الدوري.',
        winners: legendWinners,
        metricText: legendWinners.length > 0
          ? legendWinners.map((w) => w.exceptionalSummary || 'نتيجة استثنائية معتمدة').join(' · ')
          : 'لا توجد نتيجة استثنائية معتمدة'
      },
      {
        id: 'baba',
        name: 'البابا',
        enName: 'THE ULTIMATE ICON',
        condition: 'أعلى تكريم في دوري كنوز: الجمع بين لقبي «سوبر ستار» و«أسطورة».',
        winners: babaWinners,
        metricText: babaWinners.length > 0 ? 'التتويج الأعظم' : 'سوبر ستار + أسطورة'
      }
    ];

    return {
      monthKey: seasonData.monthKey,
      monthLabel: getMonthLabelAr(seasonData.monthKey),
      seasonTitle: seasonData.seasonTitle || `موسم ${getMonthLabelAr(seasonData.monthKey)}`,
      isLaunchMonth: seasonData.monthKey === LAUNCH_MONTH,
      status: seasonData.status,
      statusMeta,
      hasData: hasAnyScoredPlayer,
      publishedAt: seasonData.publishedAt,
      standings,
      playersById: Object.fromEntries(playersComputed.map((p) => [p.id, p])),
      champions: standings.filter((p) => p.isChampion),
      weeklyStars,
      evaluatedRoundsCount: evaluatedRounds.length,
      highestWeekOverall,
      trophies,
      summary: {
        topPoints,
        totalTeamRenewals,
        totalTeamEligible,
        totalTeamClients
      }
    };
  }

  /**
   * بناء تاريخ اللاعب وألقابه عبر جميع الشهور المنشورة
   */
  function computePlayerHistory(store, playerId, mediaOverrides) {
    const keys = Object.keys(store.months || {})
      .filter((k) => store.months[k] && store.months[k].status === 'published')
      .sort();

    const entries = [];
    const titleCounts = {};

    keys.forEach((mk) => {
      const st = computeLeagueState(store.months[mk], mediaOverrides);
      const p = st.playersById[playerId];
      if (!p) return;
      p.titles.forEach((t) => {
        titleCounts[t.id] = (titleCounts[t.id] || 0) + 1;
      });
      entries.push({
        monthKey: mk,
        monthLabel: st.monthLabel,
        isLaunchMonth: st.isLaunchMonth,
        rank: p.rank,
        isTiedRank: p.isTiedRank,
        isChampion: p.isChampion,
        leaguePoints: p.leaguePoints,
        totalWeeklyEval: p.totalWeeklyEval,
        successfulRenewals: p.successfulRenewals,
        overallRating: p.overallRating,
        evaluatedWeeksCount: p.evaluatedWeeksCount,
        titles: p.titles
      });
    });

    return {
      entries,
      totalPublishedMonths: entries.length,
      championshipsCount: entries.filter((e) => e.isChampion).length,
      totalCareerPoints: entries.reduce((acc, e) => acc + e.leaguePoints, 0),
      titleCounts
    };
  }

  /**
   * قائمة شهور سنة معينة للكاليندر (تبدأ في 2026 من شهر 10 فقط لأنه شهر الإطلاق)
   */
  function getCalendarYearMonths(store, year, mediaOverrides) {
    const startMonth = year === LAUNCH_YEAR ? LAUNCH_MONTH_NUM : 1;
    const months = [];
    for (let m = startMonth; m <= 12; m++) {
      const mk = formatMonthKey(year, m);
      const rawSeason = getOrCreateMonth(store, mk);
      const computed = computeLeagueState(rawSeason, mediaOverrides);
      months.push({
        monthKey: mk,
        year,
        month: m,
        monthName: ARABIC_MONTHS[m - 1],
        fullLabel: getMonthLabelAr(mk),
        isLaunchMonth: mk === LAUNCH_MONTH,
        status: computed.status,
        statusMeta: computed.statusMeta,
        champions: computed.champions,
        topPoints: computed.summary.topPoints,
        hasData: computed.hasData
      });
    }
    return months;
  }

  return {
    LAUNCH_MONTH,
    LAUNCH_YEAR,
    MEDIA_CONFIG,
    ARABIC_MONTHS,
    CRITERIA,
    WEEKS,
    PLAYER_ORDER,
    RENEWAL_POINTS_EACH,
    GOLDEN_BOOT_MIN_RATE,
    CHARACTER_ROSTER,
    parseMonthKey,
    formatMonthKey,
    isValidLeagueMonth,
    getMonthLabelAr,
    getMonthShortAr,
    getAdjacentMonthKey,
    createEmptyMonthSeason,
    createOctober2026Season,
    createInitialStore,
    deepClone,
    sanitizeSeasonForPublic,
    sanitizeStoreForPublic,
    getOrCreateMonth,
    seasonHasRecordedData,
    getLatestPublishedMonthKey,
    getSeasonStatusMeta,
    resolvePlayerMeta,
    createEmptyPlayerRecord,
    computeLeagueState,
    computePlayerHistory,
    getCalendarYearMonths
  };
})();
