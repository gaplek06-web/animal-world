import { storage } from './core/storage.js';
import { Router } from './core/router.js';
import { AudioManager } from './core/audio.js';
import { RewardSystem } from './systems/reward.js';
import { ProgressSystem } from './systems/progress.js';
import { UIManager } from './ui/uiManager.js';
import { GameEngine } from './games/engine.js';
import { sanitizeQuestionBank } from '../data/validateQuestions.js';

const SCREEN_IDS = [
  'screen-menu',
  'screen-level',
  'screen-game',
  'screen-reward',
  'screen-collection',
  'screen-progress',
];

async function loadQuestionBank() {
  try {
    const res = await fetch('./data/questions.json', { cache: 'no-store' });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const json = await res.json();
    return sanitizeQuestionBank(json, {});
  } catch {
    return { matching: [], counting: [], guessing: [], memory: [] };
  }
}

async function bootstrap() {
  const audioManager = new AudioManager(storage);
  const rewardSystem = new RewardSystem();
  const progressSystem = new ProgressSystem(storage, rewardSystem);
  const bank = await loadQuestionBank();

  let activeSessionMeta = { gameId: 'matching', level: 1 };
  let router;
  let engine;

  const uiManager = new UIManager({
    progressSystem,
    audioManager,
    onSelectLevel: (gameId, level) => {
      activeSessionMeta = { gameId, level };
      router.navigate('screen-game');
      engine.startSession(gameId, level);
    },
    onReplayAudio: () => engine.replayAudio(),
    onResetProgress: () => {
      progressSystem.resetAll();
      uiManager.refreshHud();
      uiManager.renderProgress();
      uiManager.renderCollection();
    },
  });

  engine = new GameEngine({
    rawBank: bank,
    fallbackBank: bank,
    uiManager,
    audioManager,
    onRoundComplete: ({ gameId, level, starsEarned, mistakes }) => {
      const result = progressSystem.recordRoundResult(gameId, level, starsEarned, null, mistakes);
      uiManager.refreshHud();
      uiManager.renderRewardSummary(result);
      router.navigate('screen-reward');
    },
  });

  router = new Router(SCREEN_IDS, (screenId) => {
    audioManager.stop();
    if (screenId === 'screen-collection') uiManager.renderCollection();
    if (screenId === 'screen-progress') uiManager.renderProgress();
  });

  document.getElementById('btn-home')?.addEventListener('click', () => router.navigate('screen-menu'));
  document.getElementById('btn-back-menu')?.addEventListener('click', () => router.navigate('screen-menu'));
  document.getElementById('btn-exit-game')?.addEventListener('click', () => {
    uiManager.renderLevelSelect(activeSessionMeta.gameId);
    router.navigate('screen-level');
  });
  document.getElementById('btn-replay-audio')?.addEventListener('click', () => engine.replayAudio());
  document.getElementById('btn-reward-replay')?.addEventListener('click', () => {
    router.navigate('screen-game');
    engine.startSession(activeSessionMeta.gameId, activeSessionMeta.level);
  });
  document.getElementById('btn-reward-menu')?.addEventListener('click', () => router.navigate('screen-menu'));

  document.getElementById('btn-nav-collection')?.addEventListener('click', () => router.navigate('screen-collection'));
  document.getElementById('btn-close-collection')?.addEventListener('click', () => router.navigate('screen-menu'));
  document.getElementById('btn-nav-progress')?.addEventListener('click', () => router.navigate('screen-progress'));
  document.getElementById('btn-close-progress')?.addEventListener('click', () => router.navigate('screen-menu'));

  document.getElementById('btn-audio-toggle')?.addEventListener('click', () => {
    const next = !audioManager.enabled;
    audioManager.setEnabled(next);
    progressSystem.updateSettings({ soundEnabled: next });
    uiManager.refreshHud();
  });

  document.getElementById('btn-reset-progress')?.addEventListener('click', () => {
    uiManager.onResetProgress();
  });

  document.querySelectorAll('.game-card[data-game]').forEach((card) => {
    card.addEventListener('click', () => {
      const gameId = card.dataset.game;
      activeSessionMeta = { gameId, level: 1 };
      uiManager.renderLevelSelect(gameId);
      router.navigate('screen-level');
    });
  });

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }

  uiManager.refreshHud();
  router.navigate('screen-menu');
}

document.addEventListener('DOMContentLoaded', bootstrap, { once: true });
