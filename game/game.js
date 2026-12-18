'use strict';
/* Pondlight League — an original, offline card battler.
   Lead Captain Duck through a 3-rival campaign: draft a card after every win,
   chain Ripple combos, and dethrone King Mudbeak. */

const CARDS = {
  emberImp:      {name:'Puddle Imp',        cost:1, type:'creature', element:'fire',   glyph:'🦟', atk:2, hp:1, keywords:['Rush'],            text:'Rush. Small wings, big opinions.'},
  tideSprite:    {name:'Bubble Sprite',      cost:1, type:'creature', element:'water',  glyph:'🫧', atk:1, hp:3, keywords:[],                  text:'When played, draw a card.', onPlay:'draw'},
  thornCub:      {name:'Bramble Cub',        cost:2, type:'creature', element:'nature', glyph:'🦔', atk:2, hp:3, keywords:['Guard'],           text:'Guard. Small, brave, thorny.'},
  stoneSentinel: {name:'Pebble Turtle',   cost:2, type:'creature', element:'earth',  glyph:'🐢', atk:1, hp:5, keywords:['Guard'],           text:'Guard. It has never blinked.'},
  voidAcolyte:   {name:'Moon Moth',     cost:2, type:'creature', element:'shadow', glyph:'🦋', atk:3, hp:2, keywords:['Drain'],           text:'Drain. It drinks the dark.'},
  stormHawk:     {name:'Kite Hawk',       cost:3, type:'creature', element:'storm',  glyph:'🪁', atk:3, hp:2, keywords:['Rush'],            text:'Rush. Thunder arrives first.'},
  frostKnight:   {name:'Sir Quacksalot',     cost:3, type:'creature', element:'water',  glyph:'🦆', atk:2, hp:5, keywords:['Shield'],          text:'Shield. A duck in shining armour.'},
  flameDancer:   {name:'Firefly Dancer',     cost:3, type:'creature', element:'fire',   glyph:'✨', atk:4, hp:3, keywords:[],                  text:'Every step leaves a cinder.'},
  groveGuardian: {name:'Old Willow',   cost:4, type:'creature', element:'nature', glyph:'🌳', atk:3, hp:6, keywords:['Guard'],           text:'Guard. When played, heal your hero 3.', onPlay:'heal3'},
  shadowReaper:  {name:'Sly Fox',    cost:4, type:'creature', element:'shadow', glyph:'🦊', atk:5, hp:3, keywords:['Venom'],           text:'Venom. One touch is enough.'},
  crystalGolem:  {name:'Boulder Badger',    cost:5, type:'creature', element:'earth',  glyph:'🦡', atk:4, hp:7, keywords:['Shield'],          text:'Shield. A mountain that learned to walk.'},
  phoenix:       {name:'Sunrise Phoenix',      cost:6, type:'creature', element:'fire',   glyph:'🐦‍🔥', atk:6, hp:5, keywords:['Rush'],            text:'Rush. When played, splash 1 to all rival critters.', onPlay:'splash1'},
  tideLeviathan: {name:'Grandma Whale',   cost:7, type:'creature', element:'water',  glyph:'🐳', atk:7, hp:8, keywords:['Guard'],           text:'Guard. The deep stands up.'},
  starDragon:    {name:'Aurora Dragon',  cost:8, type:'creature', element:'star',   glyph:'🐉', atk:8, hp:7, keywords:['Shield','Rush'],   text:'Shield, Rush. It naps on rainbows.'},
  spark:         {name:'Pebble Toss',     cost:1, type:'spell',    element:'fire',   glyph:'🪨', target:'enemyAny',       text:'Deal 2 damage to an enemy.'},
  healingRain:   {name:'Spring Shower',     cost:2, type:'spell',    element:'water',  glyph:'🌦️', target:'none',           text:'Heal your hero 6. Draw a card.'},
  arcaneSurge:   {name:'Second Wind',     cost:2, type:'spell',    element:'star',   glyph:'🌬️', target:'none',           text:'Gain 2 mana this turn. Draw a card.'},
  blessing:      {name:'Lily Blessing',   cost:2, type:'spell',    element:'nature', glyph:'🪷', target:'friendlyCreature',text:'Give a friendly critter +2/+2 and Shield.'},
  shadowPact:    {name:'Midnight Bargain',      cost:3, type:'spell',    element:'shadow', glyph:'🌙', target:'none',           text:'Deal 3 to the enemy hero. Draw 2. Lose 2 health.'},
  fireball:      {name:'Sunbeam',     cost:4, type:'spell',    element:'fire',   glyph:'☀️', target:'enemyAny',       text:'Deal 5 damage to an enemy.'},
  frostNova:     {name:'First Frost',       cost:4, type:'spell',    element:'water',  glyph:'❄️', target:'none',           text:'Deal 2 to all rival critters and Freeze them.'},
  meteor:        {name:'Comet Splash',  cost:7, type:'spell',    element:'star',   glyph:'☄️', target:'none',           text:'Deal 4 to all rival critters and 3 to their hero.'},
};
const DECK_RECIPE = [
  ['emberImp',2],['tideSprite',2],['thornCub',2],['stoneSentinel',1],['voidAcolyte',2],
  ['stormHawk',2],['frostKnight',2],['flameDancer',2],['groveGuardian',1],['shadowReaper',1],
  ['crystalGolem',1],['phoenix',1],['tideLeviathan',1],['starDragon',1],
  ['spark',2],['healingRain',1],['arcaneSurge',1],['blessing',1],['shadowPact',1],
  ['fireball',2],['frostNova',1],['meteor',1],
];
const ELEMENT_LABEL = {fire:'Fire',water:'Water',nature:'Nature',shadow:'Shadow',earth:'Earth',storm:'Storm',star:'Star'};
const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
let rngState = (parseInt(params.get('seed') || '7', 10) || 7) >>> 0;
function rand(){ rngState = (rngState * 1664525 + 1013904223) >>> 0; return rngState / 4294967296; }
function shuffle(a){ for(let i=a.length-1;i>0;i--){ const j=Math.floor(rand()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } return a; }
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
let uidCounter = 1;

let difficulty = 'duel';
const STAGES = [
  {name:'Bramble the Beaver', title:'Dam-builder of the Lower Pond', glyph:'🦫', hp:24},
  {name:'Madame Heron', title:'Elegance, with a spear', glyph:'🪶', hp:28},
  {name:'King Mudbeak', title:'Usurper of the Golden Lily', glyph:'👑', hp:32},
];
let stage = 0;
let drafted = [];
let soundOn = true;
let audioCtx = null;
let S = null;

function makeCard(defId){
  const d = CARDS[defId];
  return {uid: uidCounter++, defId, atk:d.atk||0, hp:d.hp||0, maxHp:d.hp||0,
    canAttack:false, shield:(d.keywords||[]).includes('Shield'),
    frozen:false, justPlayed:false};
}
function buildDeck(isPlayer=false){
  const deck = [];
  for(const [id,count] of DECK_RECIPE) for(let i=0;i<count;i++) deck.push(makeCard(id));
  if(isPlayer) for(const id of drafted) deck.push(makeCard(id));
  return shuffle(deck);
}
function makeSide(isPlayer){
  const hp = isPlayer ? 30 : STAGES[stage].hp + (difficulty==='story' ? -4 : difficulty==='legend' ? 4 : 0);
  return {isPlayer, hp, maxHp:hp, mana:0, maxMana:0, deck:buildDeck(isPlayer), hand:[],
    board:[null,null,null,null], glory:0, fatigue:0};
}
function newGame(){
  uidCounter = 1;
  S = {player:makeSide(true), enemy:makeSide(false), turn:1, phase:'player',
    selectedHand:null, selectedAttacker:null, focusUid:null,
    lastElement:null, resonance:0, log:[], message:'Choose a card, Captain.',
    over:false, stats:{damage:0, cards:0, slain:0}};
  for(let i=0;i<4;i++){ drawCard(S.player,true); drawCard(S.enemy,true); }
  if(difficulty==='legend') drawCard(S.enemy,true);
  startTurn(S.player, true);
  log('Match '+(stage+1)+' of 3 — '+STAGES[stage].name+' '+STAGES[stage].glyph+' splashes into the arena!','good');
  render();
}
function sideName(side){ return side.isPlayer ? 'You' : STAGES[stage].name; }
function foeOf(side){ return side.isPlayer ? S.enemy : S.player; }
function log(text, cls=''){ S.log.unshift({text,cls}); S.log = S.log.slice(0,8); }
function setMessage(text){ S.message = text; }

function drawCard(side, silent=false){
  if(side.hand.length >= 8){ if(!silent) log(sideName(side)+' hand is full — a card burns away.','bad'); side.deck.pop(); return null; }
  if(side.deck.length === 0){
    side.fatigue += 1;
    damageHero(side, side.fatigue, foeOf(side));
    if(!silent) log('Fatigue! '+sideName(side)+' take '+side.fatigue+' damage.','bad');
    return null;
  }
  const card = side.deck.pop();
  side.hand.push(card);
  return card;
}
function startTurn(side, first=false){
  side.maxMana = Math.min(10, side.maxMana + 1);
  side.mana = side.maxMana;
  for(const c of side.board){
    if(!c) continue;
    c.justPlayed = false;
    if(c.frozen){ c.frozen = false; c.canAttack = false; log(CARDS[c.defId].name+' thaws, too stiff to strike.'); }
    else c.canAttack = true;
  }
  if(side.isPlayer){ S.lastElement = null; S.resonance = 0; }
  if(!first) drawCard(side);
}
function guardsOf(side){ return side.board.filter(c => c && (CARDS[c.defId].keywords||[]).includes('Guard')); }
function boardCreatures(side){ return side.board.filter(Boolean); }

function damageHero(side, amount, sourceSide){
  if(amount <= 0 || S.over) return;
  side.hp -= amount;
  if(sourceSide) sourceSide.glory += amount;
  if(sourceSide && sourceSide.isPlayer) S.stats.damage += amount;
  fxAt(side.isPlayer ? 'player-hero' : 'enemy-hero', '-'+amount, '');
  shakeEl(side.isPlayer ? 'player-hero' : 'enemy-hero');
  sound('hit');
  checkEnd();
}
function healHero(side, amount){
  const before = side.hp;
  side.hp = Math.min(side.maxHp, side.hp + amount);
  if(side.hp > before) fxAt(side.isPlayer ? 'player-hero' : 'enemy-hero', '+'+(side.hp-before), 'heal');
}
function damageCreature(side, creature, amount, opts={}){
  if(!creature || amount <= 0) return;
  if(creature.shield && !opts.pierce){
    creature.shield = false;
    fxAtCreature(creature, 'SHIELD', 'gold');
    log(CARDS[creature.defId].name+'\'s shield shatters.');
    sound('shield');
    return;
  }
  creature.hp -= amount;
  if(opts.venom && creature.hp > 0) creature.hp = 0;
  fxAtCreature(creature, '-'+amount, '');
  sound('hit');
}
function sweepDeaths(){
  for(const side of [S.player, S.enemy]){
    side.board = side.board.map(c => {
      if(c && c.hp <= 0){
        log(CARDS[c.defId].name+' falls in a shower of sparks.', side.isPlayer ? 'bad' : 'good');
        foeOf(side).glory += 2;
        if(!side.isPlayer) S.stats.slain += 1;
        burstAtCreature(c);
        return null;
      }
      return c;
    });
  }
  checkEnd();
}
function checkEnd(){
  if(!S || S.over) return;
  if(S.enemy.hp <= 0) endGame(true);
  else if(S.player.hp <= 0) endGame(false);
}
function endGame(won){
  S.over = true; S.phase = 'over';
  sound(won ? 'win' : 'lose');
  if(won && stage < STAGES.length - 1 && !params.get('shot')){ petSay('draft', true); showDraft(); render(); return; }
  petSay(won ? 'win' : 'lose', true);
  const screen = $('end-screen');
  screen.classList.remove('hidden');
  screen.querySelector('.end-copy').classList.toggle('defeat', !won);
  $('end-eyebrow').textContent = won ? 'PONDLIGHT CHAMPION' : 'THE POND GOES QUIET';
  $('end-title').textContent = won ? 'VICTORY' : 'DEFEAT';
  $('end-text').textContent = won
    ? 'King Mudbeak surrenders the Golden Lily. Captain Duck rules the pond!'
    : STAGES[stage].name+' wins this round. Shake off the pondweed and rematch.';
  $('end-stats').innerHTML =
    '<div><span>Turns</span><strong>'+S.turn+'</strong></div>'+
    '<div><span>Damage dealt</span><strong>'+S.stats.damage+'</strong></div>'+
    '<div><span>Critters splashed</span><strong>'+S.stats.slain+'</strong></div>'+
    '<div><span>Glory</span><strong>'+S.player.glory+'</strong></div>';
  render();
}

/* ---------- campaign draft ---------- */
function showDraft(){
  const pool = shuffle(Object.keys(CARDS).filter(id => CARDS[id].cost >= 3)).slice(0,3);
  $('draft-title').textContent = 'You beat '+STAGES[stage].name+'!';
  $('draft-sub').textContent = 'Draft 1 card into your deck, then face '+STAGES[stage+1].name+' '+STAGES[stage+1].glyph;
  $('draft-cards').innerHTML = pool.map(id =>
    '<button class="draft-pick" data-draft="'+id+'">'+cardHTML(makeCard(id))+'<span>Add to deck</span></button>').join('');
  document.querySelectorAll('[data-draft]').forEach(btn =>
    btn.addEventListener('click', () => {
      if(btn.classList.contains('chosen')) return;
      document.querySelectorAll('[data-draft]').forEach(b => {
        if(b !== btn) b.classList.add('dimmed');
      });
      btn.classList.add('chosen');
      sound('draft');
      const r = btn.getBoundingClientRect();
      burst(r.left + r.width/2, r.top + r.height/2);
      spawnFloat(r.left + r.width/2, r.top - 6, '✦ Added to deck ✦', 'gold');
      setTimeout(() => {
        drafted.push(btn.dataset.draft);
        stage += 1;
        $('draft-screen').classList.add('hidden');
        newGame(); sound('turn');
      }, 680);
    }));
  $('draft-screen').classList.remove('hidden');
  sound('resonance');
}

/* ---------- playing cards ---------- */
function canAfford(side, card){ return CARDS[card.defId].cost <= side.mana; }
function playable(side, card){
  if(!canAfford(side, card)) return false;
  const d = CARDS[card.defId];
  if(d.type === 'creature') return side.board.some(s => !s);
  if(d.target === 'friendlyCreature') return boardCreatures(side).length > 0;
  return true;
}
function resonanceStep(side, def){
  if(!side.isPlayer) return;
  if(S.lastElement === def.element) S.resonance += 1;
  else { S.lastElement = def.element; S.resonance = 1; }
  if(S.resonance >= 3){
    S.resonance = 0; S.lastElement = null;
    log('RIPPLE CHAIN! A wave splashes '+STAGES[stage].name+' for 2. You draw a card.','good');
    setMessage('🌊 RIPPLE CHAIN — splash! 🌊');
    fxAt('enemy-hero', '🌊 -2', 'gold');
    burstAt('enemy-hero');
    damageHero(S.enemy, 2, S.player);
    drawCard(S.player);
    sound('resonance');
    petSay('ripple', true);
  }
}
function playCard(side, card, opts={}){
  const def = CARDS[card.defId];
  const idx = side.hand.indexOf(card);
  if(idx < 0 || !playable(side, card)) return false;
  side.hand.splice(idx,1);
  side.mana -= def.cost;
  if(side.isPlayer) S.stats.cards += 1;
  log((side.isPlayer ? 'You play ' : STAGES[stage].name+' plays ') + def.name + '.', side.isPlayer ? 'good' : 'bad');
  sound(def.type === 'spell' ? 'spell' : 'play');
  if(side.isPlayer) petSay(def.type === 'spell' ? 'spell' : 'play');
  if(def.type === 'creature'){
    let slot = opts.slot;
    if(slot == null || side.board[slot]) slot = side.board.findIndex(s => !s);
    card.justPlayed = true;
    card.canAttack = (def.keywords||[]).includes('Rush');
    side.board[slot] = card;
    if(def.onPlay === 'draw') drawCard(side);
    if(def.onPlay === 'heal3') healHero(side, 3);
    if(def.onPlay === 'splash1'){
      for(const c of boardCreatures(foeOf(side))) damageCreature(foeOf(side), c, 1);
      sweepDeaths();
    }
  } else {
    castSpell(side, card, opts.target);
  }
  resonanceStep(side, def);
  sweepDeaths();
  return true;
}
function castSpell(side, card, target){
  const def = CARDS[card.defId];
  const foe = foeOf(side);
  switch(card.defId){
    case 'spark': hitTarget(side, target, 2); break;
    case 'fireball': hitTarget(side, target, 5); burstAtTarget(target); break;
    case 'healingRain': healHero(side, 6); drawCard(side); sound('heal'); break;
    case 'arcaneSurge': side.mana += 2; drawCard(side); fxAt(side.isPlayer?'player-hero':'enemy-hero','+2 ◆','gold'); break;
    case 'blessing':
      if(target && target.creature){
        target.creature.atk += 2; target.creature.hp += 2; target.creature.maxHp += 2;
        target.creature.shield = true;
        fxAtCreature(target.creature, '+2/+2', 'heal');
      }
      break;
    case 'shadowPact':
      damageHero(foe, 3, side); drawCard(side); drawCard(side); damageHero(side, 2, null);
      break;
    case 'frostNova':
      for(const c of boardCreatures(foe)){ damageCreature(foe, c, 2); if(c.hp > 0) c.frozen = true; }
      sound('frost');
      break;
    case 'meteor':
      for(const c of boardCreatures(foe)) damageCreature(foe, c, 4);
      damageHero(foe, 3, side);
      burstAt(foe.isPlayer ? 'player-hero' : 'enemy-hero');
      sound('meteor');
      break;
  }
  sweepDeaths();
}
function hitTarget(side, target, amount){
  if(!target) target = {hero: foeOf(side)};
  if(target.hero) damageHero(target.hero, amount, side);
  else if(target.creature) damageCreature(foeOf(side), target.creature, amount);
}
function attack(side, attacker, target){
  const foe = foeOf(side);
  attacker.canAttack = false;
  const aDef = CARDS[attacker.defId];
  sound('attack');
  if(target.hero){
    log(aDef.name+' strikes '+(target.hero.isPlayer ? 'you' : STAGES[stage].name)+' for '+attacker.atk+'.', side.isPlayer?'good':'bad');
    damageHero(target.hero, attacker.atk, side);
    if((aDef.keywords||[]).includes('Drain')) healHero(side, attacker.atk);
  } else {
    const defender = target.creature;
    const dDef = CARDS[defender.defId];
    log(aDef.name+' attacks '+dDef.name+'.');
    damageCreature(foe, defender, attacker.atk, {venom:(aDef.keywords||[]).includes('Venom')});
    damageCreature(side, attacker, defender.atk, {venom:(dDef.keywords||[]).includes('Venom')});
    if((aDef.keywords||[]).includes('Drain')) healHero(side, attacker.atk);
    sweepDeaths();
  }
  render();
}

/* ---------- player interaction ---------- */
function selectedCard(){
  return S.player.hand.find(c => c.uid === S.selectedHand) || null;
}
function selectHand(card){
  if(S.phase !== 'player' || S.over) return;
  S.selectedHand = (S.selectedHand === card.uid) ? null : card.uid;
  S.focusUid = card.uid;
  S.selectedAttacker = null;
  const def = CARDS[card.defId];
  if(!canAfford(S.player, card)) setMessage(def.name+' costs '+def.cost+' ◆ — not enough mana.');
  else if(def.type === 'creature') setMessage('Choose a glowing slot for '+def.name+', or press Enter.');
  else if(def.target === 'enemyAny') setMessage('Choose an enemy target for '+def.name+'.');
  else if(def.target === 'friendlyCreature') setMessage('Choose a friendly critter to bless.');
  else setMessage('Press Enter or “Cast spell” to unleash '+def.name+'.');
  sound('select');
  render();
}
function tryPlaySelected(opts={}){
  const card = selectedCard();
  if(!card || S.phase !== 'player' || S.over) return;
  const def = CARDS[card.defId];
  if(!playable(S.player, card)){
    setMessage(canAfford(S.player, card) ? 'No room on the board.' : 'Not enough mana for '+def.name+'.');
    render(); return;
  }
  if(def.type === 'spell' && def.target !== 'none' && !opts.target){
    // Default target so Enter / the button always does something sensible.
    if(def.target === 'enemyAny') opts.target = {hero:S.enemy};
    if(def.target === 'friendlyCreature'){
      const best = boardCreatures(S.player).sort((a,b)=>b.atk-a.atk)[0];
      opts.target = {creature:best};
    }
  }
  S.selectedHand = null;
  playCard(S.player, card, opts);
  if(!S.over) setMessage('Well played. Attack with a glowing critter, or end your turn.');
  render();
}
function clickCreature(side, creature){
  if(S.phase !== 'player' || S.over) return;
  const card = selectedCard();
  if(card){
    const def = CARDS[card.defId];
    if(def.type === 'spell' && def.target === 'enemyAny' && !side.isPlayer){
      tryPlaySelected({target:{creature}}); return;
    }
    if(def.type === 'spell' && def.target === 'friendlyCreature' && side.isPlayer){
      tryPlaySelected({target:{creature}}); return;
    }
  }
  if(side.isPlayer){
    if(creature.canAttack && creature.atk > 0){
      S.selectedAttacker = (S.selectedAttacker === creature.uid) ? null : creature.uid;
      S.selectedHand = null;
      setMessage(CARDS[creature.defId].name+' is ready — choose a target.');
      sound('select');
    } else {
      setMessage(creature.frozen ? CARDS[creature.defId].name+' is frozen.' :
        CARDS[creature.defId].name+' cannot attack yet.');
    }
    render(); return;
  }
  // Enemy creature: attack it if an attacker is chosen.
  const attacker = S.player.board.find(c => c && c.uid === S.selectedAttacker);
  if(attacker){
    const guards = guardsOf(S.enemy);
    if(guards.length && !guards.includes(creature)){
      setMessage('A Guard critter blocks the way!');
      render(); return;
    }
    S.selectedAttacker = null;
    attack(S.player, attacker, {creature});
    if(!S.over) setMessage('The court trembles. Continue, or end your turn.');
    render();
  }
}
function clickHero(side){
  if(S.phase !== 'player' || S.over || side.isPlayer) return;
  const card = selectedCard();
  if(card && CARDS[card.defId].target === 'enemyAny'){
    tryPlaySelected({target:{hero:S.enemy}}); return;
  }
  const attacker = S.player.board.find(c => c && c.uid === S.selectedAttacker);
  if(attacker){
    if(guardsOf(S.enemy).length){ setMessage('A Guard critter blocks the way!'); render(); return; }
    S.selectedAttacker = null;
    attack(S.player, attacker, {hero:S.enemy});
    if(!S.over) setMessage('A direct hit! '+STAGES[stage].name+' reels.');
    render();
  }
}
async function endPlayerTurn(){
  if(S.phase !== 'player' || S.over) return;
  S.phase = 'enemy';
  S.selectedHand = null; S.selectedAttacker = null;
  setMessage(STAGES[stage].name+' is plotting…');
  render();
  await sleep(650);
  await enemyTurn();
  if(S.over) return;
  S.turn += 1;
  S.phase = 'player';
  startTurn(S.player);
  setMessage('Your move, Captain Duck. Turn '+S.turn+'.');
  sound('turn');
  render();
}

/* ---------- the rival's mind ---------- */
function aiSpellTarget(card){
  const def = CARDS[card.defId];
  const mine = boardCreatures(S.enemy), theirs = boardCreatures(S.player);
  switch(card.defId){
    case 'spark': case 'fireball': {
      const dmg = card.defId === 'spark' ? 2 : 5;
      if(S.player.hp <= dmg) return {target:{hero:S.player}};
      const killable = theirs.filter(c => c.hp <= dmg && !c.shield).sort((a,b)=>b.atk-a.atk)[0];
      if(killable) return {target:{creature:killable}};
      if(card.defId === 'fireball' && theirs.length) return {target:{creature:theirs.sort((a,b)=>b.atk-a.atk)[0]}};
      return {target:{hero:S.player}};
    }
    case 'blessing': {
      if(!mine.length) return null;
      return {target:{creature:mine.sort((a,b)=>b.hp-a.hp)[0]}};
    }
    case 'healingRain': return S.enemy.hp <= S.enemy.maxHp - 5 ? {} : null;
    case 'frostNova': return theirs.length >= 2 ? {} : null;
    case 'meteor': return theirs.length >= 2 || S.player.hp <= 6 ? {} : null;
    default: return {};
  }
}
async function enemyTurn(){
  const side = S.enemy;
  startTurn(side);
  render();
  await sleep(450);
  // Play cards: biggest affordable first, spells when they make sense.
  let guard = 0;
  while(!S.over && guard++ < 12){
    const options = side.hand.filter(c => playable(side, c)).sort((a,b)=>CARDS[b.defId].cost-CARDS[a.defId].cost);
    let played = false;
    for(const card of options){
      const def = CARDS[card.defId];
      if(def.type === 'spell'){
        const plan = aiSpellTarget(card);
        if(!plan) continue;
        playCard(side, card, plan); played = true;
      } else {
        playCard(side, card, {}); played = true;
      }
      render();
      await sleep(620);
      break;
    }
    if(!played) break;
  }
  // Attack with every ready critter.
  for(const creature of [...side.board]){
    if(S.over) return;
    if(!creature || !creature.canAttack || creature.atk <= 0) continue;
    if(!side.board.includes(creature)) continue;
    const guards = guardsOf(S.player);
    let target;
    if(guards.length){
      target = {creature: guards.sort((a,b)=>a.hp-b.hp)[0]};
    } else if(S.player.hp <= creature.atk){
      target = {hero:S.player};
    } else {
      const threats = boardCreatures(S.player).filter(c =>
        creature.atk >= c.hp && (creature.hp > c.atk || c.atk >= 4) && !c.shield);
      const smart = difficulty !== 'story' && threats.length && rand() < 0.75;
      target = smart ? {creature: threats.sort((a,b)=>b.atk-a.atk)[0]} : {hero:S.player};
    }
    attack(side, creature, target);
    await sleep(560);
  }
  render();
}

/* ---------- rendering ---------- */
function cardHTML(card, extraClass=''){
  const d = CARDS[card.defId];
  const rarity = d.cost >= 7 ? '★★★' : d.cost >= 4 ? '★★' : '★';
  const stats = d.type === 'creature'
    ? '<div class="atk">'+card.atk+'</div><div class="health'+(card.hp<card.maxHp?' wounded':'')+'">'+card.hp+'</div>' : '';
  return '<div class="card '+d.element+' '+d.type+' '+extraClass+'" data-uid="'+card.uid+'">'+
    '<div class="cost">'+d.cost+'</div><div class="rarity">'+rarity+'</div>'+
    '<div class="art"><div class="glyph">'+d.glyph+'</div></div>'+
    '<div class="name">'+d.name+'</div>'+
    '<div class="type">'+ELEMENT_LABEL[d.element]+' · '+(d.type==='creature'?'Critter':'Spell')+'</div>'+
    '<div class="text">'+d.text+'</div>'+stats+'</div>';
}
function creatureHTML(side, c){
  const d = CARDS[c.defId];
  const classes = ['creature', d.element];
  if(side.isPlayer && c.canAttack && S.phase==='player' && !S.over) classes.push('ready');
  if(S.selectedAttacker === c.uid) classes.push('selected');
  if(!c.canAttack) classes.push('sleeping');
  if(c.frozen) classes.push('frozen');
  if(c.shield) classes.push('shielded');
  if(c.justPlayed) classes.push('spawn');
  const sel = selectedCard();
  const spellTarget = sel && CARDS[sel.defId].type==='spell' &&
    ((CARDS[sel.defId].target==='enemyAny' && !side.isPlayer) ||
     (CARDS[sel.defId].target==='friendlyCreature' && side.isPlayer));
  const attackTarget = !side.isPlayer && S.selectedAttacker;
  if(spellTarget || attackTarget) classes.push('targetable');
  return '<div class="'+classes.join(' ')+'" data-uid="'+c.uid+'" data-side="'+(side.isPlayer?'player':'enemy')+'">'+
    '<div class="glyph">'+d.glyph+'</div><div class="cname">'+d.name+'</div>'+
    '<div class="keywords">'+(d.keywords||[]).join(' · ')+'</div>'+
    '<div class="atk">'+c.atk+'</div><div class="health">'+c.hp+'</div></div>';
}
function renderBoard(el, side){
  el.innerHTML = side.board.map((c,i) => {
    if(c) return creatureHTML(side, c);
    const sel = selectedCard();
    const canDrop = side.isPlayer && sel && CARDS[sel.defId].type==='creature' && playable(S.player, sel);
    return '<div class="slot'+(canDrop?' playable':'')+'" data-slot="'+i+'">✦</div>';
  }).join('');
  el.querySelectorAll('.creature').forEach(node => {
    node.addEventListener('click', () => {
      const creature = side.board.find(c => c && c.uid === Number(node.dataset.uid));
      if(creature) clickCreature(side, creature);
    });
  });
  el.querySelectorAll('.slot.playable').forEach(node => {
    node.addEventListener('click', () => tryPlaySelected({slot:Number(node.dataset.slot)}));
  });
}
function render(){
  if(!S) return;
  const p = S.player, e = S.enemy;
  $('enemy-name').textContent = STAGES[stage].name;
  $('enemy-title').textContent = 'Match '+(stage+1)+' of 3 · '+STAGES[stage].title;
  $('enemy-glyph').textContent = STAGES[stage].glyph;
  $('stage-label').textContent = '🦫 → 🪶 → 👑  Match '+(stage+1)+' of 3'+(drafted.length ? ' · +'+drafted.length+' drafted' : '');
  $('turn-banner').textContent = S.over ? 'The duel is decided'
    : 'Turn '+S.turn+' · '+(S.phase==='player' ? 'Your move' : 'Rival move');
  $('message').textContent = S.message;
  $('enemy-hp').textContent = Math.max(0,e.hp)+' / '+e.maxHp;
  $('enemy-hp-num').textContent = Math.max(0,e.hp);
  $('enemy-hp-fill').style.width = Math.max(0, e.hp/e.maxHp*100)+'%';
  $('enemy-mana').textContent = e.mana+'/'+e.maxMana;
  $('enemy-deck').textContent = e.deck.length;
  $('player-hp').textContent = Math.max(0,p.hp)+' / '+p.maxHp;
  $('player-hp-num').textContent = Math.max(0,p.hp);
  $('player-hp-fill').style.width = Math.max(0, p.hp/p.maxHp*100)+'%';
  $('player-deck').textContent = p.deck.length;
  $('glory-player').textContent = p.glory;
  $('glory-enemy').textContent = e.glory;
  $('enemy-hand').innerHTML = e.hand.map((c,i) => {
    const mid = (e.hand.length-1)/2;
    return '<div class="card-back" style="--tilt:'+((i-mid)*5)+'deg;--lift:'+(Math.abs(i-mid)*3)+'px">✦</div>';
  }).join('');
  renderBoard($('enemy-board'), e);
  renderBoard($('player-board'), p);
  $('mana-row').innerHTML =
    Array.from({length:p.maxMana}, (_,i)=>'<div class="crystal'+(i<p.mana?' full':'')+'"></div>').join('')+
    '<span id="mana-label">'+p.mana+' / '+p.maxMana+' mana</span>';
  const hand = $('hand');
  hand.innerHTML = p.hand.map((c,i) => {
    const mid = (p.hand.length-1)/2;
    const tilt = (i-mid)*4, lift = Math.abs(i-mid)*5;
    const cls = ['hand-card'];
    if(S.selectedHand === c.uid) cls.push('selected');
    if(!canAfford(p,c)) cls.push('unaffordable');
    return '<div class="'+cls.join(' ')+'" data-uid="'+c.uid+'" style="transform:rotate('+tilt+'deg) translateY('+lift+'px)">'+cardHTML(c)+'</div>';
  }).join('');
  hand.querySelectorAll('.hand-card').forEach(node => {
    const card = p.hand.find(c => c.uid === Number(node.dataset.uid));
    node.addEventListener('click', () => selectHand(card));
    node.addEventListener('mouseenter', () => { S.focusUid = card.uid; renderFocus(); });
  });
  $('log').innerHTML = S.log.map(l => '<p class="'+l.cls+'">'+l.text+'</p>').join('');
  document.querySelectorAll('#resonance-pips i').forEach((pip,i) => {
    pip.classList.toggle('lit', i < S.resonance);
  });
  const enemyHero = $('enemy-hero');
  const sel = selectedCard();
  enemyHero.classList.toggle('targetable',
    (!!S.selectedAttacker && !guardsOf(e).length) ||
    (!!sel && CARDS[sel.defId].target === 'enemyAny'));
  const playBtn = $('play-btn');
  if(sel){
    const def = CARDS[sel.defId];
    playBtn.textContent = def.type === 'spell' ? 'Cast '+def.name : 'Play '+def.name;
    playBtn.disabled = !playable(p, sel) || S.phase !== 'player';
  } else {
    playBtn.textContent = 'Play card';
    playBtn.disabled = true;
  }
  $('end-btn').disabled = S.phase !== 'player' || S.over;
  renderFocus();
}
function renderFocus(){
  const focus = S.player.hand.find(c => c.uid === S.focusUid) || selectedCard() || S.player.hand[0];
  $('focus-card').innerHTML = focus ? cardHTML(focus)
    : '<div class="focus-empty">Hover or select a card<br>to study it here.</div>';
}

/* ---------- effects & sound ---------- */
function centerOf(el){
  const r = el.getBoundingClientRect();
  return {x:r.left + r.width/2, y:r.top + r.height/2};
}
function fxAt(id, text, cls){
  const el = $(id); if(!el) return;
  const {x,y} = centerOf(el);
  spawnFloat(x, y + 34, text, cls);
}
function fxAtCreature(creature, text, cls){
  const el = document.querySelector('.creature[data-uid="'+creature.uid+'"]');
  if(!el) return;
  const {x,y} = centerOf(el);
  spawnFloat(x, y, text, cls);
}
function spawnFloat(x, y, text, cls){
  const node = document.createElement('div');
  node.className = 'float-text '+cls;
  node.textContent = text;
  node.style.left = x+'px'; node.style.top = y+'px';
  $('fx-layer').appendChild(node);
  setTimeout(() => node.remove(), 1250);
}
function burstAt(id){ const el=$(id); if(el){ const {x,y}=centerOf(el); burst(x,y); } }
function burstAtCreature(c){
  const el = document.querySelector('.creature[data-uid="'+c.uid+'"]');
  if(el){ const {x,y}=centerOf(el); burst(x,y); }
}
function burstAtTarget(target){
  if(!target) return;
  if(target.hero) burstAt(target.hero.isPlayer ? 'player-hero' : 'enemy-hero');
  else if(target.creature) burstAtCreature(target.creature);
}
function burst(x, y){
  for(let i=0;i<18;i++){
    const s = document.createElement('div');
    s.className = 'spark';
    const angle = rand()*Math.PI*2, dist = 40 + rand()*90;
    s.style.left = x+'px'; s.style.top = y+'px';
    s.style.setProperty('--dx', Math.cos(angle)*dist+'px');
    s.style.setProperty('--dy', Math.sin(angle)*dist+'px');
    $('fx-layer').appendChild(s);
    setTimeout(() => s.remove(), 1050);
  }
}
function shakeEl(id){
  const el = $(id); if(!el) return;
  el.classList.remove('hurt'); void el.offsetWidth; el.classList.add('hurt');
}
function sound(kind){
  if(!soundOn) return;
  try{
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    if(audioCtx.state === 'suspended') audioCtx.resume();
    const notes = {select:[660], play:[392,587,880], spell:[659,988,1319,1760], attack:[196,147], hit:[110],
      shield:[880,1175], heal:[523,659,784], frost:[1047,784], meteor:[98,65],
      resonance:[659,880,1319], draft:[523,659,784,1047,1319,1568], turn:[440,554], win:[523,659,784,1047], lose:[392,330,262,196]}[kind] || [440];
    notes.forEach((freq,i) => {
      const osc = audioCtx.createOscillator(), gain = audioCtx.createGain();
      osc.type = kind==='hit' || kind==='meteor' ? 'sawtooth' : 'triangle';
      osc.frequency.value = freq;
      const t = audioCtx.currentTime + i*0.09;
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.12, t+0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t+0.32);
      osc.connect(gain).connect(audioCtx.destination);
      osc.start(t); osc.stop(t+0.36);
    });
  }catch(err){ /* sound is a garnish, never a gate */ }
}

/* ---------- starfield ---------- */
function starfield(){
  const canvas = $('stars'), ctx = canvas.getContext('2d');
  let stars = [];
  function resize(){
    canvas.width = innerWidth; canvas.height = innerHeight;
    stars = Array.from({length:170}, () => ({
      x:rand()*canvas.width, y:rand()*canvas.height,
      r:rand()*1.6+0.3, p:rand()*Math.PI*2, s:0.4+rand()*1.2}));
  }
  resize(); addEventListener('resize', resize);
  (function frame(t){
    ctx.clearRect(0,0,canvas.width,canvas.height);
    for(const s of stars){
      const a = 0.35 + 0.65*Math.abs(Math.sin(t/900*s.s + s.p));
      ctx.globalAlpha = a;
      ctx.fillStyle = '#ffeec2';
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI*2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    requestAnimationFrame(frame);
  })(0);
}

/* ---------- curated screenshot states (?shot=…) ---------- */
function place(side, slot, defId, opts={}){
  const c = makeCard(defId);
  if(opts.atk != null) c.atk = opts.atk;
  if(opts.hp != null) c.hp = opts.hp;
  if(opts.shield != null) c.shield = opts.shield;
  c.canAttack = !!opts.ready;
  side.board[slot] = c;
  return c;
}
function setHand(side, ids){ side.hand = ids.map(makeCard); }
function shotBattle(climax=false){
  stage = 1; newGame();
  const p = S.player, e = S.enemy;
  S.turn = climax ? 9 : 7;
  p.hp = climax ? 17 : 24; e.hp = climax ? 9 : 19;
  p.maxMana = climax ? 9 : 7; p.mana = climax ? 8 : 6;
  e.maxMana = 7; e.mana = 2;
  p.glory = climax ? 21 : 14; e.glory = 9;
  p.board = [null,null,null,null]; e.board = [null,null,null,null];
  place(p,0,'frostKnight',{ready:true});
  place(p,1,'flameDancer',{ready:true, hp:2});
  place(p,2,'groveGuardian',{ready:false});
  if(climax) place(p,3,'phoenix',{ready:true});
  place(e,0,'shadowReaper',{});
  place(e,1,'crystalGolem',{hp:5});
  place(e,2,'stormHawk',{hp:1});
  setHand(p, climax ? ['meteor','emberImp','fireball','blessing']
                    : ['phoenix','fireball','emberImp','blessing','starDragon']);
  setHand(e, ['voidAcolyte','frostNova','stormHawk','spark','crystalGolem']);
  S.resonance = 2; S.lastElement = 'fire';
  S.log = [
    {text:'Firefly Dancer splashes Madame Heron for 4.', cls:'good'},
    {text:'RIPPLE CHAIN is one card from a splash.', cls:'good'},
    {text:'Madame Heron plays Boulder Badger.', cls:'bad'},
    {text:'Old Willow heals you for 3.', cls:''},
  ];
  const focus = p.hand[0];
  S.selectedHand = focus.uid; S.focusUid = focus.uid;
  setMessage(climax ? '🌊 RIPPLE CHAIN — one card from a splash! 🌊'
                    : 'Sunrise Phoenix is ready. Choose its landing slot.');
  $('title-screen').classList.add('hidden');
  render();
  petSay('play', true);
  if(climax){
    setTimeout(() => { fxAt('enemy-hero','🌊 SPLASH 🌊','gold'); burstAt('enemy-hero'); }, 250);
    setTimeout(() => fxAtCreature(e.board[1], '-4', ''), 450);
  }
}
function shotEnd(won){
  shotBattle(false); stage = 2;
  S.stats = {damage:31, cards:14, slain:6};
  S.turn = 11;
  if(won){ S.enemy.hp = 0; S.player.hp = 13; } else { S.player.hp = 0; S.enemy.hp = 8; }
  endGame(won);
}

/* ---------- wiring ---------- */
function titleCards(){
  const picks = [
    ['frostKnight','4%','16%','-13deg'],['shadowReaper','13%','52%','-7deg'],
    ['starDragon','79%','13%','11deg'],['phoenix','87%','50%','8deg'],
    ['groveGuardian','70%','64%','5deg'],['tideLeviathan','22%','68%','-5deg'],
  ];
  $('title-cards').innerHTML = picks.map(([id,left,top,rot]) =>
    '<div style="position:absolute;left:'+left+';top:'+top+';transform:rotate('+rot+')">'+
    cardHTML(makeCard(id))+'</div>').join('');
}
function startFromTitle(){
  stage = 0; drafted = [];
  $('title-screen').classList.add('hidden');
  $('end-screen').classList.add('hidden');
  $('draft-screen').classList.add('hidden');
  newGame();
  sound('turn');
  startBgm();
  petSay('turn', true);
}
document.querySelectorAll('.difficulty button').forEach(btn => {
  btn.addEventListener('click', () => {
    difficulty = btn.dataset.difficulty;
    document.querySelectorAll('.difficulty button').forEach(b => b.classList.toggle('active', b===btn));
    sound('select');
  });
});
$('start-btn').addEventListener('click', startFromTitle);
$('again-btn').addEventListener('click', startFromTitle);
$('title-btn').addEventListener('click', () => {
  $('end-screen').classList.add('hidden');
  $('title-screen').classList.remove('hidden');
});
$('how-btn').addEventListener('click', () => $('help-screen').classList.remove('hidden'));
$('help-btn').addEventListener('click', () => $('help-screen').classList.remove('hidden'));
document.querySelectorAll('[data-close-help]').forEach(b =>
  b.addEventListener('click', () => $('help-screen').classList.add('hidden')));
$('play-btn').addEventListener('click', () => tryPlaySelected());
$('end-btn').addEventListener('click', endPlayerTurn);
$('restart-btn').addEventListener('click', () => { $('end-screen').classList.add('hidden'); $('draft-screen').classList.add('hidden'); newGame(); });
$('sound-btn').addEventListener('click', () => {
  soundOn = !soundOn;
  $('sound-btn').textContent = soundOn ? '♪' : '∅';
  if(soundOn){ sound('select'); startBgm(); }
  else { stopBgm(); if('speechSynthesis' in window) speechSynthesis.cancel(); }
});
$('enemy-hero').addEventListener('click', () => clickHero(S.enemy));
document.addEventListener('keydown', (ev) => {
  if(ev.key === 'm' || ev.key === 'M'){ $('sound-btn').click(); return; }
  if(!$('title-screen').classList.contains('hidden')){
    if(ev.key === 'Enter' || ev.key === ' ') startFromTitle();
    return;
  }
  if(!$('end-screen').classList.contains('hidden')){
    if(ev.key === 'r' || ev.key === 'R' || ev.key === 'Enter') startFromTitle();
    return;
  }
  if(ev.key >= '1' && ev.key <= '8'){
    const card = S.player.hand[Number(ev.key)-1];
    if(card) selectHand(card);
  }
  else if(ev.key === 'Enter') tryPlaySelected();
  else if(ev.key === 'e' || ev.key === 'E' || ev.key === ' '){ ev.preventDefault(); endPlayerTurn(); }
  else if(ev.key === 'Escape'){
    S.selectedHand = null; S.selectedAttacker = null;
    setMessage('Choose a card, Captain.'); render();
  }
  else if(ev.key === 'a' || ev.key === 'A'){
    const ready = S.player.board.filter(c => c && c.canAttack);
    if(ready.length){
      const idx = ready.findIndex(c => c.uid === S.selectedAttacker);
      const next = ready[(idx+1) % ready.length];
      S.selectedAttacker = next.uid; S.selectedHand = null;
      setMessage(CARDS[next.defId].name+' is ready — click a target, or press A for the next critter.');
      render();
    }
  }
});

/* ---------- gentle pond BGM (synthesized, no files) ---------- */
let bgmTimer = null, bgmStep = 0;
const BGM_MELODY = [523.25,587.33,659.25,783.99,659.25,587.33,523.25,440,523.25,659.25,783.99,880,783.99,659.25,587.33,523.25];
const BGM_BASS = [130.81,196,146.83,196,164.81,196,146.83,196];
function bgmNote(freq, dur, vol, type='sine'){
  if(!audioCtx) return;
  const osc = audioCtx.createOscillator(), gain = audioCtx.createGain();
  osc.type = type; osc.frequency.value = freq;
  const t = audioCtx.currentTime;
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(vol, t + 0.04);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(gain).connect(audioCtx.destination);
  osc.start(t); osc.stop(t + dur + 0.05);
}
function startBgm(){
  if(bgmTimer || !soundOn) return;
  try{
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    if(audioCtx.state === 'suspended') audioCtx.resume();
  }catch(err){ return; }
  bgmTimer = setInterval(() => {
    if(!soundOn) return;
    const i = bgmStep++;
    bgmNote(BGM_MELODY[i % BGM_MELODY.length], 0.85, 0.045, 'triangle');
    if(i % 2 === 0) bgmNote(BGM_BASS[(i/2) % BGM_BASS.length], 1.7, 0.05, 'sine');
    if(i % 8 === 4) bgmNote(1567.98, 0.5, 0.018, 'sine');
  }, 430);
}
function stopBgm(){ if(bgmTimer){ clearInterval(bgmTimer); bgmTimer = null; } }

/* ---------- Mimi the desk pet: soft cute voice ---------- */
const PET_LINES = {
  play: ['Nice play~!','Ooh, great card!','Wow, so clever!','Go go, Captain!','That one is perfect~'],
  spell: ['Sparkly magic~!','Ooh, pretty spell!','Hehe, they are in trouble~'],
  attack: ['Great hit!','Yes! Bonk them!','Ouchie~ hehe'],
  ripple: ['Ripple chain, so cool!','Splash splash~!'],
  draft: ['Pick this one, pick this one!','A new friend~!','Our deck keeps growing!'],
  win: ['We won, we won! Captain is the best!','Yay~! Hugs for you!'],
  lose: ['It is okay~ one more game?','Aw... we will win next time!'],
  turn: ['Our turn~!','Hmm, which card today?'],
  hurt: ['Owie... that hurt','Careful, Captain!'],
};
let petTimer = null, lastPetAt = 0;
function petSay(kind, force=false){
  const now = Date.now();
  if(!force && now - lastPetAt < 2600) return;
  lastPetAt = now;
  const lines = PET_LINES[kind] || PET_LINES.play;
  const text = lines[Math.floor(rand() * lines.length)];
  const bubble = $('pet-bubble'), pet = $('desk-pet');
  if(bubble){ bubble.textContent = text; bubble.classList.add('show'); }
  if(pet){ pet.classList.remove('bounce'); void pet.offsetWidth; pet.classList.add('bounce'); }
  clearTimeout(petTimer);
  petTimer = setTimeout(() => bubble && bubble.classList.remove('show'), 2600);
  petTalk();
  if(!soundOn || !('speechSynthesis' in window)) return;
  try{
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text.replace(/[～💕]/g,''));
    u.lang = 'en-US'; u.pitch = 1.85; u.rate = 1.05; u.volume = 0.85;
    const voices = speechSynthesis.getVoices();
    const cute = voices.find(v => /^en/i.test(v.lang) && /female|samantha|zira|aria|jenny|google us english/i.test(v.name))
      || voices.find(v => /^en/i.test(v.lang));
    if(cute) u.voice = cute;
    speechSynthesis.speak(u);
  }catch(err){ /* voice is a garnish */ }
}

/* ---------- Mimi expressions: blink + talking mouth ---------- */
const PET_FRAMES = {normal:'pet.jpg', blink:'pet-blink.jpg', talk:'pet-talk.jpg'};
Object.values(PET_FRAMES).forEach(src => { const i = new Image(); i.src = src; });
let petTalking = false;
function petFrame(name){
  const img = document.getElementById('pet-img');
  if(img && !img.src.endsWith(PET_FRAMES[name])) img.src = PET_FRAMES[name];
}
function petTalk(){
  if(petTalking) return;
  petTalking = true;
  let open = true, ticks = 0;
  const iv = setInterval(() => {
    petFrame(open ? 'talk' : 'normal');
    open = !open;
    if(++ticks > 9){ clearInterval(iv); petTalking = false; petFrame('normal'); }
  }, 175);
}
(function petBlink(){
  setTimeout(function blink(){
    if(!petTalking && !document.hidden){
      petFrame('blink');
      setTimeout(() => { if(!petTalking) petFrame('normal'); }, 165);
      if(rand() < 0.28) setTimeout(() => { if(!petTalking){ petFrame('blink'); setTimeout(() => { if(!petTalking) petFrame('normal'); }, 150); } }, 330);
    }
    setTimeout(blink, 2300 + rand() * 2200);
  }, 1400);
})();

/* ---------- Mimi idle life: random little actions ---------- */
(function petLife(){
  const pet = document.getElementById('desk-pet');
  if(!pet) return;
  const actions = ['act-hop','act-wiggle','act-spin','act-peek'];
  function hearts(n){
    for(let i=0;i<n;i++){
      const h = document.createElement('span');
      h.className = 'pet-heart';
      h.textContent = ['💗','💖','✨','🌸'][Math.floor(rand()*4)];
      h.style.left = (18 + rand()*62) + '%';
      h.style.bottom = (72 + rand()*22) + '%';
      h.style.fontSize = (15 + rand()*13) + 'px';
      h.style.animationDelay = (i*0.13) + 's';
      pet.appendChild(h);
      setTimeout(() => h.remove(), 1900);
    }
  }
  setInterval(() => {
    if(document.hidden) return;
    const act = actions[Math.floor(rand() * actions.length)];
    pet.classList.remove(...actions);
    void pet.offsetWidth;
    pet.classList.add(act);
    if(rand() < 0.65) hearts(3);
    setTimeout(() => pet.classList.remove(act), 1150);
  }, 3400);
  pet.style.pointerEvents = 'auto';
  pet.addEventListener('click', () => {
    pet.classList.remove(...actions); void pet.offsetWidth;
    pet.classList.add('act-hop'); hearts(5);
    petSay('play', true);
  });
})();

/* ---------- mouse sparkle trail ---------- */
(function mouseTrail(){
  const glyphs = ['✦','✧','🌸','🫧','✦','💧'];
  let last = 0;
  addEventListener('pointermove', (ev) => {
    const now = performance.now();
    if(now - last < 26) return;
    last = now;
    const node = document.createElement('span');
    node.className = 'trail';
    node.textContent = glyphs[Math.floor(rand() * glyphs.length)];
    node.style.left = (ev.clientX + (rand()*22 - 11)) + 'px';
    node.style.top = (ev.clientY + (rand()*18 - 9)) + 'px';
    node.style.fontSize = (16 + rand()*16) + 'px';
    document.body.appendChild(node);
    setTimeout(() => node.remove(), 780);
  }, {passive:true});
})();

starfield();
titleCards();
newGame();
const shot = params.get('shot');
if(shot === 'battle') shotBattle(false);
else if(shot === 'climax') shotBattle(true);
else if(shot === 'victory') shotEnd(true);
else if(shot === 'defeat') shotEnd(false);
else if(shot === 'draft'){ stage = 0; $('title-screen').classList.add('hidden'); showDraft(); }
else if(shot === 'play') $('title-screen').classList.add('hidden');
