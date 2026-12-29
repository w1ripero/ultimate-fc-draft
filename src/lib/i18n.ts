export type Lang = 'en' | 'fa';

const en = {
  home: 'Home', draft: 'Draft', builder: 'Squad Builder', players: 'Players',
  compare: 'Compare', simulator: 'Simulator', challenges: 'Challenges',
  history: 'History', settings: 'Settings',
  startDraft: 'Start Draft', resumeDraft: 'Resume Draft', randomChallenge: 'Random Challenge',
  draftHistory: 'Draft History', draftStats: 'Your Draft Stats', edition: 'Edition',
  database: 'Player Database', playersCount: 'players', rating: 'Rating', chemistry: 'Chemistry',
  formation: 'Formation', difficulty: 'Difficulty', seed: 'Seed', pickPlayer: 'Pick a player',
  bench: 'Bench', reserves: 'Reserves', captain: 'Captain', results: 'Draft Results',
  search: 'Search players…', save: 'Save', share: 'Share', copyLink: 'Copy link',
  copySummary: 'Copy summary', bestPlayer: 'Best Player', strongestLine: 'Strongest Line',
  completedIn: 'Completed in', settingsData: 'Settings & Data', language: 'Language',
  noData: 'No player data found yet. The database files (public/data) have not landed — check Settings to import your own players.',
  chemNote: 'Chemistry is a documented approximation of the modern FC system, not the official EA formula. No manager bonus (no manager data).',
  simNote: 'Entertainment model only — not the EA match engine and not real probabilities.',
  heroSub: 'Draft a dream XI from real FC player data. Five choices per slot, real chemistry, your call.',
  viewAll: 'View all', clear: 'Clear', remove: 'Remove', close: 'Close',
} as const;

export type I18nKey = keyof typeof en;

const fa: Record<I18nKey, string> = {
  home: 'خانه', draft: 'درفت', builder: 'تیم‌سازی', players: 'بازیکنان',
  compare: 'مقایسه', simulator: 'شبیه‌ساز مسابقه', challenges: 'چالش‌ها',
  history: 'تاریخچه', settings: 'تنظیمات',
  startDraft: 'شروع درفت', resumeDraft: 'ادامه درفت', randomChallenge: 'چالش تصادفی',
  draftHistory: 'تاریخچه درفت', draftStats: 'آمار درفت شما', edition: 'نسخه بازی',
  database: 'پایگاه داده بازیکنان', playersCount: 'بازیکن', rating: 'امتیاز تیم', chemistry: 'شیمی تیم',
  formation: 'ترکیب', difficulty: 'سطح دشواری', seed: 'بذر تصادفی', pickPlayer: 'یک بازیکن انتخاب کن',
  bench: 'نیمکت', reserves: 'ذخیره‌ها', captain: 'کاپیتان', results: 'نتیجه درفت',
  search: 'جستجوی بازیکن…', save: 'ذخیره', share: 'اشتراک‌گذاری', copyLink: 'کپی لینک',
  copySummary: 'کپی خلاصه', bestPlayer: 'بهترین بازیکن', strongestLine: 'قوی‌ترین خط',
  completedIn: 'زمان تکمیل', settingsData: 'تنظیمات و داده', language: 'زبان',
  noData: 'هنوز داده‌ای پیدا نشد. فایل‌های پایگاه داده آماده نشده‌اند — از تنظیمات بازیکن وارد کن.',
  chemNote: 'شیمی تیم تقریب مستند از سیستم مدرن FC است، نه فرمول رسمی EA. بدون امتیاز مربی (داده مربی وجود ندارد).',
  simNote: 'فقط مدل سرگرمی است — موتور مسابقه EA یا احتمال واقعی نیست.',
  heroSub: 'از داده واقعی بازیکنان FC تیم رویایی بساز. برای هر پست پنج انتخاب، شیمی واقعی، تصمیم با توست.',
  viewAll: 'مشاهده همه', clear: 'پاک کردن', remove: 'حذف', close: 'بستن',
};

export const dict: Record<Lang, Record<I18nKey, string>> = { en, fa };
export const t = (lang: Lang, key: I18nKey): string => dict[lang][key] ?? en[key] ?? key;
