// Enemy roster: each foe telegraphs its next move as an intent.
export const ENEMIES = {
  sootImp:   { name:'Soot Imp',        hp:26, icon:'♟', hue:260, moves:[['attack',6],['attack',8],['buff',2]] },
  ashHound:  { name:'Ash Hound',       hp:34, icon:'♞', hue:20,  moves:[['attack',9],['attack',7],['attack',11]] },
  cinderCult:{ name:'Cinder Cultist',  hp:30, icon:'♝', hue:330, moves:[['burn',3],['attack',8],['block',8]] },
  slagGolem: { name:'Slag Golem',      hp:48, icon:'♜', hue:200, moves:[['attack',11],['block',12],['attack',14]] },
  pyreWitch: { name:'Pyre Witch',      hp:40, icon:'♛', hue:285, moves:[['burn',4],['attack',10],['heal',8]] },
  gateWarden:{ name:'THE GATE WARDEN', hp:88, icon:'♚', hue:0,   moves:[['attack',13],['burn',5],['attack',16],['block',16]] },
};
export function makeEnemy(key, floor) {
  const base = ENEMIES[key];
  const hp = key === 'gateWarden' ? base.hp : Math.round(base.hp * (1 + floor * 0.045));
  return { key, name: base.name, icon: base.icon, hue: base.hue,
           hp, maxHp: hp, block: 0, burn: 0, strength: 0,
           moves: base.moves, moveIdx: 0, intent: null };
}
export function rollIntent(enemy, rng) {
  const [kind, value] = enemy.moves[Math.floor(rng() * enemy.moves.length)];
  enemy.intent = { kind, value };
  return enemy.intent;
}
export function intentLabel(intent) {
  if (!intent) return '';
  const icons = { attack:'⚔', block:'⛨', burn:'♨', buff:'▲', heal:'♥' };
  const words = { attack:'attacks for', block:'gains Block', burn:'burns you for',
                  buff:'gains Strength', heal:'heals' };
  return `${icons[intent.kind]} ${words[intent.kind]} ${intent.value}`;
}
