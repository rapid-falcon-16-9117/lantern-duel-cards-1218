// Lantern Duel card catalogue: 72 unique cards, 4 suits x 18 ranks,
// 8 keywords, 24 relics. Every card is generated from suit + rank so
// the whole pool is data, not hand-typed duplicates.

export const SUITS = [
  { id: 'ember', name: 'Ember', icon: '◆', color: '#ff7a3c', dark: '#7a2d10', trait: 'burns bright, hits hard' },
  { id: 'tide', name: 'Tide', icon: '●', color: '#39c2e8', dark: '#0d4a63', trait: 'deep health, steady flow' },
  { id: 'thorn', name: 'Thorn', icon: '▲', color: '#7dd957', dark: '#2c5c1c', trait: 'grows every turn it lives' },
  { id: 'star', name: 'Star', icon: '★', color: '#ffd94d', dark: '#6e5410', trait: 'swift light, strikes first' },
];

export const KEYWORDS = [
  { id: 'guard', name: 'Guard', icon: '🛡', text: 'Enemies must strike this lane first: +2 health while defending.' },
  { id: 'swift', name: 'Swift', icon: '⚡', text: 'Strikes first in combat; a slain foe never strikes back.' },
  { id: 'pierce', name: 'Pierce', icon: '➤', text: 'Excess damage past a slain foe spills onto the enemy hero.' },
  { id: 'mend', name: 'Mend', icon: '✚', text: 'On play: restore 3 health to your hero.' },
  { id: 'spark', name: 'Spark', icon: '✦', text: 'On play: deal 2 damage to the enemy hero.' },
  { id: 'shield', name: 'Shield', icon: '⬟', text: 'The first damage this card takes each duel is negated.' },
  { id: 'bloom', name: 'Bloom', icon: '❀', text: 'At the start of your turn: +1 attack, +1 health.' },
  { id: 'drain', name: 'Drain', icon: '☾', text: 'Damage this card deals also heals your hero.' },
];

const RANK_NAMES = {
  ember: ['Cinder Imp', 'Coal Sprite', 'Ash Runner', 'Ember Hound', 'Flame Juggler', 'Kiln Keeper', 'Pyre Dancer', 'Magma Ram', 'Cinder Knight', 'Blaze Herald', 'Furnace Golem', 'Phoenix Chick', 'Wildfire Sage', 'Ember Dragon', 'Sunforge Titan', 'Ashen Queen', 'First Flame', 'Heart of the Kiln'],
  tide: ['Puddle Newt', 'Mist Fisher', 'Brook Singer', 'Tide Pup', 'Reef Guard', 'Wave Rider', 'Pearl Diver', 'Storm Eel', 'Coral Knight', 'Moonpool Sage', 'Kelp Giant', 'Siren of Shallows', 'Abyss Lantern', 'Tidal Leviathan', 'Drowned King', 'Mother of Currents', 'The Ninth Wave', 'Heart of the Deep'],
  thorn: ['Seedling', 'Bramble Mouse', 'Moss Sprite', 'Thorn Pup', 'Vine Weaver', 'Hedge Knight', 'Pollen Witch', 'Root Stalker', 'Briar Champion', 'Elder Sapling', 'Thornback Bear', 'Grove Warden', 'Nightshade Queen', 'Worldroot Avatar', 'Ancient Treant', 'Queen of Briars', 'The First Seed', 'Heart of the Grove'],
  star: ['Dust Mote', 'Comet Pup', 'Twinkle Scout', 'Moon Moth', 'Star Slinger', 'Orbit Keeper', 'Nova Sprite', 'Eclipse Dancer', 'Constellation Knight', 'Aurora Herald', 'Gravity Sage', 'Falling Star', 'Celestial Archer', 'Nebula Dragon', 'Supernova Titan', 'Queen of Orbits', 'The Brightest Point', 'Heart of the Sky'],
};

function statsFor(suitIndex, rank) {
  // rank 0..17 -> cost 1..9, attack/health shaped by suit identity.
  const cost = 1 + Math.floor(rank / 2);
  const budget = 2 + rank + Math.floor(rank / 3);
  const lean = [0.62, 0.38, 0.48, 0.58][suitIndex]; // attack share of budget
  const attack = Math.max(1, Math.round(budget * lean));
  const health = Math.max(1, budget - attack + (rank % 3 === 2 ? 1 : 0));
  return { cost, attack, health };
}

export function buildCatalogue() {
  const cards = [];
  SUITS.forEach((suit, si) => {
    for (let rank = 0; rank < 18; rank++) {
      const s = statsFor(si, rank);
      const keyword = KEYWORDS[(rank * 3 + si * 5) % KEYWORDS.length];
      cards.push({
        id: `${suit.id}-${rank + 1}`,
        name: RANK_NAMES[suit.id][rank],
        suit: suit.id,
        suitName: suit.name,
        icon: suit.icon,
        color: suit.color,
        dark: suit.dark,
        rank: rank + 1,
        cost: s.cost,
        attack: s.attack,
        health: s.health,
        keyword: keyword.id,
        keywordName: keyword.name,
        keywordIcon: keyword.icon,
        keywordText: keyword.text,
        rarity: rank >= 15 ? 'Legendary' : rank >= 11 ? 'Epic' : rank >= 6 ? 'Rare' : 'Common',
      });
    }
  });
  return cards;
}

export const CATALOGUE = buildCatalogue();
export const cardById = (id) => CATALOGUE.find((c) => c.id === id);

export const RELICS = [
  ['Paper Lantern', '+2 hero health at duel start'], ['Oil Flask', 'Your Ember cards cost 1 less (min 1)'],
  ['Moon Mirror', 'Draw an extra card on turn 1'], ['Thorn Crown', 'Your Thorn cards enter with +1 health'],
  ['Tide Pearl', 'Heal 1 at the start of your turn'], ['Star Compass', 'Your Star cards gain Swift'],
  ['Ember Bell', 'Spark also hits the facing card for 1'], ['Root Charm', 'Bloom also heals your hero 1'],
  ['Glass Shield', 'Your hero negates the first 3 damage'], ['Duelist Coin', 'Start with +1 energy on turn 1'],
  ['Sailor Knot', 'Your Tide cards enter with +1 attack'], ['Ash Vial', 'When your card dies, deal 1 to enemy hero'],
  ['Night Market Pass', 'Hand limit +2'], ['Brass Key', 'Campaign rewards offer 4 relics'],
  ['Frozen Candle', 'Enemy energy -1 on their first turn'], ['Honeycomb', 'Mend restores +2 more'],
  ['Iron Petal', 'Guard cards gain +2 more health'], ['Comet Tail', 'Pierce spills +1 extra'],
  ['Deep Lantern', 'See the enemy hand face-up'], ['Gardener Gloves', 'Draw a card when a Bloom grows'],
  ['Storm Drum', 'Your first card each turn costs 1 less'], ['Quiet Bell', 'Drain heals +1 more'],
  ['Golden Wick', '+10 score per win'], ['Last Lantern', 'Survive lethal once at 1 health'],
].map(([name, text], i) => ({ id: `relic-${i + 1}`, name, text }));

export const MODES = [
  { id: 'campaign', name: 'Campaign Ladder', text: '60 duels up the lantern stairs' },
  { id: 'quick', name: 'Quick Duel', text: 'One duel, any of 18 rivals' },
  { id: 'endless', name: 'Endless Night', text: 'Win, draft a relic, face a stronger rival' },
];

export const DIFFICULTIES = [
  { id: 'kind', name: 'Kind', enemyLife: 24, enemyEnergy: 0, aiSkill: 0.35 },
  { id: 'fair', name: 'Fair', enemyLife: 30, enemyEnergy: 0, aiSkill: 0.65 },
  { id: 'stern', name: 'Stern', enemyLife: 36, enemyEnergy: 1, aiSkill: 0.85 },
  { id: 'mythic', name: 'Mythic', enemyLife: 44, enemyEnergy: 1, aiSkill: 1 },
];
