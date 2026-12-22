import { ITEMS } from '../data/items.js';

const KEY = 'streetkings.save.v1';

const defaults = () => ({
  coins: 0,
  owned: { jersey: ['street_red'], boots: ['classic'], hair: ['short'], celebration: ['jump'] },
  equipped: { jersey: 'street_red', boots: 'classic', hair: 'short', celebration: 'jump' },
  stats: { wins: 0, losses: 0, draws: 0, matches: 0, goalsFor: 0, goalsAgainst: 0, streak: 0, bestStreak: 0 },
  settings: { difficulty: 'medium', sound: true },
});

function merge(base, src) {
  if (!src || typeof src !== 'object') return base;
  for (const k of Object.keys(base)) {
    if (Array.isArray(base[k])) { if (Array.isArray(src[k])) base[k] = src[k]; }
    else if (base[k] && typeof base[k] === 'object') base[k] = merge(base[k], src[k]);
    else if (typeof src[k] === typeof base[k]) base[k] = src[k];
  }
  return base;
}

// Persistent player profile (localStorage, with graceful fallback to memory).
export const Save = {
  data: defaults(),

  load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) this.data = merge(defaults(), JSON.parse(raw));
    } catch (e) { this.data = defaults(); }
    // Sanity: always own + equip valid items.
    for (const cat of Object.keys(ITEMS)) {
      const ids = ITEMS[cat].map((i) => i.id);
      this.data.owned[cat] = this.data.owned[cat].filter((i) => ids.includes(i));
      if (!this.data.owned[cat].includes(ITEMS[cat][0].id)) this.data.owned[cat].push(ITEMS[cat][0].id);
      if (!this.data.owned[cat].includes(this.data.equipped[cat])) this.data.equipped[cat] = ITEMS[cat][0].id;
    }
    return this.data;
  },

  commit() {
    try { localStorage.setItem(KEY, JSON.stringify(this.data)); } catch (e) { /* storage unavailable */ }
  },

  owns(cat, id) { return this.data.owned[cat].includes(id); },

  buy(cat, item) {
    if (this.owns(cat, item.id) || this.data.coins < item.price) return false;
    this.data.coins -= item.price;
    this.data.owned[cat].push(item.id);
    this.commit();
    return true;
  },

  equip(cat, id) {
    if (!this.owns(cat, id)) return false;
    this.data.equipped[cat] = id;
    this.commit();
    return true;
  },

  setSetting(k, v) { this.data.settings[k] = v; this.commit(); },

  recordMatch(result, gf, ga, coins) {
    const s = this.data.stats;
    s.matches++; s.goalsFor += gf; s.goalsAgainst += ga;
    if (result === 'win') { s.wins++; s.streak++; s.bestStreak = Math.max(s.bestStreak, s.streak); }
    else if (result === 'loss') { s.losses++; s.streak = 0; }
    else { s.draws++; s.streak = 0; }
    this.data.coins += coins;
    this.commit();
  },
};
