// Cindergate Descent — a complete roguelike deckbuilder in the browser.
// Descend 7 floors of branching rooms, draft cards after every fight,
// rest or upgrade at campfires, and break the Gate Warden at the bottom.
import { CARD_POOL, starterDeck, upgraded } from './cards.js';
import { makeEnemy, rollIntent, intentLabel } from './enemies.js';
import { generateMap, roomById, ROOM_ICONS, ROOM_NAMES } from './map.js';
import { sfx } from './audio.js';

const app = document.getElementById('app');
const params = new URLSearchParams(location.search);
let seed = Number(params.get('seed') || 7);
function rng() { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; }
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

/* Relics: named treasures from elites and strange doors, shown in the HUD. */
const RELICS = [
  { id: 'ember-crown', icon: '♛', name: 'Ember Crown', text: '+1 Energy on turn 1 of every fight' },
  { id: 'ashen-aegis', icon: '⛨', name: 'Ashen Aegis', text: 'Start every fight with 8 Block' },
  { id: 'coal-phoenix', icon: '♨', name: 'Coal Phoenix', text: 'Heal 6 HP after every victory' },
  { id: 'bellows-heart', icon: '♥', name: 'Bellows Heart', text: '+1 Strength in every fight' },
  { id: 'gilded-ember', icon: '◉', name: 'Gilded Ember', text: '+12 gold after every victory' },
  { id: 'scouts-lantern', icon: '✦', name: "Scout's Lantern", text: 'Draw 6 cards on turn 1 instead of 5' },
];
const hasRelic = id => S.relics.some(r => r.id === id);
function grantRelic() {
  const left = RELICS.filter(r => !hasRelic(r.id));
  if (!left.length) return null;
  const relic = left[Math.floor(rng() * left.length)];
  S.relics.push(relic);
  return relic;
}

const S = {
  screen: 'title', hp: 80, maxHp: 80, gold: 50, deck: starterDeck(), relics: [],
  floors: null, current: null, available: [],
  combat: null, reward: null, log: [], kills: 0, turn: 0,
};

function newRun() {
  seed = Number(params.get('seed') || Math.floor(Math.random() * 1e9));
  S.hp = S.maxHp = 80; S.gold = 50; S.deck = starterDeck(); S.kills = 0; S.relics = [];
  S.floors = generateMap(rng); S.current = null;
  S.available = S.floors[0].map(r => r.id);
  S.screen = 'map'; render();
}
function topbar() {
  const relics = S.relics.length
    ? S.relics.map(r => `<span class="relic" title="${r.name}: ${r.text}">${r.icon} ${r.name}</span>`).join('')
    : '<span class="relic empty">No relics yet — beat an elite</span>';
  return `<div class="topbar"><div class="logo">♨ CINDERGATE DESCENT</div>
    <span class="stat hpstat">♥ HP <b>${S.hp}/${S.maxHp}</b>
      <span class="minibar"><span style="width:${Math.max(0, S.hp / S.maxHp * 100)}%"></span></span></span>
    <span class="stat">◉ Gold <b>${S.gold}</b></span>
    <span class="stat">▦ Deck <b>${S.deck.length} cards</b></span>
    <span class="stat">☠ Foes felled <b>${S.kills}</b></span>
    <span class="relics">${relics}</span></div>`;
}
function hookBanner() {
  return `<div class="hook">⚔ Draft a card after EVERY fight &nbsp;·&nbsp; 👁 Read every enemy intent &nbsp;·&nbsp; ♚ Break the Gate Warden on floor 7</div>`;
}
function cardHtml(card, i, opts = {}) {
  const dis = opts.disabled ? ' disabled' : '';
  const sel = opts.selected ? ' selected' : '';
  return `<div class="card${dis}${sel}" style="--hue:${card.hue}" data-card="${i}">
    <div class="cost">${card.cost}</div><div class="cname">${card.name}</div>
    <div class="cicon">${card.icon}</div><div class="ctype">${card.type}</div>
    <div class="ctext">${card.text}</div></div>`;
}

/* ---------------- screens ---------------- */
function renderTitle() {
  app.innerHTML = `${topbar()}${hookBanner()}
    <div class="bigresult"><div class="glyph">♚</div>
    <h2>Cindergate Descent</h2>
    <p class="sub big">7 FLOORS · 1 DECK YOU DRAFT CARD BY CARD · 1 GATE WARDEN</p>
    <p class="sub">Seven floors of branching rooms. Draft a deck card by card,<br>
    read every enemy's intent, collect named relics, and break the Gate Warden below.</p>
    <button class="btn" id="startBtn">Begin the Descent</button>
    <p class="sub" style="margin-top:16px">Click a glowing room · click a card, then its target ·
    3 Energy each turn · keys 1–9 play cards, Space ends turn</p></div>`;
  document.getElementById('startBtn').onclick = () => { sfx.play(); newRun(); };
}
function renderMap() {
  const H = 560;
  let lines = '';
  for (const row of S.floors) for (const r of row) for (const nid of r.next) {
    const t = roomById(S.floors, nid);
    lines += `<line x1="${r.x * 760}" y1="${H - 40 - r.y * (H - 90)}"
      x2="${t.x * 760}" y2="${H - 40 - t.y * (H - 90)}"
      stroke="rgba(255,170,90,.45)" stroke-width="3" stroke-dasharray="7 6"/>`;
  }
  let rooms = '';
  for (const row of S.floors) for (const r of row) {
    const avail = S.available.includes(r.id);
    rooms += `<div class="room ${r.kind === 'boss' ? 'boss' : ''} ${avail ? 'avail' : ''} ${r.done ? 'done' : ''}"
      style="left:${r.x * 100}%;top:${(1 - r.y) * 86 + 7}%" data-room="${r.id}"
      title="${ROOM_NAMES[r.kind]}">${ROOM_ICONS[r.kind]}<small>${ROOM_NAMES[r.kind]}</small></div>`;
  }
  app.innerHTML = `${topbar()}
    <h2 class="screen-title">Choose your road down</h2>
    <p class="sub">⚔ battle &nbsp; ☠ elite (richer draft) &nbsp; ♨ rest: heal or upgrade &nbsp;
    ? strange door &nbsp; ♚ the Gate Warden ends the run</p>
    <div class="mapwrap"><svg viewBox="0 0 760 ${H}" preserveAspectRatio="none">${lines}</svg>${rooms}</div>`;
  app.querySelectorAll('.room.avail').forEach(el =>
    el.onclick = () => enterRoom(roomById(S.floors, el.dataset.room)));
}
function enterRoom(room) {
  S.current = room; sfx.draw();
  if (room.kind === 'rest') { S.screen = 'rest'; render(); return; }
  if (room.kind === 'event') { S.screen = 'event'; render(); return; }
  startCombat(room);
}
function finishRoom() {
  const room = S.current; room.done = true;
  S.available = room.next.slice();
  S.screen = 'map'; render();
}

/* ---------------- combat ---------------- */
function startCombat(room) {
  const f = room.floor;
  let foes;
  if (room.kind === 'boss') foes = [makeEnemy('gateWarden', f)];
  else if (room.kind === 'elite') foes = [makeEnemy(f < 3 ? 'slagGolem' : 'pyreWitch', f), makeEnemy('sootImp', f)];
  else {
    const pool = ['sootImp', 'ashHound', 'cinderCult'];
    foes = [makeEnemy(pool[Math.floor(rng() * 3)], f)];
    if (f >= 2 && rng() < 0.65) foes.push(makeEnemy(pool[Math.floor(rng() * 3)], f));
    if (f >= 4 && rng() < 0.4) foes.push(makeEnemy('ashHound', f));
  }
  S.combat = { foes, draw: shuffle(S.deck.map(c => ({ ...c }))), hand: [], discard: [],
               energy: 3 + (hasRelic('ember-crown') ? 1 : 0),
               block: hasRelic('ashen-aegis') ? 8 : 0,
               strength: hasRelic('bellows-heart') ? 1 : 0,
               energyNext: 0, selected: -1, busy: false };
  S.turn = 1; S.log = [`${ROOM_NAMES[room.kind]} — read the intents, then strike.`];
  foes.forEach(e => rollIntent(e, rng));
  drawCards(hasRelic('scouts-lantern') ? 6 : 5); S.screen = 'combat'; render();
}
function drawCards(n) {
  const c = S.combat;
  for (let i = 0; i < n; i++) {
    if (!c.draw.length) { c.draw = shuffle(c.discard); c.discard = []; }
    if (c.draw.length) c.hand.push(c.draw.pop());
  }
}
function damage(target, amount, isHero) {
  let left = amount;
  if (target.block > 0) { const absorbed = Math.min(target.block, left); target.block -= absorbed; left -= absorbed; }
  target.hp -= left;
  return left;
}
function playCard(i, targetIdx) {
  const c = S.combat, card = c.hand[i];
  if (!card || c.busy || card.cost > c.energy) return;
  const needsTarget = (card.dmg || card.burn) && !card.all;
  if (needsTarget && targetIdx == null) { c.selected = c.selected === i ? -1 : i; render(); return; }
  c.energy -= card.cost; c.hand.splice(i, 1); c.discard.push(card); c.selected = -1;
  sfx.play();
  const targets = card.all ? c.foes.filter(e => e.hp > 0)
    : needsTarget ? [c.foes[targetIdx]] : [];
  for (const t of targets) {
    const hits = card.hits || 1;
    for (let h = 0; h < hits; h++) if (card.dmg) {
      const dealt = damage(t, card.dmg + c.strength);
      S.log.unshift(`${card.name} hits ${t.name} for ${dealt}.`); sfx.hit();
    }
    if (card.burn) { t.burn += card.burn; S.log.unshift(`${t.name} burns (${t.burn}).`); }
  }
  if (card.block) { c.block += card.block; S.log.unshift(`You gain ${card.block} Block.`); sfx.block(); }
  if (card.heal) { S.hp = Math.min(S.maxHp, S.hp + card.heal); S.log.unshift(`You heal ${card.heal} HP.`); sfx.heal(); }
  if (card.energy) c.energy += card.energy;
  if (card.energyNext) c.energyNext += card.energyNext;
  if (card.strength) { c.strength += card.strength; S.log.unshift(`Strength +${card.strength}.`); }
  if (card.draw) { drawCards(card.draw); sfx.draw(); }
  checkCombatEnd(); render();
}
function endTurn() {
  const c = S.combat; if (!c || c.busy) return;
  c.busy = true; c.discard.push(...c.hand); c.hand = []; c.selected = -1; render();
  let delay = 350;
  for (const e of c.foes) {
    if (e.hp <= 0) continue;
    setTimeout(() => {
      if (e.burn > 0) { e.hp -= e.burn; S.log.unshift(`${e.name} takes ${e.burn} Burn.`); e.burn = Math.max(0, e.burn - 1); }
      if (e.hp > 0) {
        const { kind, value } = e.intent;
        if (kind === 'attack') {
          const dealt = damage({ get block() { return c.block; }, set block(v) { c.block = v; },
                                 get hp() { return S.hp; }, set hp(v) { S.hp = v; } }, value + e.strength, true);
          S.log.unshift(`${e.name} attacks — you take ${dealt}.`); sfx.hit();
        } else if (kind === 'block') { e.block += value; S.log.unshift(`${e.name} gains ${value} Block.`); }
        else if (kind === 'burn') { const dealt = damage({ get block() { return c.block; }, set block(v) { c.block = v; },
                                 get hp() { return S.hp; }, set hp(v) { S.hp = v; } }, value, true);
          S.log.unshift(`${e.name} scorches you for ${dealt}.`); }
        else if (kind === 'buff') { e.strength += value; S.log.unshift(`${e.name} grows stronger (+${value}).`); }
        else if (kind === 'heal') { e.hp = Math.min(e.maxHp, e.hp + value); S.log.unshift(`${e.name} heals ${value}.`); }
      }
      render();
    }, delay);
    delay += 550;
  }
  setTimeout(() => {
    c.busy = false;
    if (S.hp <= 0) { S.screen = 'lose'; sfx.lose(); render(); return; }
    if (checkCombatEnd()) { render(); return; }
    S.turn++; c.block = 0; c.energy = 3 + c.energyNext; c.energyNext = 0;
    c.foes.forEach(e => { if (e.hp > 0) rollIntent(e, rng); });
    drawCards(5); sfx.draw(); render();
  }, delay + 250);
}
function checkCombatEnd() {
  const c = S.combat;
  if (S.hp <= 0) { S.screen = 'lose'; sfx.lose(); return true; }
  if (c.foes.every(e => e.hp <= 0)) {
    S.kills += c.foes.length;
    if (S.current.kind === 'boss') { S.screen = 'win'; sfx.win(); return true; }
    const goldWon = (S.current.kind === 'elite' ? 55 : 24 + Math.floor(rng() * 14))
      + (hasRelic('gilded-ember') ? 12 : 0);
    S.gold += goldWon;
    const healed = hasRelic('coal-phoenix') ? Math.min(6, S.maxHp - S.hp) : 0;
    S.hp += healed;
    const relic = S.current.kind === 'elite' ? grantRelic() : null;
    const pool = shuffle(CARD_POOL.slice());
    S.reward = { gold: goldWon, healed, relic, cards: pool.slice(0, 3).map(x => ({ ...x })) };
    S.screen = 'reward'; sfx.win(); return true;
  }
  return false;
}
function renderCombat() {
  const c = S.combat;
  const foes = c.foes.map((e, i) => e.hp <= 0 ? '' : `
    <div class="enemy ${e.key === 'gateWarden' ? 'boss' : ''} ${c.selected >= 0 ? 'targetable' : ''}" data-enemy="${i}">
      <div class="intent">${intentLabel(e.intent)}</div>
      <div class="portrait" style="--hue:${e.hue}">${e.icon}</div>
      <div class="nameplate">${e.name}</div>
      <div class="hpbar"><div class="hpfill" style="width:${Math.max(0, e.hp / e.maxHp * 100)}%"></div>
      <div class="hptext">${e.hp} / ${e.maxHp} HP</div></div>
      <div class="badges">${e.block ? `⛨ ${e.block} Block ` : ''}${e.burn ? `♨ ${e.burn} Burn ` : ''}${e.strength ? `▲ +${e.strength} Str` : ''}</div>
    </div>`).join('');
  const hand = c.hand.map((card, i) =>
    cardHtml(card, i, { disabled: card.cost > c.energy || c.busy, selected: c.selected === i })).join('');
  const isBoss = S.current && S.current.kind === 'boss';
  app.innerHTML = `${topbar()}
    ${isBoss ? '<div class="bossbanner">♚ FINAL BOSS — THE GATE WARDEN ♚</div>' : hookBanner()}
    <div class="arena">
      <div class="hero">
        <div class="intent">Turn ${S.turn} · your move</div>
        <div class="portrait" style="--hue:32">♜</div>
        <div class="nameplate">The Ember Knight</div>
        <div class="hpbar hero-hp"><div class="hpfill" style="width:${S.hp / S.maxHp * 100}%"></div>
        <div class="hptext">♥ ${S.hp} / ${S.maxHp} HP</div></div>
        <div class="badges">${c.block ? `⛨ ${c.block} Block ` : ''}${c.strength ? `▲ +${c.strength} Strength` : ''}</div>
      </div>
      <div style="display:flex;gap:26px;align-items:flex-end">${foes}</div>
    </div>
    <div class="handbar">
      <div class="pile"><div class="stack">${c.draw.length}</div>Draw pile</div>
      <div class="energy"><span class="num">${c.energy}</span><small>ENERGY</small></div>
      <div class="hand">${hand || '<p class="sub">Hand empty — end your turn.</p>'}</div>
      <div class="pile"><div class="stack">${c.discard.length}</div>Discard</div>
      <button class="btn" id="endBtn" ${c.busy ? 'disabled' : ''}>End Turn ⏵</button>
    </div>
    <div class="log">${c.selected >= 0 ? 'Choose a target for <b>' + c.hand[c.selected].name + '</b>.' : (S.log[0] || '')}</div>`;
  app.querySelectorAll('.card').forEach(el => el.onclick = () => playCard(Number(el.dataset.card), null));
  app.querySelectorAll('.enemy').forEach(el => el.onclick = () => {
    if (c.selected >= 0) playCard(c.selected, Number(el.dataset.enemy));
  });
  document.getElementById('endBtn').onclick = endTurn;
}

/* ---------------- reward / rest / event / end ---------------- */
function renderReward() {
  const r = S.reward;
  app.innerHTML = `${topbar()}
    <h2 class="screen-title">Victory — draft a card</h2>
    <div class="rewardstrip">
      <span>◉ +${r.gold} gold → <b>${S.gold}</b></span>
      <span>♥ HP <b>${S.hp}/${S.maxHp}</b>${r.healed ? ` (+${r.healed} Coal Phoenix)` : ''}</span>
      <span>▦ Deck <b>${S.deck.length} cards</b></span>
      <span>☠ Foes felled <b>${S.kills}</b></span>
      ${r.relic ? `<span class="newrelic">✦ NEW RELIC: ${r.relic.icon} ${r.relic.name} — ${r.relic.text}</span>` : ''}
    </div>
    <p class="sub">Add one card to your deck, or skip to keep it lean.</p>
    <div class="choices">${S.reward.cards.map((card, i) => cardHtml(card, i)).join('')}</div>
    <div class="center"><button class="btn" id="skipBtn">Skip — keep the deck lean</button></div>`;
  app.querySelectorAll('.card').forEach(el => el.onclick = () => {
    S.deck.push(S.reward.cards[Number(el.dataset.card)]); sfx.play(); finishRoom();
  });
  document.getElementById('skipBtn').onclick = finishRoom;
}
function renderRest() {
  const healAmt = Math.round(S.maxHp * 0.35);
  app.innerHTML = `${topbar()}
    <h2 class="screen-title">♨ Rest Site</h2>
    <p class="sub">Embers crackle. Rest to heal ${healAmt} HP, or forge one card into its stronger form.</p>
    <div class="choices">
      <button class="btn" id="healBtn">Rest — heal ${healAmt} HP</button>
      <button class="btn" id="forgeBtn">Forge — upgrade a card</button>
    </div><div id="forgeArea"></div>`;
  document.getElementById('healBtn').onclick = () => {
    S.hp = Math.min(S.maxHp, S.hp + healAmt); sfx.heal(); finishRoom();
  };
  document.getElementById('forgeBtn').onclick = () => {
    const area = document.getElementById('forgeArea');
    area.innerHTML = `<p class="sub">Choose a card to upgrade:</p>
      <div class="deckgrid">${S.deck.map((card, i) => cardHtml(card, i, { disabled: card.upgraded })).join('')}</div>`;
    area.querySelectorAll('.card').forEach(el => el.onclick = () => {
      const i = Number(el.dataset.card);
      if (!S.deck[i].upgraded) { S.deck[i] = upgraded(S.deck[i]); sfx.play(); finishRoom(); }
    });
  };
}
function renderEvent() {
  app.innerHTML = `${topbar()}
    <h2 class="screen-title">? The Strange Door</h2>
    <p class="sub">Behind it, a fountain of liquid fire. Drink deep — or take the coffer beside it (a named relic sleeps inside).</p>
    <div class="choices">
      <button class="btn" id="drinkBtn">Drink — heal 18, lose 4 max HP</button>
      <button class="btn" id="cofferBtn">Coffer — ◉ 40 gold + a relic</button>
    </div>`;
  document.getElementById('drinkBtn').onclick = () => {
    S.maxHp -= 4; S.hp = Math.min(S.maxHp, S.hp + 18); sfx.heal(); finishRoom();
  };
  document.getElementById('cofferBtn').onclick = () => { S.gold += 40; grantRelic(); sfx.play(); finishRoom(); };
}
function renderEnd(won) {
  app.innerHTML = `${topbar()}
    <div class="bigresult"><div class="glyph">${won ? '♛' : '☠'}</div>
    <h2>${won ? 'The Gate Stands Open' : 'The Descent Claims You'}</h2>
    <p class="sub">${won
      ? `The Gate Warden crumbles to ash. You felled ${S.kills} foes with a ${S.deck.length}-card deck and ◉ ${S.gold} gold to spare.`
      : `You fell on floor ${(S.current ? S.current.floor + 1 : 1)} after felling ${S.kills} foes. The deck you drafted: ${S.deck.length} cards.`}</p>
    <button class="btn" id="againBtn">Descend Again</button></div>`;
  document.getElementById('againBtn').onclick = newRun;
}

function render() {
  ({ title: renderTitle, map: renderMap, combat: renderCombat, reward: renderReward,
     rest: renderRest, event: renderEvent,
     win: () => renderEnd(true), lose: () => renderEnd(false) })[S.screen]();
}
document.addEventListener('keydown', e => {
  if (S.screen !== 'combat') return;
  if (e.code === 'Space') { e.preventDefault(); endTurn(); }
  const n = Number(e.key);
  if (n >= 1 && n <= 9) playCard(n - 1, null);
});

/* Screenshot staging: ?shot=map|combat|reward|boss builds a real mid-run state. */
const shot = params.get('shot');
if (shot) {
  newRun();
  if (shot === 'combat' || shot === 'boss' || shot === 'reward') {
    S.deck.push({ ...CARD_POOL[11] }, { ...CARD_POOL[8] }, { ...CARD_POOL[13] });
    S.hp = 62; S.gold = 117; S.kills = 6;
    S.relics = [RELICS[0], RELICS[1], RELICS[3]];
    const room = shot === 'boss' ? S.floors[6][0]
      : (S.floors[3].find(r => r.kind === 'battle' || r.kind === 'elite') || S.floors[3][0]);
    if (shot !== 'boss') room.kind = 'elite';
    S.floors.flat().forEach(r => { if (r.floor < room.floor) r.done = true; });
    S.current = room;
    startCombat(room);
    if (shot === 'reward') {
      S.reward = { gold: 67, healed: 6, relic: RELICS[2], cards: [CARD_POOL[5], CARD_POOL[11], CARD_POOL[13]].map(c => ({ ...c })) };
      S.screen = 'reward'; render();
    }
  }
} else render();
