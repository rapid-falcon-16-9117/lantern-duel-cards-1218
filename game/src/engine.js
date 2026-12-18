// Duel engine: 3 lanes, energy curve, keyword combat, rival AI.
// Pure state transitions so a duel can be simulated headlessly.
import { CATALOGUE, DIFFICULTIES } from './cards.js';

export function makeRng(seed) {
  let s = (seed >>> 0) || 123456789;
  return () => {
    s ^= s << 13; s >>>= 0;
    s ^= s >> 17;
    s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}

export function shuffled(list, rng) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// A 30-card deck: the duelist's suit runs deep, the other three splash.
export function buildDeck(favouredSuit, rng, power = 0) {
  const pool = [];
  for (const card of CATALOGUE) {
    const copies = card.suit === favouredSuit ? 2 : 1;
    for (let i = 0; i < copies; i++) pool.push(card);
  }
  const weighted = pool.filter((c) => c.rank <= 12 + power * 3 || rng() < 0.35);
  return shuffled(weighted, rng).slice(0, 30).map((c) => ({ ...c, uid: `${c.id}-${Math.floor(rng() * 1e9)}`, hp: c.health, shieldUp: c.keyword === 'shield' }));
}

export function newDuel({ rival, difficultyId = 'fair', mode = 'quick', seed = 1, relics = [], campaignNumber = 0 }) {
  const diff = DIFFICULTIES.find((d) => d.id === difficultyId) ?? DIFFICULTIES[1];
  const rng = makeRng(seed);
  const heroBonus = relics.includes('relic-1') ? 2 : 0;
  const state = {
    mode, rival, difficulty: diff, campaignNumber, relics: [...relics],
    turn: 1, phase: 'player', winner: null, rngState: seed,
    player: { name: 'You, Lantern Keeper', life: 30 + heroBonus, maxLife: 30 + heroBonus, energy: 3, maxEnergy: 3, hand: [], deck: buildDeck('star', rng), discard: [], lanes: [null, null, null], score: 0 },
    enemy: { name: rival.name, life: diff.enemyLife + rival.lifeBonus, maxLife: diff.enemyLife + rival.lifeBonus, energy: 3, maxEnergy: 3, hand: [], deck: buildDeck(rival.suit, rng, rival.tier - 1), discard: [], lanes: [null, null, null], score: 0 },
    log: [`${rival.face} ${rival.name}: “${rival.taunt}”`],
    stats: { played: 0, slain: 0, damage: 0, turns: 0 },
  };
  drawCards(state, 'player', 5);
  drawCards(state, 'enemy', 5);
  return state;
}

export function drawCards(state, side, n) {
  const p = state[side];
  for (let i = 0; i < n && p.deck.length; i++) {
    if (p.hand.length < 9) p.hand.push(p.deck.pop());
  }
}

export function playableLanes(state, side) {
  return state[side].lanes.map((c, i) => (c ? -1 : i)).filter((i) => i >= 0);
}

export function playCard(state, side, handIndex, lane) {
  const p = state[side];
  const foe = state[side === 'player' ? 'enemy' : 'player'];
  const card = p.hand[handIndex];
  if (!card || p.lanes[lane] || card.cost > p.energy) return false;
  p.hand.splice(handIndex, 1);
  p.energy -= card.cost;
  p.lanes[lane] = card;
  if (side === 'player') state.stats.played++;
  if (card.keyword === 'mend') { p.life = Math.min(p.maxLife, p.life + 3); }
  if (card.keyword === 'spark') { foe.life -= 2; if (side === 'player') state.stats.damage += 2; }
  if (card.keyword === 'guard') card.hp += 2;
  state.log.push(`${side === 'player' ? 'You play' : foe.name === p.name ? '' : state.enemy.name + ' plays'} ${card.icon} ${card.name} (${card.attack}/${card.hp}) to lane ${lane + 1}.`);
  checkWinner(state);
  return true;
}

function strike(state, side, lane) {
  const p = state[side];
  const foeSide = side === 'player' ? 'enemy' : 'player';
  const foe = state[foeSide];
  const atk = p.lanes[lane];
  if (!atk) return;
  const def = foe.lanes[lane];
  if (!def) {
    foe.life -= atk.attack;
    if (atk.keyword === 'drain') p.life = Math.min(p.maxLife, p.life + atk.attack);
    if (side === 'player') state.stats.damage += atk.attack;
    state.log.push(`${atk.icon} ${atk.name} hits ${foe.name} for ${atk.attack}.`);
    return;
  }
  const deal = (from, to, amount) => {
    if (to.shieldUp) { to.shieldUp = false; state.log.push(`${to.icon} ${to.name}'s Shield negates the blow.`); return 0; }
    to.hp -= amount;
    return amount;
  };
  const swiftFirst = atk.keyword === 'swift' && def.keyword !== 'swift';
  const dealt = deal(atk, def, atk.attack);
  if (atk.keyword === 'drain' && dealt) p.life = Math.min(p.maxLife, p.life + dealt);
  if (side === 'player') state.stats.damage += dealt;
  state.log.push(`${atk.icon} ${atk.name} strikes ${def.icon} ${def.name} for ${atk.attack} (${Math.max(def.hp, 0)} hp left).`);
  if (def.hp <= 0) {
    foe.discard.push(def); foe.lanes[lane] = null;
    if (side === 'player') state.stats.slain++;
    state.log.push(`${def.icon} ${def.name} is snuffed out.`);
    if (atk.keyword === 'pierce' && dealt > 0) {
      const excess = atk.attack - Math.max(1, def.health);
      if (excess > 0) { foe.life -= excess; state.log.push(`Pierce spills ${excess} onto ${foe.name}.`); }
    }
    return;
  }
  if (!swiftFirst || def.hp > 0) {
    deal(def, atk, def.attack);
    state.log.push(`${def.icon} ${def.name} strikes back for ${def.attack}.`);
    if (atk.hp <= 0) { p.discard.push(atk); p.lanes[lane] = null; state.log.push(`${atk.icon} ${atk.name} is snuffed out.`); }
  }
}

export function resolveCombat(state) {
  for (let lane = 0; lane < 3; lane++) strike(state, 'player', lane);
  for (let lane = 0; lane < 3; lane++) strike(state, 'enemy', lane);
  checkWinner(state);
}

export function checkWinner(state) {
  if (state.winner) return state.winner;
  if (state.enemy.life <= 0 && state.player.life > 0) state.winner = 'player';
  else if (state.player.life <= 0) state.winner = 'enemy';
  if (state.winner === 'player') state.player.score += 100 + state.player.life * 5 + state.stats.slain * 10;
  return state.winner;
}

// Rival AI: personality shapes which affordable card and lane it picks.
export function aiTakeTurn(state, rng) {
  const e = state.enemy;
  const skill = state.difficulty.aiSkill;
  let guard = 0;
  while (guard++ < 8) {
    const lanes = playableLanes(state, 'enemy');
    const options = e.hand.map((c, i) => ({ c, i })).filter(({ c }) => c.cost <= e.energy);
    if (!lanes.length || !options.length) break;
    const score = ({ c }) => {
      let s = c.attack * 2 + c.hp + c.cost;
      if (state.rival.style === 'reckless') s += c.attack * 2;
      if (state.rival.style === 'patient') s += c.hp * 1.5;
      if (state.rival.style === 'growing' && c.keyword === 'bloom') s += 8;
      if (state.rival.style === 'swift' && c.keyword === 'swift') s += 8;
      if (state.rival.style === 'tricky' && (c.keyword === 'spark' || c.keyword === 'shield')) s += 6;
      return s + rng() * 14 * (1 - skill);
    };
    options.sort((a, b) => score(b) - score(a));
    const pick = options[0];
    // Lane: block the player's strongest lane, else emptiest threat.
    const lane = lanes.sort((a, b) => (state.player.lanes[b]?.attack ?? 0) - (state.player.lanes[a]?.attack ?? 0))[0];
    if (!playCard(state, 'enemy', pick.i, lane)) break;
    if (state.winner) return;
  }
}

export function endPlayerTurn(state, rng) {
  if (state.winner) return;
  state.phase = 'enemy';
  const e = state.enemy;
  e.maxEnergy = Math.min(10, 2 + state.turn + state.difficulty.enemyEnergy);
  e.energy = e.maxEnergy;
  drawCards(state, 'enemy', 1);
  aiTakeTurn(state, rng);
  resolveCombat(state);
  if (state.winner) return;
  state.turn++;
  state.stats.turns = state.turn;
  const p = state.player;
  p.maxEnergy = Math.min(10, 2 + state.turn);
  p.energy = p.maxEnergy;
  for (const card of p.lanes) {
    if (card?.keyword === 'bloom') { card.attack++; card.hp++; state.log.push(`❀ ${card.name} blooms to ${card.attack}/${card.hp}.`); }
  }
  for (const card of e.lanes) {
    if (card?.keyword === 'bloom') { card.attack++; card.hp++; }
  }
  drawCards(state, 'player', 1);
  state.phase = 'player';
  state.log.push(`— Turn ${state.turn}: your move. Energy ${p.energy}. —`);
}
