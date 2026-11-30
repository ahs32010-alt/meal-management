/**
 * ترتيب الستيكرات حسب الأنظمة الغذائية — دوال نقيّة مختبَرة في tests/ld-diet-order.test.ts.
 *
 * الترتيب المحفوظ قد يحوي أنظمة غير موجودة في القائمة الحالية (من التبويب الآخر
 * أو من أمر تشغيل سابق)، وقد تظهر أنظمة جديدة لم تُرتَّب بعد — تذهب للآخر أبجدياً.
 */

import { STICKER_FLAGS } from '@/lib/sticker-flags';

export const NO_DIET = '';

/** الترتيب الفعلي للأنظمة الموجودة: المحفوظ أولاً، ثم الجديد بترتيبه الوارد. */
export function effectiveDietOrder(dietTypes: string[], saved: string[]): string[] {
  const present = new Set(dietTypes);
  const head = saved.filter(d => present.has(d));
  const seen = new Set(head);
  return [...head, ...dietTypes.filter(d => !seen.has(d))];
}

/**
 * تحريك نظام خطوة لأعلى/لأسفل ضمن الترتيب الفعلي، مع الإبقاء على الأنظمة المحفوظة
 * غير الموجودة حالياً في آخر القائمة حتى لا يضيع ترتيبها.
 */
export function moveDiet(dietTypes: string[], saved: string[], diet: string, delta: -1 | 1): string[] {
  const order = effectiveDietOrder(dietTypes, saved);
  const i = order.indexOf(diet);
  const j = i + delta;
  if (i < 0 || j < 0 || j >= order.length) return saved;
  [order[i], order[j]] = [order[j], order[i]];
  const inOrder = new Set(order);
  return [...order, ...saved.filter(d => !inOrder.has(d))];
}

/**
 * فرز ثابت حسب ترتيب الأنظمة — داخل النظام الواحد يبقى الترتيب الأصلي كما هو،
 * ومن ليس له نظام غذائي يأتي في الآخر.
 */
export function sortByDietOrder<T>(items: T[], getDiet: (item: T) => string, order: string[]): T[] {
  const rank = new Map(order.map((d, i) => [d, i]));
  const rankOf = (item: T) => {
    const d = getDiet(item);
    return d === NO_DIET ? Infinity : rank.get(d) ?? order.length;
  };
  return items
    .map((item, i) => ({ item, i, r: rankOf(item) }))
    .sort((a, b) => (a.r === b.r ? a.i - b.i : a.r - b.r))
    .map(x => x.item);
}

/**
 * نقل نظام إلى موضع محدد (سحب وإفلات، أو «للأعلى/للأسفل» مباشرة) — مع
 * الإبقاء على الأنظمة المحفوظة غير الموجودة حالياً في آخر القائمة.
 */
export function moveDietTo(dietTypes: string[], saved: string[], diet: string, toIndex: number): string[] {
  const order = effectiveDietOrder(dietTypes, saved);
  const i = order.indexOf(diet);
  if (i < 0) return saved;
  const j = Math.max(0, Math.min(order.length - 1, toIndex));
  if (i === j) return saved;
  order.splice(i, 1);
  order.splice(j, 0, diet);
  const inOrder = new Set(order);
  return [...order, ...saved.filter(d => !inOrder.has(d))];
}

// ── ستيكر بأكثر من لون ───────────────────────────────────────────────────────
// قيمة اللون المحفوظة قد تكون عدة ألوان مفصولة بفاصلة («#aaa,#bbb») — نفس العمود
// النصي بلا ترقية. كل لون شريط أفقي متساوٍ: الأول فوق، والأخير تحت.

export const MAX_STICKER_COLORS = 4;

export function splitColors(value?: string | null): string[] {
  return (value ?? '').split(',').map(c => c.trim()).filter(Boolean);
}

export function joinColors(colors: string[]): string | null {
  const list = colors.map(c => c.trim()).filter(Boolean).slice(0, MAX_STICKER_COLORS);
  return list.length ? list.join(',') : null;
}

/** قيمة CSS للخلفية: لون واحد كما هو، وأكثر = أشرطة أفقية بحدود حادة */
export function colorsBackground(value?: string | null, fallback = '#ffffff'): string {
  const list = splitColors(value);
  if (list.length === 0) return fallback;
  if (list.length === 1) return list[0];
  const step = 100 / list.length;
  const stops = list.map((c, i) => `${c} ${+(i * step).toFixed(3)}% ${+((i + 1) * step).toFixed(3)}%`);
  return `linear-gradient(to bottom, ${stops.join(', ')})`;
}

/** لون الشريط عند نسبة ارتفاع (0 = أعلى الستيكر، 1 = أسفله) — لملف Word */
export function colorAt(value: string | null | undefined, fraction: number): string | undefined {
  const list = splitColors(value);
  if (list.length === 0) return undefined;
  const i = Math.min(list.length - 1, Math.max(0, Math.floor(fraction * list.length)));
  return list[i];
}

/** مفتاح لون الستيكر: لون نظامه الغذائي (بحروف صغيرة)، أو NO_DIET للأبيض */
export function stickerColorKey(diet: string, dietColors: Record<string, string>): string {
  const c = diet ? dietColors[diet] : undefined;
  return c ? c.toLowerCase() : NO_DIET;
}

/**
 * الألوان المستخدمة فعلاً مع عدد ستيكراتها والأنظمة التي تحملها — لقائمة
 * «إخفاء لون». الأبيض (بلا لون) مفتاحه NO_DIET ويأتي أولاً.
 */
export function colorsInUse<T>(
  items: T[],
  getDiet: (item: T) => string,
  dietColors: Record<string, string>,
): { key: string; count: number; diets: string[] }[] {
  const map = new Map<string, { count: number; diets: Set<string> }>();
  for (const it of items) {
    const diet = getDiet(it);
    const key = stickerColorKey(diet, dietColors);
    const e = map.get(key) ?? { count: 0, diets: new Set<string>() };
    e.count++;
    if (diet) e.diets.add(diet);
    map.set(key, e);
  }
  return [...map.entries()]
    .map(([key, e]) => ({ key, count: e.count, diets: [...e.diets] }))
    .sort((a, b) => (a.key === NO_DIET ? -1 : b.key === NO_DIET ? 1 : b.count - a.count));
}

// ── مراتب الفرز الثابتة (طلب التشغيل) ─────────────────────────────────────────
// ١ كل الأنظمة الغذائية ← ٢ الكاربوهيدرات (رمز Ⓡ) ← ٣ وجبات غداء وعشاء مخصصة.
// «الوجبات المخصصة» أقوى من Ⓡ: صاحبها في الآخر حتى لو كان كاربوهيدرات.

export const NORMAL_DIET = 'نظام غذائي عادي';

export const TIER_LABELS = ['الأنظمة الغذائية', 'الكاربوهيدرات Ⓡ', 'وجبات غداء وعشاء مخصصة'] as const;
export type StickerTier = 0 | 1 | 2;

export interface TierInput {
  diet_type?: string;
  code?: string | null;
  villa?: string | null;
  low_carb?: boolean;
  no_fish?: boolean;
  no_pasta?: boolean;
  no_sandwich?: boolean;
  custom_ld_meals?: boolean;
}

// ── الفرز بعدد خيارات الستيكر (داخل كل نظام، ولكل قسم إعداده) ────────────────
/** بدون / الأكثر خيارات أولاً / الأقل خيارات أولاً */
export type OptionsSort = 'none' | 'most' | 'least';
export type TierOptionsSort = [OptionsSort, OptionsSort, OptionsSort];
export const DEFAULT_TIER_OPTIONS_SORT: TierOptionsSort = ['none', 'none', 'none'];
export const OPTIONS_SORT_LABELS: Record<OptionsSort, string> = {
  none: 'بدون', most: 'الأكثر خيارات أولاً', least: 'الأقل خيارات أولاً',
};

/** عدد خيارات ستيكر الغداء والعشاء المؤشَّرة للمستفيد (نفس الرموز المطبوعة على الستيكر) */
export function stickerOptionCount(b: TierInput): number {
  return STICKER_FLAGS.reduce((n, f) => n + (b[f.key] ? 1 : 0), 0);
}

export function stickerTier(b: TierInput): StickerTier {
  if (b.custom_ld_meals) return 2;
  // الكاربوهيدرات = خيار «قليل الكاربوهيدرات» (يُطبع Ⓡ على الستيكر) فقط، لا اسم النظام
  if (b.low_carb) return 1;
  return 0;
}

// ── ترتيب الأنظمة داخل كل مرتبة ──────────────────────────────────────────────
// الترتيب المحفوظ مفاتيحه «مرتبة|نظام» — نفس النظام قد يظهر في أكثر من مرتبة
// (عادي بلا Ⓡ، عادي بـⓇ، عادي بوجبات مخصصة) ولكل مرتبة ترتيبها المستقل.

export const tierKey = (tier: StickerTier, diet: string) => `${tier}|${diet}`;
const dietOfKey = (key: string) => key.slice(key.indexOf('|') + 1);

/** الترتيب الافتراضي: النظام العادي أولاً، ثم أبجدياً. */
export function defaultDietOrder(diets: string[]): string[] {
  return [...diets].sort((a, b) =>
    a === NORMAL_DIET ? -1 : b === NORMAL_DIET ? 1 : a.localeCompare(b, 'ar'));
}

/**
 * الأنظمة الموجودة في كل مرتبة (٣ مجموعات) بالترتيب الفعلي مع عدد ستيكراتها —
 * هي نفسها ما تعرضه لوحة الترتيب وما يُفرز به، فلا يختلفان أبداً.
 * من ليس له نظام لا يظهر هنا، ويأتي آخر مرتبته.
 */
export function tierDietGroups<T>(
  items: T[], getBen: (item: T) => TierInput, saved: string[],
): { diet: string; count: number }[][] {
  const counts = [new Map<string, number>(), new Map<string, number>(), new Map<string, number>()];
  for (const it of items) {
    const b = getBen(it);
    const diet = b.diet_type?.trim() ?? NO_DIET;
    if (!diet) continue;
    const m = counts[stickerTier(b)];
    m.set(diet, (m.get(diet) ?? 0) + 1);
  }
  return counts.map((m, t) => {
    const keys = defaultDietOrder([...m.keys()]).map(d => tierKey(t as StickerTier, d));
    return effectiveDietOrder(keys, saved).map(k => ({ diet: dietOfKey(k), count: m.get(dietOfKey(k)) ?? 0 }));
  });
}

/** الترتيب داخل النظام الواحد: كما ورد، أو برقم الكود، أو برقم الفيلا */
export type WithinDietSort = 'default' | 'code' | 'villa';
export const WITHIN_DIET_SORT_LABELS: Record<WithinDietSort, string> = {
  default: 'الافتراضي', code: 'رقم الكود', villa: 'رقم الفيلا',
};

/** مقارنة رقمية طبيعية (2 قبل 10، و«A2» قبل «A10») — الفارغ في الآخر */
function compareNatural(a?: string | null, b?: string | null): number {
  const x = (a ?? '').trim(), y = (b ?? '').trim();
  if (!x || !y) return x ? -1 : y ? 1 : 0;
  return x.localeCompare(y, 'ar', { numeric: true, sensitivity: 'base' });
}

/** فرز بالمرتبة أولاً، ثم بترتيب الأنظمة داخل المرتبة، ثم (الكود/الفيلا أو) الترتيب الأصلي. */
export function sortByTierAndDiet<T>(
  items: T[], getBen: (item: T) => TierInput, saved: string[], within: WithinDietSort = 'default',
  optionsSort: TierOptionsSort = DEFAULT_TIER_OPTIONS_SORT,
): T[] {
  const rank = new Map<string, number>();
  tierDietGroups(items, getBen, saved).forEach((g, t) =>
    g.forEach((x, i) => rank.set(tierKey(t as StickerTier, x.diet), i)));
  return items
    .map((item, i) => {
      const b = getBen(item);
      const t = stickerTier(b);
      const diet = b.diet_type?.trim() ?? NO_DIET;
      return { item, b, i, t, r: diet ? rank.get(tierKey(t, diet)) ?? Infinity : Infinity, o: stickerOptionCount(b) };
    })
    .sort((a, b) =>
      a.t - b.t || a.r - b.r
      // نفس القسم ونفس النظام ← عدد الخيارات حسب إعداد القسم
      || (optionsSort[a.t] === 'most' ? b.o - a.o : optionsSort[a.t] === 'least' ? a.o - b.o : 0)
      || (within === 'code' ? compareNatural(a.b.code, b.b.code)
        : within === 'villa' ? compareNatural(a.b.villa, b.b.villa) || compareNatural(a.b.code, b.b.code)
        : 0)
      || a.i - b.i)
    .map(x => x.item);
}
