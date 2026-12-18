// 18 named rivals, each with a suit identity, a personality the AI
// plays by, and a taunt. The 60-duel campaign climbs them in tiers.

export const OPPONENTS = [
  ['Pip the Lamplighter', 'ember', 'reckless', 'Mind the flame, friend!'],
  ['Old Maren of the Docks', 'tide', 'patient', 'The tide always comes back.'],
  ['Bramble Jack', 'thorn', 'growing', 'Give me three turns, I dare you.'],
  ['Sister Nova', 'star', 'swift', 'Blink and the duel is mine.'],
  ['Captain Cinder', 'ember', 'reckless', 'Full sail into the fire!'],
  ['The Pearl Widow', 'tide', 'patient', 'Every pearl costs a drowning.'],
  ['Mother Bramble', 'thorn', 'growing', 'My garden eats knights.'],
  ['Comet Cass', 'star', 'swift', 'Catch me if the sky lets you.'],
  ['Kilnmaster Rho', 'ember', 'balanced', 'Heat, patience, then the hammer.'],
  ['Admiral Lowtide', 'tide', 'balanced', 'I have already won; you are catching up.'],
  ['The Hedge Witch', 'thorn', 'tricky', 'That card? Oh, that was a decoy.'],
  ['Astrologer Vey', 'star', 'tricky', 'The stars filed your defeat yesterday.'],
  ['Empress Ashveil', 'ember', 'balanced', 'Kneel, or burn politely.'],
  ['King of the Ninth Wave', 'tide', 'patient', 'Eight waves were warnings.'],
  ['The Worldroot', 'thorn', 'growing', 'I was old when your lantern was lit.'],
  ['Queen of Orbits', 'star', 'swift', 'Everything falls toward me.'],
  ['The First Lamplighter', 'ember', 'reckless', 'I lit the first duel. I will end yours.'],
  ['Keeper of the Last Lantern', 'star', 'balanced', 'One light remains. It is not yours.'],
].map(([name, suit, style, taunt], i) => ({
  id: `rival-${i + 1}`,
  name,
  suit,
  style,
  taunt,
  tier: 1 + Math.floor(i / 6),
  lifeBonus: Math.floor(i / 3) * 2,
  face: ['🪔', '⚓', '🌿', '✨', '🔥', '🦪', '🌹', '☄️', '🏺', '🌊', '🧙', '🔭', '👑', '🐚', '🌳', '🪐', '🕯️', '🏮'][i],
}));

// 60 campaign duels: 18 rivals across escalating tiers, then rematches
// with modifiers, ending at the Keeper under Mythic rules.
export function campaignDuel(index) {
  const rival = OPPONENTS[index % OPPONENTS.length];
  const lap = Math.floor(index / OPPONENTS.length);
  const modifiers = ['None', 'Rival +4 life', 'Rival starts with a Guard', 'Your energy -1 turn 1', 'Finale: Mythic rules'];
  return {
    number: index + 1,
    rival,
    lap: lap + 1,
    modifier: index === 59 ? modifiers[4] : modifiers[Math.min(lap, 3)],
    difficulty: index >= 54 ? 'mythic' : index >= 36 ? 'stern' : index >= 18 ? 'fair' : 'kind',
  };
}

export const CAMPAIGN_LENGTH = 60;
