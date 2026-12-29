export const REQUIRED_QUESTION_FIELDS = Object.freeze([
  'id',
  'category',
  'difficulty',
  'question',
  'options',
  'answer',
  'asset_ref',
  'audio_instruction',
  'feedback_correct',
  'feedback_wrong',
]);

export const ALLOWED_ASSET_PATHS = new Set([
  './assets/images/animals/animal_cat.png',
  './assets/images/animals/animal_dog.png',
  './assets/images/animals/animal_cow.png',
  './assets/images/animals/animal_duck.png',
  './assets/images/animals/animal_lion.png',
  './assets/images/animals/animal_elephant.png',
  './assets/images/animals/animal_fish.png',
  './assets/images/animals/animal_bird.png',
  './assets/images/animals/animal_owl.png',
  './assets/images/ui/ui_card_back.png',
  './assets/images/ui/ui_card_frame.png',
]);

export function validateQuestionItem(item, seenIds = new Set()) {
  if (!item || typeof item !== 'object') {
    return { valid: false, reason: 'Item bukan objek valid.' };
  }
  for (const field of REQUIRED_QUESTION_FIELDS) {
    const val = item[field];
    if (val === undefined || val === null || val === '' || (Array.isArray(val) && val.length === 0)) {
      return { valid: false, reason: `Field wajib kosong: ${field}` };
    }
  }
  if (seenIds.has(item.id)) {
    return { valid: false, reason: `ID duplikat: ${item.id}` };
  }
  const refs = Array.isArray(item.asset_ref) ? item.asset_ref : [item.asset_ref];
  for (const ref of refs) {
    if (!ALLOWED_ASSET_PATHS.has(ref)) {
      return { valid: false, reason: `Referensi aset tidak sesuai manifest: ${ref}` };
    }
  }
  if (item.category === 'memory') {
    const pairs = item.grid?.pairs;
    if (!Array.isArray(item.answer) || item.answer.length !== pairs) {
      return { valid: false, reason: 'Set Memory tidak memiliki jumlah pasangan valid.' };
    }
  } else if (!Array.isArray(item.options) || !item.options.includes(item.answer)) {
    return { valid: false, reason: 'Jawaban tidak ada di dalam pilihan.' };
  }
  return { valid: true, reason: null };
}

export function sanitizeQuestionBank(rawBank, fallbackBank) {
  const source = rawBank && typeof rawBank === 'object' ? rawBank : fallbackBank;
  const seenIds = new Set();
  const result = { matching: [], counting: [], guessing: [], memory: [] };

  for (const cat of Object.keys(result)) {
    const list = Array.isArray(source[cat]) ? source[cat] : [];
    for (const item of list) {
      const check = validateQuestionItem(item, seenIds);
      if (check.valid) {
        seenIds.add(item.id);
        result[cat].push(item);
      }
    }
    if (result[cat].length === 0 && Array.isArray(fallbackBank?.[cat])) {
      for (const item of fallbackBank[cat]) {
        const check = validateQuestionItem(item, seenIds);
        if (check.valid) {
          seenIds.add(item.id);
          result[cat].push(item);
        }
      }
    }
  }
  return result;
}
