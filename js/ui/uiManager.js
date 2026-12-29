import { CORE_ANIMALS } from '../core/storage.js';

const GAME_META = Object.freeze({
  matching: { title: 'Animal Matching', diff: 'easy' },
  counting: { title: 'Count the Animals', diff: 'medium' },
  guessing: { title: 'Guess the Animal', diff: 'hard' },
  memory: { title: 'Animal Memory', diff: 'easy' },
});

export class UIManager {
  constructor({ progressSystem, audioManager, onSelectLevel, onReplayAudio, onResetProgress }) {
    this.progressSystem = progressSystem;
    this.audioManager = audioManager;
    this.onSelectLevel = onSelectLevel;
    this.onReplayAudio = onReplayAudio;
    this.onResetProgress = onResetProgress;

    this.els = {
      stars: document.getElementById('hud-stars'),
      coins: document.getElementById('hud-coins'),
      collectionCount: document.getElementById('hud-collection'),
      audioBtn: document.getElementById('btn-audio-toggle'),
      levelHeading: document.getElementById('level-heading'),
      levelCards: document.getElementById('level-cards'),
      roundIndicator: document.getElementById('game-round-indicator'),
      stage: document.getElementById('game-stage'),
      feedback: document.getElementById('game-feedback'),
      rewardSummary: document.getElementById('reward-summary'),
      collectionGrid: document.getElementById('collection-grid'),
      progressSummary: document.getElementById('progress-summary'),
      badgesGrid: document.getElementById('badges-grid'),
    };
  }

  refreshHud() {
    if (this.els.stars) this.els.stars.textContent = String(this.progressSystem.getTotalStars());
    if (this.els.coins) this.els.coins.textContent = String(this.progressSystem.getTotalCoins());
    if (this.els.collectionCount) {
      this.els.collectionCount.textContent = `${this.progressSystem.getCollectedCount()}/${CORE_ANIMALS.length}`;
    }
    if (this.els.audioBtn) {
      const enabled = this.audioManager.enabled;
      this.els.audioBtn.textContent = enabled ? '🔊' : '🔇';
      this.els.audioBtn.setAttribute('aria-pressed', String(enabled));
    }
  }

  renderLevelSelect(gameId) {
    const meta = GAME_META[gameId] || { title: gameId };
    if (this.els.levelHeading) this.els.levelHeading.textContent = `Level – ${meta.title}`;
    if (!this.els.levelCards) return;

    const unlocked = this.progressSystem.getUnlockedLevel(gameId);
    const bestStars = this.progressSystem.progress.games[gameId]?.bestStars || {};
    this.els.levelCards.innerHTML = '';

    for (const lvl of [1, 2, 3]) {
      const isUnlocked = lvl <= unlocked;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `level-card ${isUnlocked ? '' : 'is-locked'}`;
      btn.disabled = !isUnlocked;
      btn.innerHTML = `
        <strong>Level ${lvl}</strong>
        <span>${'⭐'.repeat(bestStars[lvl] || 0) || 'Belum ada bintang'}</span>
        <small>${isUnlocked ? 'Siap dimainkan' : 'Terkunci'}</small>
      `;
      btn.addEventListener('click', () => this.onSelectLevel(gameId, lvl));
      this.els.levelCards.appendChild(btn);
    }
  }

  setRoundIndicator(current, total) {
    if (this.els.roundIndicator) {
      this.els.roundIndicator.textContent = `Ronde ${current}/${total}`;
    }
  }

  setFeedback(message, type = '') {
    if (!this.els.feedback) return;
    this.els.feedback.textContent = message || '';
    this.els.feedback.className = `feedback-banner ${type}`.trim();
  }

  renderRewardSummary(result) {
    if (!this.els.rewardSummary || !result) return;
    const animal = CORE_ANIMALS.find((a) => a.id === result.animalId) || CORE_ANIMALS[0];
    const badgesText = result.newlyUnlockedBadges.length
      ? `Lencana baru: ${result.newlyUnlockedBadges.join(', ')}`
      : 'Terus kumpulkan bintang & hewan!';
    this.els.rewardSummary.innerHTML = `
      <img src="${animal.img}" alt="${animal.en}" style="width:96px;height:96px;object-fit:contain" />
      <h3>Hewan Baru: ${animal.en} (${animal.idLabel})</h3>
      <p>Bintang: ${'⭐'.repeat(result.starsEarned)} (+${result.coinsEarned} Koin)</p>
      <p>${badgesText}</p>
    `;
  }

  renderCollection() {
    if (!this.els.collectionGrid) return;
    const items = this.progressSystem.collection.items;
    this.els.collectionGrid.innerHTML = '';

    for (const animal of CORE_ANIMALS) {
      const status = items[animal.id]?.status || 'locked';
      const card = document.createElement('div');
      card.className = `collection-card ${status === 'locked' ? 'is-locked' : ''}`;
      card.innerHTML = `
        <img src="${animal.img}" alt="${animal.en}" />
        <strong>${animal.en}</strong>
        <span>${animal.idLabel}</span>
        <small>${status === 'collected' ? 'Terkumpul' : status === 'discovered' ? 'Ditemukan' : 'Terkunci'}</small>
      `;
      this.els.collectionGrid.appendChild(card);
    }
  }

  renderProgress() {
    if (this.els.progressSummary) {
      this.els.progressSummary.innerHTML = `
        <p>Total Bintang: <strong>${this.progressSystem.getTotalStars()}</strong> |
        Total Koin: <strong>${this.progressSystem.getTotalCoins()}</strong> |
        Koleksi: <strong>${this.progressSystem.getCollectedCount()}/${CORE_ANIMALS.length}</strong> |
        Ronde Selesai: <strong>${this.progressSystem.progress.totalRoundsCompleted}</strong></p>
      `;
    }
    if (this.els.badgesGrid) {
      const badges = this.progressSystem.getBadgesStatus();
      this.els.badgesGrid.innerHTML = '';
      for (const b of badges) {
        const card = document.createElement('div');
        card.className = `badge-card ${b.unlocked ? '' : 'is-locked'}`;
        card.innerHTML = `
          <strong>${b.unlocked ? '🏅' : '🔒'} ${b.title}</strong>
          <small>${b.desc}</small>
        `;
        this.els.badgesGrid.appendChild(card);
      }
    }
  }
}
