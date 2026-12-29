import { sanitizeQuestionBank } from '../../data/validateQuestions.js';

const LEVEL_DIFFICULTY = Object.freeze({
  1: 'easy',
  2: 'medium',
  3: 'hard',
});

const CONFETTI_COLORS = ['#ffd166', '#ff9ebb', '#80ed99', '#72efdd', '#8ecae6', '#cdb4db'];

function shuffleArray(list) {
  const arr = [...list];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function spawnConfetti(anchorEl, count = 16) {
  if (typeof document === 'undefined') return;
  let cx = window.innerWidth / 2;
  let cy = window.innerHeight / 2;

  if (anchorEl && typeof anchorEl.getBoundingClientRect === 'function') {
    const rect = anchorEl.getBoundingClientRect();
    cx = rect.left + rect.width / 2;
    cy = rect.top + rect.height / 2;
  }

  for (let i = 0; i < count; i += 1) {
    const piece = document.createElement('span');
    piece.className = 'aw-confetti-piece';
    const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
    const dist = 55 + Math.random() * 85;
    piece.style.left = `${cx}px`;
    piece.style.top = `${cy}px`;
    piece.style.background = CONFETTI_COLORS[i % CONFETTI_COLORS.length];
    piece.style.borderRadius = i % 2 === 0 ? '50%' : '3px';
    piece.style.setProperty('--dx', `${Math.cos(angle) * dist}px`);
    piece.style.setProperty('--dy', `${Math.sin(angle) * dist - 28}px`);
    piece.style.setProperty('--rot', `${(Math.random() - 0.5) * 420}deg`);
    document.body.appendChild(piece);
    window.setTimeout(() => piece.remove(), 820);
  }
}

export class GameEngine {
  constructor({ rawBank, fallbackBank, uiManager, audioManager, onRoundComplete }) {
    this.bank = sanitizeQuestionBank(rawBank, fallbackBank);
    this.uiManager = uiManager;
    this.audioManager = audioManager;
    this.onRoundComplete = onRoundComplete;
    this.session = null;
    this.answerLocked = false;
    this.soundBtnTimer = null;
  }

  startSession(gameId, level) {
    const diff = LEVEL_DIFFICULTY[level] || 'easy';
    const pool = this.bank[gameId] || [];
    const filtered = pool.filter((q) => q.difficulty === diff);
    const items = shuffleArray(filtered.length >= 3 ? filtered : pool).slice(0, 3);

    this.answerLocked = false;
    this.session = {
      gameId,
      level,
      items,
      index: 0,
      mistakes: 0,
      matchedMemoryPairs: 0,
      totalMemoryPairs: 0,
      currentAudio: null,
      activeSoundBtn: null,
    };

    this.uiManager.setFeedback('');
    this.renderCurrentItem();
  }

  pulseSoundBtn(durationMs = 1500) {
    const btn = this.session?.activeSoundBtn;
    if (!btn) return;
    if (this.soundBtnTimer) clearTimeout(this.soundBtnTimer);
    btn.classList.add('is-playing');
    this.soundBtnTimer = window.setTimeout(() => {
      btn.classList.remove('is-playing');
      this.soundBtnTimer = null;
    }, durationMs);
  }

  replayAudio() {
    if (this.session?.currentAudio) {
      this.audioManager.playVoice(this.session.currentAudio);
      this.pulseSoundBtn();
    }
  }

  renderCurrentItem() {
    const s = this.session;
    if (!s || s.index >= s.items.length) {
      this.finishSession();
      return;
    }

    this.answerLocked = false;
    s.activeSoundBtn = null;

    const item = s.items[s.index];
    s.currentAudio = item.audio_instruction;
    this.uiManager.setRoundIndicator(s.index + 1, s.items.length);
    this.audioManager.playVoice(item.audio_instruction);

    const stage = this.uiManager.els.stage;
    if (!stage) return;
    stage.innerHTML = '';

    if (s.gameId === 'memory') {
      this.renderMemoryBoard(stage, item);
      return;
    }

    const prompt = document.createElement('p');
    prompt.className = 'aw-prompt-pill';
    prompt.style.fontWeight = '700';
    prompt.textContent = item.question;
    stage.appendChild(prompt);

    if (s.gameId === 'matching') {
      const img = document.createElement('img');
      img.className = 'aw-hero-animal';
      img.src = item.asset_ref;
      img.alt = String(item.answer);
      img.style.width = '136px';
      img.style.height = '136px';
      img.style.objectFit = 'contain';
      stage.appendChild(img);
    } else if (s.gameId === 'counting') {
      const rawCount = Number(item.answer);
      const count = Number.isFinite(rawCount)
        ? Math.max(1, Math.min(10, Math.floor(rawCount)))
        : 1;

      const group = document.createElement('div');
      group.className = 'counting-group';
      group.style.display = 'flex';
      group.style.flexWrap = 'wrap';
      group.style.justifyContent = 'center';
      group.style.alignItems = 'center';
      group.style.gap = '10px';
      group.style.maxWidth = '560px';
      group.style.margin = '0 auto 12px';

      const size = count >= 8 ? '72px' : count >= 5 ? '88px' : '112px';

      for (let i = 0; i < count; i += 1) {
        const img = document.createElement('img');
        img.src = item.asset_ref;
        img.alt = `Hewan ${i + 1}`;
        img.style.width = size;
        img.style.height = size;
        img.style.objectFit = 'contain';
        img.style.setProperty('--i', String(i));
        group.appendChild(img);
      }
      stage.appendChild(group);
    } else {
      // Mode tebak suara (Guess the Animal): tombol gelombang suara besar
      const soundBtn = document.createElement('button');
      soundBtn.type = 'button';
      soundBtn.className = 'aw-sound-btn';
      soundBtn.innerHTML =
        '<span class="aw-sound-bars"><span></span><span></span><span></span><span></span><span></span></span><span>Putar Suara</span>';
      soundBtn.addEventListener('click', () => this.replayAudio());
      stage.appendChild(soundBtn);
      s.activeSoundBtn = soundBtn;
      this.pulseSoundBtn();
    }

    const grid = document.createElement('div');
    grid.className = 'options-grid';

    shuffleArray(item.options).forEach((opt, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'option-btn';
      btn.style.setProperty('--i', String(idx));
      btn.textContent = String(opt);
      btn.addEventListener('click', () => this.handleChoice(item, opt, btn));
      grid.appendChild(btn);
    });
    stage.appendChild(grid);
  }

  handleChoice(item, selected, btnEl) {
    if (this.answerLocked) return;
    const isCorrect = selected === item.answer;
    this.audioManager.playFeedback(isCorrect);

    if (isCorrect) {
      this.answerLocked = true;
      if (btnEl) {
        btnEl.classList.remove('is-wrong');
        btnEl.classList.add('is-correct');
      }
      spawnConfetti(btnEl, 18);
      this.uiManager.setFeedback(item.feedback_correct, 'ok');
      this.session.index += 1;
      window.setTimeout(() => this.renderCurrentItem(), 900);
    } else {
      this.session.mistakes += 1;
      if (btnEl) {
        btnEl.classList.remove('is-wrong');
        void btnEl.offsetWidth; // reset animasi shake jika diklik ulang
        btnEl.classList.add('is-wrong');
      }
      this.uiManager.setFeedback(item.feedback_wrong, 'err');
    }
  }

  renderMemoryBoard(stage, item) {
    const pairs = item.grid?.pairs || item.answer.length;
    const cols = item.grid?.cols || 2;
    const cardBack = item.grid?.card_back || './assets/images/ui/ui_card_back.png';
    const refs = Array.isArray(item.asset_ref) ? item.asset_ref : [];

    const deck = [];
    item.answer.forEach((animalId, idx) => {
      const imgSrc = refs[idx] || './assets/images/animals/animal_cat.png';
      deck.push({ id: `${animalId}_a`, animalId, imgSrc });
      deck.push({ id: `${animalId}_b`, animalId, imgSrc });
    });

    this.session.matchedMemoryPairs = 0;
    this.session.totalMemoryPairs = pairs;

    const board = document.createElement('div');
    board.className = 'memory-grid';
    board.style.gridTemplateColumns = `repeat(${cols}, minmax(0, 1fr))`;

    let firstCard = null;
    let locked = false;

    const setCardBack = (btn, img, src) => {
      btn.dataset.state = 'back';
      btn.classList.remove('is-flipped', 'is-matched', 'back-fallback');
      btn.textContent = '';
      img.style.display = '';
      img.src = src;
      if (!btn.contains(img)) btn.appendChild(img);
    };

    for (const cardData of shuffleArray(deck)) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'memory-card';

      const img = document.createElement('img');
      img.alt = 'Kartu tertutup';
      img.style.width = '100%';
      img.style.height = '100%';
      img.style.objectFit = 'contain';

      img.addEventListener('error', () => {
        if (btn.dataset.state === 'back') {
          img.style.display = 'none';
          btn.classList.add('back-fallback');
          btn.textContent = '?';
        }
      });

      setCardBack(btn, img, cardBack);
      btn.appendChild(img);

      btn.addEventListener('click', () => {
        if (locked || btn.dataset.matched === '1' || (firstCard && firstCard.btn === btn)) return;

        btn.dataset.state = 'front';
        btn.classList.remove('back-fallback');
        btn.classList.add('is-flipped');
        btn.textContent = '';
        img.style.display = '';
        img.src = cardData.imgSrc;
        if (!btn.contains(img)) btn.appendChild(img);

        if (!firstCard) {
          firstCard = { btn, img, data: cardData };
          return;
        }

        locked = true;
        if (firstCard.data.animalId === cardData.animalId) {
          btn.dataset.matched = '1';
          firstCard.btn.dataset.matched = '1';
          btn.classList.add('is-matched');
          firstCard.btn.classList.add('is-matched');
          spawnConfetti(btn, 12);
          this.session.matchedMemoryPairs += 1;
          this.audioManager.playFeedback(true);
          firstCard = null;
          locked = false;

          if (this.session.matchedMemoryPairs >= this.session.totalMemoryPairs) {
            spawnConfetti(board, 26);
            this.uiManager.setFeedback(item.feedback_correct, 'ok');
            this.session.index += 1;
            window.setTimeout(() => this.renderCurrentItem(), 1000);
          }
        } else {
          this.session.mistakes += 1;
          this.audioManager.playFeedback(false);
          this.uiManager.setFeedback(item.feedback_wrong, 'err');
          const prev = firstCard;
          window.setTimeout(() => {
            setCardBack(btn, img, cardBack);
            setCardBack(prev.btn, prev.img, cardBack);
            firstCard = null;
            locked = false;
          }, 650);
        }
      });

      board.appendChild(btn);
    }

    stage.appendChild(board);
  }

  finishSession() {
    const s = this.session;
    if (!s) return;
    if (this.soundBtnTimer) {
      clearTimeout(this.soundBtnTimer);
      this.soundBtnTimer = null;
    }
    this.answerLocked = false;
    const starsEarned = s.mistakes === 0 ? 3 : s.mistakes <= 2 ? 2 : 1;
    const payload = {
      gameId: s.gameId,
      level: s.level,
      starsEarned,
      mistakes: s.mistakes,
    };
    this.session = null;
    if (typeof this.onRoundComplete === 'function') {
      this.onRoundComplete(payload);
    }
  }
}