import { CORE_ANIMALS } from '../core/storage.js';

export const ACHIEVEMENT_BADGES = Object.freeze([
  {
    id: 'first_star',
    title: 'Bintang Pertama',
    desc: 'Menyelesaikan ronde pertama.',
    condition: (stats) => stats.totalRoundsCompleted >= 1,
  },
  {
    id: 'collector_3',
    title: 'Sahabat Hewan',
    desc: 'Mengumpulkan 3 hewan.',
    condition: (stats) => stats.collectedCount >= 3,
  },
  {
    id: 'collector_all',
    title: 'Penjelajah Sejati',
    desc: 'Mengumpulkan semua 8 hewan inti.',
    condition: (stats) => stats.collectedCount >= CORE_ANIMALS.length,
  },
  {
    id: 'star_master_12',
    title: 'Cahaya Bintang',
    desc: 'Mengumpulkan minimal 12 bintang.',
    condition: (stats) => stats.totalStars >= 12,
  },
  {
    id: 'coin_saver_50',
    title: 'Penabung Cilik',
    desc: 'Mengumpulkan minimal 50 koin.',
    condition: (stats) => stats.totalCoins >= 50,
  },
]);

export class RewardSystem {
  calculateRoundReward({ starsEarned = 1, mistakes = 0, isFirstClear = false }) {
    const stars = Math.max(1, Math.min(3, Number(starsEarned) || 1));
    // Reward tidak berlebihan: dasar 5 koin/bintang + bonus kecil ronde pertama (maks 25 koin)
    const baseCoins = stars * 5;
    const firstClearBonus = isFirstClear ? 5 : 0;
    const accuracyBonus = mistakes === 0 ? 5 : 0;
    const coins = Math.min(25, baseCoins + firstClearBonus + accuracyBonus);

    return { stars, coins };
  }

  evaluateBadges(stats) {
    const unlocked = new Set(stats.badges || []);
    const newlyUnlocked = [];

    for (const badge of ACHIEVEMENT_BADGES) {
      if (!unlocked.has(badge.id) && badge.condition(stats)) {
        unlocked.add(badge.id);
        newlyUnlocked.push(badge.id);
      }
    }

    return {
      badges: [...unlocked],
      newlyUnlocked,
    };
  }
}
