import { CORE_ANIMALS } from '../core/storage.js';
import { RewardSystem, ACHIEVEMENT_BADGES } from './reward.js';

const GAME_REWARD_ANIMALS = Object.freeze({
  matching: 'cat',
  counting: 'duck',
  guessing: 'lion',
  memory: 'elephant',
});

export class ProgressSystem {
  constructor(storage, rewardSystem = new RewardSystem()) {
    this.storage = storage;
    this.rewardSystem = rewardSystem;
    this.reloadFromStorage();
  }

  reloadFromStorage() {
    this.settings = this.storage.loadSettings();
    const rawProgress = this.storage.loadProgress();
    this.progress = {
      games: rawProgress.games,
      coins: Number(rawProgress.coins) || 0,
      badges: Array.isArray(rawProgress.badges) ? [...new Set(rawProgress.badges)] : [],
      totalRoundsCompleted: Number(rawProgress.totalRoundsCompleted) || 0,
    };
    this.collection = this.storage.loadCollection();
  }

  persist() {
    this.storage.saveProgress(this.progress);
    this.storage.saveCollection(this.collection);
  }

  getUnlockedLevel(gameId) {
    return this.progress.games[gameId]?.unlockedLevel || 1;
  }

  getTotalStars() {
    let total = 0;
    for (const game of Object.values(this.progress.games)) {
      for (const stars of Object.values(game.bestStars || {})) {
        total += Number(stars) || 0;
      }
    }
    return total;
  }

  getTotalCoins() {
    return Number(this.progress.coins) || 0;
  }

  getCollectedCount() {
    return Object.values(this.collection.items).filter((i) => i.status === 'collected').length;
  }

  getBadgesStatus() {
    const owned = new Set(this.progress.badges || []);
    return ACHIEVEMENT_BADGES.map((badge) => ({
      ...badge,
      unlocked: owned.has(badge.id),
    }));
  }

  markAnimalDiscovered(animalId) {
    if (!this.collection.items[animalId]) return;
    if (this.collection.items[animalId].status !== 'collected') {
      this.collection.items[animalId] = { status: 'discovered' };
      this.persist();
    }
  }

  recordRoundResult(gameId, level, starsEarned, preferredAnimalId = null, mistakes = 0) {
    const game = this.progress.games[gameId];
    if (!game) return null;

    const isFirstClear = (game.roundsCompleted || 0) === 0;
    const reward = this.rewardSystem.calculateRoundReward({
      starsEarned,
      mistakes,
      isFirstClear,
    });

    // Best-score lock: salah jawab atau ulang ronde tidak menurunkan bintang terbaik
    const prevBest = Number(game.bestStars[level]) || 0;
    game.bestStars[level] = Math.max(prevBest, reward.stars);
    game.roundsCompleted = (game.roundsCompleted || 0) + 1;
    this.progress.totalRoundsCompleted = (this.progress.totalRoundsCompleted || 0) + 1;

    if (level < 3 && game.unlockedLevel < level + 1) {
      game.unlockedLevel = level + 1;
    }

    this.progress.coins = (Number(this.progress.coins) || 0) + reward.coins;

    const animalId = preferredAnimalId || GAME_REWARD_ANIMALS[gameId] || CORE_ANIMALS[0].id;
    // Koleksi yang sudah diperoleh tetap tersimpan
    if (this.collection.items[animalId]) {
      this.collection.items[animalId] = { status: 'collected' };
    }

    const badgeEval = this.rewardSystem.evaluateBadges({
      totalRoundsCompleted: this.progress.totalRoundsCompleted,
      collectedCount: this.getCollectedCount(),
      totalStars: this.getTotalStars(),
      totalCoins: this.progress.coins,
      badges: this.progress.badges,
    });
    this.progress.badges = badgeEval.badges;

    this.persist();

    return {
      animalId,
      starsEarned: reward.stars,
      coinsEarned: reward.coins,
      newlyUnlockedBadges: badgeEval.newlyUnlocked,
    };
  }

  updateSettings(partial) {
    this.settings = { ...this.settings, ...partial };
    this.storage.saveSettings(this.settings);
  }

  resetAll() {
    const fresh = this.storage.resetProgressAndCollection();
    this.progress = {
      games: fresh.progress.games,
      coins: 0,
      badges: [],
      totalRoundsCompleted: 0,
    };
    this.storage.saveProgress(this.progress);
    this.collection = fresh.collection;
  }
}
