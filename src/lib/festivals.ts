export interface FestivalEvent {
  id: string;
  name: string;
  emoji: string;
  badge: string;
  greeting: string;
  description: string;
  accentHex: string;
  bannerGradient: string;
  xpMultiplier: number;
  coinMultiplier: number;
  perks: string[];
  themeTag: 'festival' | 'seasonal' | 'weekend' | 'standard';
}

function getMonthDay(date: Date): { month: number; day: number; dayOfWeek: number } {
  return {
    month: date.getMonth() + 1,
    day: date.getDate(),
    dayOfWeek: date.getDay(),
  };
}

/**
 * Automatically detects the active festival, seasonal event, or weekend bonus
 * based purely on the user's current local date. No countdown timers.
 */
export function getActiveFestival(now: Date = new Date()): FestivalEvent {
  const { month, day, dayOfWeek } = getMonthDay(now);

  // New Year Celebration + 1 Full Week of 2x EXP (Dec 30 – Jan 7)
  if ((month === 12 && day >= 30) || (month === 1 && day <= 7)) {
    return {
      id: 'new-year',
      name: month === 1 ? 'New Year 2× EXP Week' : 'New Year Celebration',
      emoji: '🎆',
      badge: '2× EXP Week',
      greeting: month === 1 ? 'Happy New Year! 2× EXP Week (Jan 1–7)' : 'Countdown to 2× EXP Week!',
      description: '1 full week of 2× XP across every 3D race, game, lab experiment, and quiz.',
      accentHex: '#f59e0b',
      bannerGradient: 'from-amber-500/20 via-fuchsia-500/15 to-cyan-500/20',
      xpMultiplier: 2,
      coinMultiplier: 2,
      perks: ['2× EXP Week (Jan 1–7)', '2× Coins on wins', 'Champagne festive banner'],
      themeTag: 'festival',
    };
  }

  // Republic Day (Jan 24 – Jan 27)
  if (month === 1 && day >= 24 && day <= 27) {
    return {
      id: 'republic-day',
      name: 'Republic Day Edition',
      emoji: '🇮🇳',
      badge: 'National Event',
      greeting: 'Happy Republic Day!',
      description: 'Celebrating unity, knowledge, and innovation with boosted study and quiz rewards.',
      accentHex: '#f97316',
      bannerGradient: 'from-orange-500/20 via-white/10 to-emerald-500/20',
      xpMultiplier: 1.75,
      coinMultiplier: 1.75,
      perks: ['1.75x XP & Coins', 'Tricolor edition banner', 'Featured GK & Science challenges'],
      themeTag: 'festival',
    };
  }

  // Friendship & Kindness / Valentine's Week (Feb 10 – Feb 15)
  if (month === 2 && day >= 10 && day <= 15) {
    return {
      id: 'valentines',
      name: 'Kindness & Friendship Fest',
      emoji: '💖',
      badge: 'Festival Active',
      greeting: 'Share positivity & team up today!',
      description: 'Bonus rewards for multiplayer matches, co-op CraftXD builds, and squad quizzes.',
      accentHex: '#ec4899',
      bannerGradient: 'from-pink-500/20 via-rose-500/15 to-purple-500/20',
      xpMultiplier: 1.5,
      coinMultiplier: 1.5,
      perks: ['1.5x Multiplayer XP & Coins', 'Heart-glow festival theme', 'Squad invite celebration perks'],
      themeTag: 'festival',
    };
  }

  // Holi Festival of Colors (Mar 1 – Mar 31 window around spring festival; peak mid-March)
  if (month === 3 && day >= 10 && day <= 26) {
    return {
      id: 'holi',
      name: 'Holi Festival of Colors',
      emoji: '🎨',
      badge: 'Color Fest',
      greeting: 'Happy Holi — Play in Full Color!',
      description: 'Rainbow color bursts across the app with special chemistry color-reaction highlights.',
      accentHex: '#d946ef',
      bannerGradient: 'from-fuchsia-500/20 via-amber-400/15 to-cyan-500/20',
      xpMultiplier: 2,
      coinMultiplier: 1.75,
      perks: ['2x XP in Science Lab & Games', 'Vibrant rainbow accent mood', 'Free color-burst celebration'],
      themeTag: 'festival',
    };
  }

  // Earth Day (Apr 20 – Apr 24)
  if (month === 4 && day >= 20 && day <= 24) {
    return {
      id: 'earth-day',
      name: 'Earth Day Eco Event',
      emoji: '🌍',
      badge: 'Eco Event',
      greeting: 'Explore, Build & Protect Our Planet!',
      description: 'Highlight on biology, renewable energy lab reactions, and eco-building in CraftXD.',
      accentHex: '#10b981',
      bannerGradient: 'from-emerald-500/20 via-teal-500/15 to-sky-500/20',
      xpMultiplier: 1.5,
      coinMultiplier: 1.5,
      perks: ['1.5x Eco XP & Coins', 'Green theme highlights', 'Earth science lab showcase'],
      themeTag: 'festival',
    };
  }

  // Summer Festival / Solstice (Jun 18 – Jun 25)
  if (month === 6 && day >= 18 && day <= 25) {
    return {
      id: 'summer-solstice',
      name: 'Summer Arena Carnival',
      emoji: '☀️',
      badge: 'Seasonal Event',
      greeting: 'Bright Skies & High-Energy Battles!',
      description: 'Daily math sprints, interactive Science Lab experiments, and summer study bonuses.',
      accentHex: '#eab308',
      bannerGradient: 'from-amber-400/20 via-orange-500/15 to-sky-400/20',
      xpMultiplier: 1.5,
      coinMultiplier: 1.5,
      perks: ['1.5x Arena XP & Coins', 'Golden hour vibe', 'Open multiplayer rooms'],
      themeTag: 'seasonal',
    };
  }

  // Independence Day (Aug 12 – Aug 17)
  if (month === 8 && day >= 12 && day <= 17) {
    return {
      id: 'independence-day',
      name: 'Independence Day Festival',
      emoji: '🇮🇳',
      badge: 'National Event',
      greeting: 'Happy Independence Day!',
      description: 'Special celebration rewards across multiplayer quizzes, Science Lab, and Study Hub.',
      accentHex: '#f97316',
      bannerGradient: 'from-orange-500/20 via-slate-200/10 to-emerald-500/20',
      xpMultiplier: 2,
      coinMultiplier: 1.75,
      perks: ['2x XP on Quizzes & Arena', 'Tricolor banner mode', 'Special celebration badge glow'],
      themeTag: 'festival',
    };
  }

  // Back to School Boost (Sep 1 – Sep 10)
  if (month === 9 && day >= 1 && day <= 10) {
    return {
      id: 'back-to-school',
      name: 'Back to School Power Week',
      emoji: '📚',
      badge: 'Study Boost',
      greeting: 'Level Up Your Semester!',
      description: 'Extra focus tools in School Essentials and boosted rewards for Quiz Arena battles.',
      accentHex: '#3b82f6',
      bannerGradient: 'from-blue-500/20 via-indigo-500/15 to-cyan-500/20',
      xpMultiplier: 1.5,
      coinMultiplier: 1.5,
      perks: ['1.5x Study & Lab XP', 'Focus timer bonus mood', 'Fresh semester formula vault'],
      themeTag: 'seasonal',
    };
  }

  // Diwali Festival of Lights (Oct 18 – Nov 16 flexible festive window)
  if ((month === 10 && day >= 18) || (month === 11 && day <= 16)) {
    // Prioritize Halloween specifically Oct 29 – Nov 1
    if ((month === 10 && day >= 29) || (month === 11 && day === 1)) {
      return {
        id: 'halloween',
        name: 'Spooky Night Edition',
        emoji: '🎃',
        badge: 'Special Event',
        greeting: 'Enter the Haunted Arena!',
        description: 'Mysterious night vibes, glowing pumpkins, and eerie bonus rewards across all modes.',
        accentHex: '#a855f7',
        bannerGradient: 'from-orange-500/20 via-purple-600/20 to-slate-900/40',
        xpMultiplier: 2,
        coinMultiplier: 1.75,
        perks: ['2x XP in night matches', 'Spooky neon theme', 'Mystery lab glow reactions'],
        themeTag: 'festival',
      };
    }

    return {
      id: 'diwali',
      name: 'Diwali Festival of Lights',
      emoji: '🪔',
      badge: 'Grand Festival',
      greeting: 'Happy Diwali — Shine Bright!',
      description: 'Warm golden lights, sparkler lab effects, and festive bonus coins on every activity.',
      accentHex: '#f59e0b',
      bannerGradient: 'from-amber-500/25 via-orange-500/15 to-rose-500/20',
      xpMultiplier: 2,
      coinMultiplier: 2,
      perks: ['2x XP & 2x Coins everywhere', 'Diya golden lighting theme', 'Festive fireworks celebration'],
      themeTag: 'festival',
    };
  }

  // Christmas & Winter Wonderland (Dec 20 – Dec 29)
  if (month === 12 && day >= 20 && day <= 29) {
    return {
      id: 'christmas',
      name: 'Winter Holiday Festival',
      emoji: '🎄',
      badge: 'Holiday Event',
      greeting: 'Happy Holidays & Merry Christmas!',
      description: 'Festive winter joy with 2x XP/coins, snow-tinted flair, and multiplayer holiday battles.',
      accentHex: '#ef4444',
      bannerGradient: 'from-red-500/20 via-emerald-500/15 to-sky-400/20',
      xpMultiplier: 2,
      coinMultiplier: 2,
      perks: ['2x XP & 2x Coins', 'Winter holiday theme', 'Festive multiplayer celebration'],
      themeTag: 'festival',
    };
  }

  // Winter Solstice / Chill Week (Dec 1 – Dec 19)
  if (month === 12 && day < 20) {
    return {
      id: 'winter-season',
      name: 'Winter Arena Season',
      emoji: '❄️',
      badge: 'Season Live',
      greeting: 'Crisp Winter Battles Are Live!',
      description: 'Frosty accents and boosted multiplayer room bonuses all winter.',
      accentHex: '#38bdf8',
      bannerGradient: 'from-sky-500/20 via-indigo-500/15 to-cyan-400/20',
      xpMultiplier: 1.25,
      coinMultiplier: 1.25,
      perks: ['1.25x XP & Coins', 'Ice-blue seasonal banner', '20-player rooms active'],
      themeTag: 'seasonal',
    };
  }

  // Weekend Power Bonus (Saturday & Sunday)
  if (dayOfWeek === 0 || dayOfWeek === 6) {
    return {
      id: 'weekend-boost',
      name: 'Weekend Power Boost',
      emoji: '⚡',
      badge: 'Weekend Live',
      greeting: 'Weekend Bonus Mode Active!',
      description: 'Join Live Quiz Arena matches, strategy classics, and Science Lab challenges for bonus rewards.',
      accentHex: '#06b6d4',
      bannerGradient: 'from-cyan-500/20 via-blue-500/15 to-violet-500/20',
      xpMultiplier: 1.5,
      coinMultiplier: 1.5,
      perks: ['1.5x Weekend XP & Coins', 'Full 20-player squads', 'Bonus streak multipliers'],
      themeTag: 'weekend',
    };
  }

  // Standard Live Event
  return {
    id: 'daily-live',
    name: 'All-Star Arena Season',
    emoji: '🏆',
    badge: 'Live Event',
    greeting: 'Ready to Build, Battle & Learn?',
    description: 'Live Quiz Arena, interactive 3D Science Lab, and educational brain games ready to play.',
    accentHex: '#6366f1',
    bannerGradient: 'from-indigo-500/15 via-cyan-500/10 to-purple-500/15',
    xpMultiplier: 1,
    coinMultiplier: 1,
    perks: ['20-player multiplayer quiz rooms', 'Full 3D Science Lab', 'Educational games unlocked'],
    themeTag: 'standard',
  };
}
