// Rendering: title hall, duel table, win/loss screens. Cards are DOM
// so values stay crisp and legible at thumbnail size.
import { SUITS, KEYWORDS, RELICS, MODES, DIFFICULTIES, CATALOGUE } from './cards.js';
import { OPPONENTS, CAMPAIGN_LENGTH } from './opponents.js';

export const AXES = '72 unique cards · 4 suits · 8 keywords · 18 named rivals · 60-duel campaign · 24 relics · 3 modes · 4 difficulties';

export function cardHtml(card, opts = {}) {
  const cls = ['card', opts.selected ? 'selected' : '', opts.playable ? 'playable' : '', opts.small ? 'small' : '', opts.dead ? 'dead' : ''].join(' ');
  const kw = KEYWORDS.find((k) => k.id === card.keyword);
  return `<div class="${cls}" style="--suit:${card.color};--suit-dark:${card.dark}" ${opts.attrs ?? ''} title="${card.name} — ${kw?.text ?? ''}">
    <div class="card-top"><span class="cost" title="Energy cost">${card.cost}</span><span class="suit-icon">${card.icon}</span><span class="rarity">${card.rarity}</span></div>
    <div class="card-art">${card.icon}<span class="art-rank">${card.rank}</span></div>
    <div class="card-name">${card.name}</div>
    <div class="card-kw">${card.keywordIcon} ${card.keywordName}</div>
    <div class="card-stats"><span class="atk">⚔ ${card.attack}</span><span class="hp">♥ ${card.hp ?? card.health}</span></div>
  </div>`;
}

export function cardBackHtml(n) {
  return `<div class="card back"><div class="back-lantern">🏮</div><div class="back-count">${n}</div></div>`;
}

function heroBar(side, label, p, extra) {
  const pct = Math.max(0, Math.min(100, (p.life / p.maxLife) * 100));
  return `<div class="hero ${side}">
    <div class="hero-name">${label}</div>
    <div class="life-bar"><div class="life-fill" style="width:${pct}%"></div><span>♥ ${p.life} / ${p.maxLife}</span></div>
    <div class="hero-meta">${extra}</div>
  </div>`;
}

export function tableHtml(state, ui) {
  const e = state.enemy;
  const p = state.player;
  const enemyHand = ui.revealEnemy
    ? e.hand.map((c) => cardHtml(c, { small: true })).join('')
    : e.hand.map(() => cardBackHtml('')).join('');
  const laneCell = (side, lane) => {
    const card = state[side].lanes[lane];
    const targetable = side === 'player' && ui.selected >= 0 && !card;
    if (card) return `<div class="lane filled ${side}">${cardHtml(card)}</div>`;
    return `<div class="lane empty ${side} ${targetable ? 'target' : ''}" data-lane="${lane}"><span class="lane-label">LANE ${lane + 1}</span><span class="lane-hint">${targetable ? '▶ play here' : 'empty'}</span></div>`;
  };
  const hand = p.hand.map((c, i) => cardHtml(c, {
    selected: ui.selected === i,
    playable: c.cost <= p.energy && state.phase === 'player' && !state.winner,
    attrs: `data-hand="${i}"`,
  })).join('');
  const log = state.log.slice(-7).map((l) => `<div>${l}</div>`).join('');
  const relicNames = state.relics.map((id) => RELICS.find((r) => r.id === id)?.name).filter(Boolean);
  return `<div class="table">
    <header class="topbar">
      <div class="brand">🏮 LANTERN DUEL</div>
      <div class="axes">${AXES}</div>
      <div class="turn-banner">${state.winner ? 'DUEL OVER' : state.phase === 'player' ? `TURN ${state.turn} · YOUR MOVE` : `TURN ${state.turn} · RIVAL MOVES`}</div>
    </header>
    <section class="side enemy-side">
      ${heroBar('enemy', `${state.rival.face} ${e.name} · ${state.rival.suit} · ${state.rival.style}`, e, `⚡ energy ${e.energy}/${e.maxEnergy} · deck ${e.deck.length} · discard ${e.discard.length} · hand ${e.hand.length}`)}
      <div class="hand enemy-hand">${enemyHand}</div>
      <div class="piles"><div class="pile">🏮<b>${e.deck.length}</b><small>DECK</small></div><div class="pile dim">🗑<b>${e.discard.length}</b><small>DISCARD</small></div></div>
    </section>
    <section class="lanes enemy-lanes">${[0, 1, 2].map((l) => laneCell('enemy', l)).join('')}</section>
    <div class="clash-line"><span>⚔</span><span>combat resolves lane by lane when you end your turn — unblocked cards strike the hero</span><span>⚔</span></div>
    <section class="lanes player-lanes">${[0, 1, 2].map((l) => laneCell('player', l)).join('')}</section>
    <section class="side player-side">
      ${heroBar('player', '🪔 You, Lantern Keeper', p, `⚡ energy ${p.energy}/${p.maxEnergy} · deck ${p.deck.length} · discard ${p.discard.length} · score ${p.score}${relicNames.length ? ' · relics: ' + relicNames.join(', ') : ''}`)}
      <div class="hand player-hand">${hand || '<div class="no-hand">Hand empty — end your turn to draw.</div>'}</div>
      <div class="piles"><div class="pile">🏮<b>${p.deck.length}</b><small>DECK</small></div><div class="pile dim">🗑<b>${p.discard.length}</b><small>DISCARD</small></div></div>
    </section>
    <aside class="log-panel"><h3>DUEL LOG</h3>${log}<h3 style="margin-top:10px">8 KEYWORDS</h3>${KEYWORDS.map((k) => `<div>${k.icon} <b>${k.name}</b> — ${k.text.split(':')[0].split(';')[0]}</div>`).join('')}</aside>
    <footer class="controls">
      <span class="hint">Click a card, then a glowing lane · keys <b>1–9</b> select · <b>Q W E</b> lane · <b>Space</b> end turn</span>
      <button id="end-turn" ${state.winner ? 'disabled' : ''}>END TURN ▶</button>
      <button id="to-title">TITLE</button>
    </footer>
  </div>`;
}

export function titleHtml(ui) {
  const suits = SUITS.map((s) => `<div class="suit-tile" style="--suit:${s.color}"><span class="suit-big">${s.icon}</span><b>${s.name}</b><small>18 cards · ${s.trait}</small></div>`).join('');
  const keywords = KEYWORDS.map((k) => `<span class="kw-chip" title="${k.text}">${k.icon} ${k.name}</span>`).join('');
  const modes = MODES.map((m) => `<button class="mode-btn ${ui.mode === m.id ? 'on' : ''}" data-mode="${m.id}"><b>${m.name}</b><small>${m.text}</small></button>`).join('');
  const diffs = DIFFICULTIES.map((d) => `<button class="diff-btn ${ui.difficulty === d.id ? 'on' : ''}" data-diff="${d.id}">${d.name}</button>`).join('');
  const rivals = OPPONENTS.map((r, i) => `<button class="rival-chip ${ui.rivalIndex === i ? 'on' : ''}" data-rival="${i}" title="${r.taunt}">${r.face} ${r.name}</button>`).join('');
  const sample = [CATALOGUE[16], CATALOGUE[35], CATALOGUE[53], CATALOGUE[71]].map((c) => cardHtml({ ...c, hp: c.health })).join('');
  return `<div class="title-screen">
    <div class="title-lanterns">🏮 🪔 🏮</div>
    <h1>LANTERN DUEL</h1>
    <p class="tagline">A three-lane card duel under festival lights. Outplay 18 named rivals across a ${CAMPAIGN_LENGTH}-duel campaign.</p>
    <div class="axes big">${AXES}</div>
    <div class="suit-row">${suits}</div>
    <div class="kw-row">${keywords}</div>
    <div class="title-main">
      <div class="title-col">
        <h3>1 · MODE</h3><div class="mode-row">${modes}</div>
        <h3>2 · DIFFICULTY</h3><div class="diff-row">${diffs}</div>
        <button id="start-duel">▶ START DUEL</button>
        <p class="howto">Play cards to 3 lanes with ⚡ energy. End your turn: the rival answers, then lanes clash — unblocked cards strike the hero. First hero to ♥ 0 loses. Keys 1–9 select, Q/W/E choose lane, Space ends turn.</p>
      </div>
      <div class="title-col rivals-col"><h3>3 · CHOOSE YOUR RIVAL (18)</h3><div class="rival-grid">${rivals}</div></div>
      <div class="title-col sample-col"><h3>LEGENDARY CARDS</h3><div class="sample-row">${sample}</div></div>
    </div>
  </div>`;
}

export function endHtml(state, ui) {
  const won = state.winner === 'player';
  const s = state.stats;
  const relicOffer = won && ui.relicOffer?.length
    ? `<h3>CHOOSE A RELIC (24 to collect)</h3><div class="relic-row">${ui.relicOffer.map((r) => `<button class="relic-btn" data-relic="${r.id}"><b>🏮 ${r.name}</b><small>${r.text}</small></button>`).join('')}</div>`
    : '';
  return `<div class="end-screen ${won ? 'win' : 'loss'}">
    <div class="end-emoji">${won ? '🏆🏮🎆' : '🌑🕯️🌑'}</div>
    <h1>${won ? 'VICTORY — THE LANTERN STAYS LIT' : 'DEFEAT — YOUR LANTERN GOES DARK'}</h1>
    <p class="end-sub">${won ? `You beat ${state.rival.face} ${state.rival.name} with ♥ ${state.player.life} to spare.` : `${state.rival.face} ${state.rival.name} wins: “${state.rival.taunt}”`}</p>
    <div class="stat-grid">
      <div><b>${state.turn}</b><small>turns</small></div>
      <div><b>${s.played}</b><small>cards played</small></div>
      <div><b>${s.slain}</b><small>cards slain</small></div>
      <div><b>${s.damage}</b><small>damage dealt</small></div>
      <div><b>${state.player.score}</b><small>score</small></div>
      <div><b>${state.player.life} ♥</b><small>your life</small></div>
      <div><b>${state.enemy.life} ♥</b><small>rival life</small></div>
      <div><b>${ui.progress}</b><small>campaign</small></div>
    </div>
    ${relicOffer}
    <div class="end-actions">
      <button id="rematch">↻ REMATCH</button>
      <button id="next-duel">${won ? '▶ NEXT DUEL' : '▶ TRY AGAIN'}</button>
      <button id="to-title">TITLE</button>
    </div>
    <div class="axes">${AXES}</div>
  </div>`;
}
