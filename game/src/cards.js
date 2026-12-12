// Card pool for Cindergate Descent: every card the run can draft.
export const CARD_POOL = [
  { id:'ember-strike', name:'Ember Strike', cost:1, type:'Attack', icon:'⚔', hue:18,
    text:'Deal 7 damage.', dmg:7 },
  { id:'ash-guard', name:'Ash Guard', cost:1, type:'Skill', icon:'⛨', hue:210,
    text:'Gain 6 Block.', block:6 },
  { id:'twin-flame', name:'Twin Flame', cost:1, type:'Attack', icon:'♨', hue:32,
    text:'Deal 4 damage twice.', dmg:4, hits:2 },
  { id:'cinder-wall', name:'Cinder Wall', cost:2, type:'Skill', icon:'▦', hue:200,
    text:'Gain 13 Block.', block:13 },
  { id:'kindle', name:'Kindle', cost:0, type:'Skill', icon:'✦', hue:48,
    text:'Gain 1 Energy. Draw 1 card.', energy:1, draw:1 },
  { id:'pyre-blast', name:'Pyre Blast', cost:2, type:'Attack', icon:'☄', hue:8,
    text:'Deal 16 damage.', dmg:16 },
  { id:'smoke-step', name:'Smoke Step', cost:1, type:'Skill', icon:'≋', hue:170,
    text:'Gain 4 Block. Draw 1 card.', block:4, draw:1 },
  { id:'searing-brand', name:'Searing Brand', cost:1, type:'Attack', icon:'♜', hue:350,
    text:'Deal 5 damage. Apply 3 Burn.', dmg:5, burn:3 },
  { id:'bellows', name:'Bellows', cost:1, type:'Power', icon:'♬', hue:280,
    text:'Your attacks deal +2 damage this combat.', strength:2 },
  { id:'glass-dagger', name:'Glass Dagger', cost:0, type:'Attack', icon:'†', hue:190,
    text:'Deal 4 damage.', dmg:4 },
  { id:'coal-heart', name:'Coal Heart', cost:1, type:'Skill', icon:'♥', hue:340,
    text:'Heal 4 HP.', heal:4 },
  { id:'wildfire', name:'Wildfire', cost:2, type:'Attack', icon:'♨', hue:24,
    text:'Deal 9 damage to ALL enemies. Apply 2 Burn to all.', dmg:9, burn:2, all:true },
  { id:'iron-stance', name:'Iron Stance', cost:1, type:'Skill', icon:'♞', hue:220,
    text:'Gain 5 Block and 1 Energy next turn.', block:5, energyNext:1 },
  { id:'ashen-verdict', name:'Ashen Verdict', cost:3, type:'Attack', icon:'☠', hue:265,
    text:'Deal 26 damage.', dmg:26 },
  { id:'spark-scout', name:'Spark Scout', cost:0, type:'Skill', icon:'✧', hue:55,
    text:'Draw 2 cards.', draw:2 },
  { id:'molten-shield', name:'Molten Shield', cost:2, type:'Skill', icon:'⛉', hue:14,
    text:'Gain 10 Block. Deal 6 damage.', block:10, dmg:6 },
];
export function starterDeck() {
  const pick = id => ({ ...CARD_POOL.find(c => c.id === id) });
  return [
    pick('ember-strike'), pick('ember-strike'), pick('ember-strike'), pick('ember-strike'),
    pick('ash-guard'), pick('ash-guard'), pick('ash-guard'), pick('ash-guard'),
    pick('twin-flame'), pick('kindle'),
  ];
}
export function upgraded(card) {
  const c = { ...card, name: card.name + '+', upgraded: true };
  if (c.dmg) c.dmg += 3;
  if (c.block) c.block += 3;
  if (c.heal) c.heal += 3;
  if (c.burn) c.burn += 2;
  c.text = c.text.replace(/\d+/, m => String(Number(m) + 3));
  return c;
}
