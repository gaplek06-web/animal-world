export const CORE_ANIMALS = Object.freeze([
  { id: 'cat', en: 'Cat', idLabel: 'Kucing', img: './assets/images/animals/animal_cat.png', audio: './assets/audio/voices/voice_cat.wav' },
  { id: 'dog', en: 'Dog', idLabel: 'Anjing', img: './assets/images/animals/animal_dog.png', audio: './assets/audio/voices/voice_dog.wav' },
  { id: 'cow', en: 'Cow', idLabel: 'Sapi', img: './assets/images/animals/animal_cow.png', audio: './assets/audio/voices/voice_cow.wav' },
  { id: 'duck', en: 'Duck', idLabel: 'Bebek', img: './assets/images/animals/animal_duck.png', audio: './assets/audio/voices/voice_duck.wav' },
  { id: 'lion', en: 'Lion', idLabel: 'Singa', img: './assets/images/animals/animal_lion.png', audio: './assets/audio/voices/voice_lion.wav' },
  { id: 'elephant', en: 'Elephant', idLabel: 'Gajah', img: './assets/images/animals/animal_elephant.png', audio: './assets/audio/voices/voice_elephant.wav' },
  { id: 'fish', en: 'Fish', idLabel: 'Ikan', img: './assets/images/animals/animal_fish.png', audio: './assets/audio/voices/voice_fish.wav' },
  { id: 'bird', en: 'Bird', idLabel: 'Burung', img: './assets/images/animals/animal_owl.png', audio: './assets/audio/voices/voice_bird.wav' },
]);

const STORAGE_KEYS = Object.freeze({
  progress: 'animal_world_progress_v1',
  collection: 'animal_world_collection_v1',
  settings: 'animal_world_settings_v1',
});

function createDefaultProgress() {
  const mkGame = () => ({ unlockedLevel: 1, bestStars: { 1: 0, 2: 0, 3: 0 }, roundsCompleted: 0 });
  return {
    games: {
      matching: mkGame(),
      counting: mkGame(),
      guessing: mkGame(),
      memory: mkGame(),
    },
    coins: 0,
    badges: [],
    totalRoundsCompleted: 0,
  };
}

function createDefaultCollection() {
  const items = {};
  for (const a of CORE_ANIMALS) {
    items[a.id] = { status: 'locked' };
  }
  return { items };
}

function createDefaultSettings() {
  return { soundEnabled: true, musicEnabled: false };
}

function safeParse(raw) {
  if (!raw || typeof raw !== 'string') return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export class StorageManager {
  constructor() {
    this.keys = STORAGE_KEYS;
  }

  loadSettings() {
    const parsed = safeParse(window.localStorage.getItem(this.keys.settings));
    return { ...createDefaultSettings(), ...(parsed && typeof parsed === 'object' ? parsed : {}) };
  }

  saveSettings(settings) {
    try {
      window.localStorage.setItem(this.keys.settings, JSON.stringify(settings));
    } catch {
      // Abaikan error quota/privacy mode agar tidak merusak UI
    }
  }

  loadProgress() {
    const fallback = createDefaultProgress();
    const parsed = safeParse(window.localStorage.getItem(this.keys.progress));
    if (!parsed || typeof parsed !== 'object') return fallback;

    for (const gameId of Object.keys(fallback.games)) {
      const incoming = parsed.games?.[gameId];
      if (incoming && typeof incoming === 'object') {
        fallback.games[gameId].unlockedLevel = Math.max(1, Math.min(3, Number(incoming.unlockedLevel) || 1));
        fallback.games[gameId].roundsCompleted = Math.max(0, Number(incoming.roundsCompleted) || 0);
        for (const lvl of [1, 2, 3]) {
          fallback.games[gameId].bestStars[lvl] = Math.max(0, Math.min(3, Number(incoming.bestStars?.[lvl]) || 0));
        }
      }
    }
    fallback.coins = Math.max(0, Number(parsed.coins) || 0);
    fallback.badges = Array.isArray(parsed.badges) ? [...new Set(parsed.badges.filter(Boolean))] : [];
    fallback.totalRoundsCompleted = Math.max(0, Number(parsed.totalRoundsCompleted) || 0);
    return fallback;
  }

  saveProgress(progress) {
    try {
      window.localStorage.setItem(this.keys.progress, JSON.stringify(progress));
    } catch {
      // Aman dari error penyimpanan
    }
  }

  loadCollection() {
    const fallback = createDefaultCollection();
    const parsed = safeParse(window.localStorage.getItem(this.keys.collection));
    if (!parsed?.items || typeof parsed.items !== 'object') return fallback;

    for (const a of CORE_ANIMALS) {
      const status = parsed.items[a.id]?.status;
      if (status === 'discovered' || status === 'collected') {
        fallback.items[a.id].status = status;
      }
    }
    return fallback;
  }

  saveCollection(collection) {
    try {
      window.localStorage.setItem(this.keys.collection, JSON.stringify(collection));
    } catch {
      // Aman dari error penyimpanan
    }
  }

  resetProgressAndCollection() {
    const progress = createDefaultProgress();
    const collection = createDefaultCollection();
    this.saveProgress(progress);
    this.saveCollection(collection);
    return { progress, collection };
  }
}

export const storage = new StorageManager();
