// Lantern Duel entry: screens, input (mouse + keyboard), campaign and
// endless progression, relic drafting, deterministic screenshot states.
import { RELICS, CATALOGUE } from './cards.js';
import { OPPONENTS, campaignDuel, CAMPAIGN_LENGTH } from './opponents.js';
import { newDuel, playCard, endPlayerTurn, makeRng, shuffled } from './engine.js';
import { tableHtml, titleHtml, endHtml } from './render.js';
import { sounds } from './audio.js';

const app = document.getElementById('app');
const ui = {
  screen: 'title', mode: 'campaign', difficulty: 'fair', rivalIndex: 8,
  selected: -1, revealEnemy: false, relicOffer: [], progress: 'duel 1 / 60',
};
let state = null;
let campaignIndex = 0;
let endlessStreak = 0;
let ownedRelics = [];
let rng = makeRng(Date.now() % 1000000007);

function render() {
  if (ui.screen === 'title') app.innerHTML = titleHtml(ui);
  else if (ui.screen === 'end') app.innerHTML = endHtml(state, ui);
  else app.innerHTML = tableHtml(state, ui);
  bind();
}

function startDuel(seed) {
  let rival = OPPONENTS[ui.rivalIndex];
  let difficulty = ui.difficulty;
  if (ui.mode === 'campaign') {
    const duel = campaignDuel(campaignIndex);
    rival = duel.rival;
    difficulty = duel.difficulty;
    ui.progress = `duel ${duel.number} / ${CAMPAIGN_LENGTH} · ${duel.modifier}`;
  } else if (ui.mode === 'endless') {
    rival = OPPONENTS[Math.min(OPPONENTS.length - 1, endlessStreak)];
    difficulty = endlessStreak >= 12 ? 'mythic' : endlessStreak >= 6 ? 'stern' : 'fair';
    ui.progress = `endless streak ${endlessStreak}`;
  } else {
    ui.progress = 'quick duel';
  }
  state = newDuel({ rival, difficultyId: difficulty, mode: ui.mode, seed: seed ?? Math.floor(rng() * 1e9), relics: ownedRelics, campaignNumber: campaignIndex + 1 });
  ui.revealEnemy = ownedRelics.includes('relic-19');
  ui.selected = -1;
  ui.screen = 'table';
  render();
}

function finishIfOver() {
  if (!state?.winner) return false;
  ui.screen = 'end';
  if (state.winner === 'player') {
    sounds.win();
    ui.relicOffer = shuffled(RELICS.filter((r) => !ownedRelics.includes(r.id)), rng).slice(0, ownedRelics.includes('relic-14') ? 4 : 3);
  } else {
    sounds.lose();
    ui.relicOffer = [];
  }
  render();
  return true;
}

function tryPlay(handIndex, lane) {
  if (playCard(state, 'player', handIndex, lane)) {
    sounds.play();
    ui.selected = -1;
    if (!finishIfOver()) render();
  }
}

function bind() {
  app.querySelectorAll('[data-mode]').forEach((b) => b.onclick = () => { ui.mode = b.dataset.mode; sounds.select(); render(); });
  app.querySelectorAll('[data-diff]').forEach((b) => b.onclick = () => { ui.difficulty = b.dataset.diff; sounds.select(); render(); });
  app.querySelectorAll('[data-rival]').forEach((b) => b.onclick = () => { ui.rivalIndex = Number(b.dataset.rival); ui.mode = 'quick'; sounds.select(); render(); });
  const start = app.querySelector('#start-duel');
  if (start) start.onclick = () => { sounds.play(); startDuel(); };
  app.querySelectorAll('[data-hand]').forEach((el) => el.onclick = () => {
    const i = Number(el.dataset.hand);
    ui.selected = ui.selected === i ? -1 : i;
    sounds.select();
    render();
  });
  app.querySelectorAll('.lane.target').forEach((el) => el.onclick = () => tryPlay(ui.selected, Number(el.dataset.lane)));
  const end = app.querySelector('#end-turn');
  if (end) end.onclick = () => {
    sounds.strike();
    endPlayerTurn(state, rng);
    ui.selected = -1;
    if (!finishIfOver()) render();
  };
  const title = app.querySelector('#to-title');
  if (title) title.onclick = () => { ui.screen = 'title'; render(); };
  const rematch = app.querySelector('#rematch');
  if (rematch) rematch.onclick = () => startDuel();
  const next = app.querySelector('#next-duel');
  if (next) next.onclick = () => {
    if (state.winner === 'player') {
      if (ui.mode === 'campaign') campaignIndex = Math.min(CAMPAIGN_LENGTH - 1, campaignIndex + 1);
      if (ui.mode === 'endless') endlessStreak++;
    } else if (ui.mode === 'endless') endlessStreak = 0;
    startDuel();
  };
  app.querySelectorAll('[data-relic]').forEach((b) => b.onclick = () => {
    ownedRelics.push(b.dataset.relic);
    ui.relicOffer = [];
    sounds.play();
    render();
  });
}

document.addEventListener('keydown', (ev) => {
  if (ui.screen === 'title' && (ev.key === 'Enter' || ev.key === ' ')) { startDuel(); return; }
  if (ui.screen !== 'table' || !state || state.winner) return;
  if (/^[1-9]$/.test(ev.key)) {
    const i = Number(ev.key) - 1;
    if (i < state.player.hand.length) { ui.selected = i; sounds.select(); render(); }
  } else if ('qweQWE'.includes(ev.key) && ui.selected >= 0) {
    tryPlay(ui.selected, 'qwe'.indexOf(ev.key.toLowerCase()));
  } else if (ev.key === 'Enter' && ui.selected >= 0) {
    const lane = state.player.lanes.findIndex((c) => !c);
    if (lane >= 0) tryPlay(ui.selected, lane);
  } else if (ev.key === ' ') {
    ev.preventDefault();
    endPlayerTurn(state, rng);
    ui.selected = -1;
    if (!finishIfOver()) render();
  }
});

// Deterministic screenshot states: ?shot=title|table|win|loss renders a
// seeded, pre-played position of the real game for the dossier images.
function shotState(kind) {
  ui.mode = 'campaign';
  campaignIndex = 23;
  startDuel(20261218);
  const pick = (suit, rank) => ({ ...CATALOGUE.find((c) => c.suit === suit && c.rank === rank), uid: `${suit}-${rank}-shot`, hp: CATALOGUE.find((c) => c.suit === suit && c.rank === rank).health, shieldUp: false });
  state.turn = 6;
  state.player.life = 22; state.enemy.life = 17;
  state.player.energy = 7; state.player.maxEnergy = 8;
  state.enemy.energy = 2; state.enemy.maxEnergy = 8;
  state.player.lanes = [pick('ember', 10), pick('thorn', 8), null];
  state.player.lanes[0].hp = 4; state.player.lanes[1].hp = 7;
  state.enemy.lanes = [pick('tide', 11), null, pick('star', 9)];
  state.enemy.lanes[0].hp = 6;
  state.player.hand = [pick('star', 7), pick('ember', 5), pick('tide', 13), pick('thorn', 4), pick('star', 15), pick('ember', 3)];
  state.enemy.hand = [pick('tide', 3), pick('tide', 6), pick('ember', 8), pick('star', 5)];
  state.player.deck = state.player.deck.slice(0, 17);
  state.enemy.deck = state.enemy.deck.slice(0, 19);
  state.player.discard = [pick('thorn', 2), pick('ember', 6), pick('star', 4)];
  state.enemy.discard = [pick('tide', 5), pick('ember', 7)];
  state.log = [
    '🦪 The Pearl Widow: “Every pearl costs a drowning.”',
    'You play ◆ Blaze Herald (9/4) to lane 1.',
    '◆ Blaze Herald strikes ● Kelp Giant for 9 (6 hp left).',
    '● Kelp Giant strikes back for 6.',
    '▲ Root Stalker drains The Pearl Widow for 5.',
    '★ Constellation Knight waits in lane 3 — block it!',
    '— Turn 6: your move. Energy 7. —',
  ];
  ui.selected = 2;
  ui.progress = 'duel 24 / 60';
  if (kind === 'win' || kind === 'loss') {
    state.winner = kind === 'win' ? 'player' : 'enemy';
    state.player.life = kind === 'win' ? 14 : 0;
    state.enemy.life = kind === 'win' ? 0 : 11;
    state.player.score = kind === 'win' ? 240 : 60;
    state.stats = { played: 14, slain: 6, damage: 38, turns: 9 };
    state.turn = 9;
    ui.relicOffer = kind === 'win' ? RELICS.slice(0, 3) : [];
    ui.screen = 'end';
  }
  render();
}

const shot = new URLSearchParams(location.search).get('shot');
if (shot === 'title') { ui.screen = 'title'; render(); }
else if (shot) shotState(shot);
else render();
