import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { SECRET as CS, SECRET_EN } from './secret.js';

const $ = id => document.getElementById(id);
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const mix = THREE.MathUtils.lerp, clamp = THREE.MathUtils.clamp;

/* jazyk: adresa má přednost, volba vlaječkou se pamatuje pro případ, že ji rám při přenačtení zahodí */
let saved = ''; try { saved = sessionStorage.getItem('jazyk') || ''; } catch {}
const EN = (/^#(en|cs)$/.test(location.hash) ? location.hash.slice(1) : saved) === 'en';
addEventListener('hashchange', () => { if ((location.hash === '#en') !== EN) location.reload(); });
const tr = (cs, en) => EN ? en : cs, SECRET = EN ? SECRET_EN : CS;
if (EN) {
  document.documentElement.lang = 'en'; document.title = 'Letter from the Wall';
  for (const [i, t] of Object.entries({ flip: 'Turn over', put: 'Put down', textb: 'Text only', snd: 'Sound', sign: 'Sign', copy: 'Copy the story', dclose: 'Close' })) $(i).textContent = t;
  $('name').setAttribute('aria-label', 'Signature'); $('items').setAttribute('aria-label', 'What is on the table');
}
for (const [i, on, go] of [['cs', !EN, 'cs'], ['en', EN, 'en']]) { const b = $('l-' + i); b.setAttribute('aria-pressed', on); b.onclick = () => { if (on) return; try { sessionStorage.setItem('jazyk', go); } catch {} location.hash = go; setTimeout(() => location.reload(), 80); }; }

/* ---------- zvuk: nahrávky se dekódují předem, spustit je smí až první ťuknutí ---------- */
const buf = {}; let ac = null, master = null;
const sounds = Promise.all(['sirka', 'vitr', 'papir', 'polozeni', 'otoceni', 'podpis', 'krizek'].map(async n => { try { buf[n] = await new OfflineAudioContext(1, 1, 44100).decodeAudioData(await (await fetch(`zvuk/${n}.mp3`)).arrayBuffer()); } catch (e) { console.warn('zvuk', n, e); } }));
let awake = false;
function prepare() { if (ac) return true; try { ac = new AudioContext({ latencyHint: 'interactive' }); } catch { return false; } master = ac.createGain(); master.connect(ac.destination); return true; }
const lead = b => { const d = b.getChannelData(0); let i = 0; while (i < d.length && Math.abs(d[i]) < .02) i++; return Math.max(0, i / b.sampleRate - .003); };
function wake() {
  if (awake) { if (ac.state === 'suspended') ac.resume(); return; } awake = true;
  if (!prepare()) return; ac.resume();
  sounds.then(() => { if (!buf.vitr) return; const n = ac.createBufferSource(), g = ac.createGain(); n.buffer = buf.vitr; n.loop = true; n.loopStart = 1; n.loopEnd = 23; g.gain.setValueAtTime(0, ac.currentTime); g.gain.linearRampToValueAtTime(.11, ac.currentTime + 6); n.connect(g).connect(master); n.start(0, 1); });
}
function play(n, vol = 1) { if (!ac || !buf[n]) return; const o = ac.createBufferSource(), g = ac.createGain(); o.buffer = buf[n]; o.playbackRate.value = n === 'sirka' ? 1 : .94 + Math.random() * .12; g.gain.value = vol; o.connect(g).connect(master); o.start(0, lead(buf[n])); }
$('snd').onclick = () => { wake(); const on = $('snd').getAttribute('aria-pressed') !== 'true'; $('snd').setAttribute('aria-pressed', on); master.gain.value = on ? 1 : 0; };
document.addEventListener('visibilitychange', () => { if (awake && ac) document.hidden ? ac.suspend() : ac.resume(); });

/* ---------- text: [[ ]] začerněno, (( )) kroužek, řádek s ~ je neviditelný inkoust ---------- */
const PAGE1 = EN ? `>December 2008
Hello,
I hear you want to come here. Everybody does lately, so I'd better write it all down, and don't you go saying nobody warned you.
~They read my letters, so this part I write in lemon juice.
I live in a village where, on paper, nobody lives. They moved everyone out, put a fence round it and crossed it off the map. They only forgot to tell us. The soldiers call us samosely, we call them all sorts of things. We have potatoes, a pub and some --silence-- peace.
And then we have the wall. Concrete, with soldiers. Behind it is the Zone. It has been there a few years now, and whoever knows what's in it won't talk, and whoever talks doesn't know. At night something howls in there. [[In October twelve went over the wall and ten ((va))nished.]] The soldiers say it's the wind. Only you don't shoot at wind.
~Who I am is here in pieces. There are four, each with a ring around it.
People climb in anyway. They say you can find things in there that have no business existing, and in the city they pay more for them than for a house.` : `>prosinec 2008
Ahoj,
prej sem chceš. Poslední dobou sem chce kdekdo, tak ti to radši sepíšu, ať pak neříkáš, že tě nikdo nevaroval.
~Čtou to po mně, tak tohle píšu citronem.
Bydlím ve vsi, kde podle úřadů nikdo nebydlí. Vystěhovali ji, natáhli kolem plot a na mapě ji škrtli. Jenom to zapomněli říct nám. Vojáci nám říkají samosely, my jim říkáme všelijak. Máme brambory, hospodu a --ticho-- klid.
A pak máme zeď. Betonovou, s vojákama. Za ní je Zóna. Stojí tam už pár let, a kdo ví, co v ní je, ten o tom nemluví, a kdo o tom mluví, ten to neví. V noci tam něco řve. [[V říjnu jich šlo za zeď dvanáct a vrátili se d((va)).]] Vojáci říkají, že vítr. Jenže na vítr se nestřílí.
~Kdo jsem, máš tu po kouskách. Jsou čtyři a u každýho je kroužek.
Lidi tam stejně lezou. Dají se tam prej najít věci, co by vůbec neměly existovat, a ve městě za ně dávaj víc než za barák.`;
const PAGE2 = EN ? `They are no heroes. There was a soldier, a mechanic from the collective farm, a medic, a thief and a hunter from near Ivankiv. One owed money, the militia was after another, a third lost his house in a fire with everything he had. One was paid to come and doesn't know by whom. And one is looking for his brother, who went over the wall in spring. He asks everybody. I'd rather not tell him I saw his brother in October.
~1 candle, 2 back of the letter, 3 blacked-out line, 4 photo.
Even the fence, everyone got past it differently. Some rode in with a convoy, some paid smugglers, some bought a hole in the fence from a guy in a bar. And one simply woke up here.
~The post office knows the order. Nobody else has a date that doesn't exist.
You won't get over the wall right away, forget it. First you have to make a living here, find a few people who won't leave you lying in a ditch, and work out --what-- who to trust. Nobody has managed that last one yet. Leave the rifle at home, it would get you as far as the first patrol.
Before you set out, get five things straight in your head: what you did for a living, what fell apart on you, what you expect from the Zone, what you do when things get rough, and how you'll get past the fence. Somebody will ask, and it's a pain making it up on the spot. I put their form in the envelope, try filling it in at home.
For the new year I wish you'd think it over. And if you won't, bring warm socks.
~Put it together and sign for me. Never out loud, and never whi((le)) anyone is looking.
Don't mind the signature, it isn't my name anyway.` : `Žádný hrdinové to nejsou. Byl tu voják, mechanik z kolchozu, felčar, zloděj i lovec od Ivankova. Jeden dlužil, po druhým šla milice, třetímu shořel dům i se vším, co měl. Jednomu někdo zaplatil a on neví kdo. A jeden tu hledá bratra, co šel za zeď na jaře. Vyptává se každýho. Já mu radši neříkám, že jsem jeho bratra viděl v říjnu.
~1 svíčka, 2 rub dopisu, 3 začerněná věta, 4 fotka.
Už přes plot se každej dostal jinak. Někdo se svezl s konvojem, někdo zaplatil pašerákům, někdo koupil díru v plotě od chlapa v hospodě. A jeden se tu prostě probudil.
~Pořadí ví pošta. Jediná tu má datum, který neexistuje.
Za zeď se hned nedostaneš, na to zapomeň. Napřed se tu musíš uživit, najít si pár lidí, co tě nenechají ležet v příkopě, a zjistit, --kdo-- komu věřit. To poslední se ještě nikomu nepovedlo. Pušku nech doma, s tou bys došel akorát k první hlídce.
Než vyrazíš, srovnej si v hlavě pět věcí: čím ses živil, co se ti sesypalo, co od Zóny čekáš, co děláš, když jde do tuhýho, a jak se dostaneš za plot. Někdo se tě na to zeptá a je blbý vymejšlet si to na místě.
Do novýho roku ti přeju, aby sis to rozmyslel. A jestli ne, vem si teplý ponožky.
~Slož to a podepiš mě. Ale nahlas ne a nikdy na svět((le)).
Podpis neřeš, stejně to není moje jméno.`;
const BACK1 = EN ? `Found in the pub kitchen, next to the d((yn))amite.
The handwriting matches nobody on file. The writer claims to be a local. The locals claim he is a local. But officially nobody lives here, so they are all lying equally.
I blacked out one sentence. Let the rest through, so we see who turns up.
Buy kerosene.` : `Nalezeno v kuch((yn))i hospody, za kamny.
Písmo nesedí k nikomu, koho máme v evidenci. Pisatel tvrdí, že je místní. Místní tvrdí, že je místní. Jenže úředně tu nikdo nebydlí, takže lžou všichni stejně.
Jednu větu jsem začernil. Zbytek pustit dál, ať vidíme, kdo přijede.
Koupit petrolej.`;

/* ---------- malování papírů ---------- */
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const W = 1536, H = 2176;
function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
/* tvar listu: natržené okraje, přehyby a zmačkání; přední i zadní strana sdílí stejný */
let SCAN, RELIEF, makeSheet;
function wear(w, h, torn) {
  const edge = [], side = (x1, y1, x2, y2, amp, nick) => {
    const n = Math.round(Math.hypot(x2 - x1, y2 - y1) / 9), nx = (y1 - y2) / (n * 9), ny = (x2 - x1) / (n * 9); let slow = 0, fast = 0, cut = 0;
    for (let i = 0; i < n; i++) {
      slow = slow * .96 + (rnd() - .5) * amp * .5; fast = (rnd() - .5) * amp * .45; if (rnd() < nick) cut = 10 + rnd() * 26; cut *= .62;
      const f = i / n, d = 7 + Math.abs(slow + fast) + cut; edge.push([x1 + (x2 - x1) * f + nx * d, y1 + (y2 - y1) * f + ny * d]);
    }
  };
  side(0, 0, w, 0, 1.2, .002); side(w, 0, w, h, 1.6, .004); side(w, h, 0, h, 1.4, .004); side(0, h, 0, 0, torn ? 26 : 1.4, torn ? .1 : .003);
  const seg = [];
  const wob = (x1, y1, x2, y2, k) => { let q = [x1, y1]; for (let i = 1; i <= 14; i++) { const r = [x1 + (x2 - x1) * i / 14 + (rnd() - .5) * 5, y1 + (y2 - y1) * i / 14 + (rnd() - .5) * 5]; seg.push([q, r, k]); q = r; } };
  wob(0, h * .335, w, h * .33, 1.5); wob(0, h * .665, w, h * .672, 1.5); wob(w * .505, 0, w * .498, h, 1.2);
  return { w, h, edge, seg, spots: Array.from({ length: 34 }, () => [rnd() * w, rnd() * h, 2 + rnd() * rnd() * 16, rnd()]) };
}
function outline(g, k) { g.beginPath(); k.edge.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); }
function mirrored(k, g, back, fn) { g.save(); if (back) { g.translate(k.w, 0); g.scale(-1, 1); } fn(); g.restore(); }
const line = (g, q, r, w, c) => { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); g.moveTo(...q); g.lineTo(...r); g.stroke(); };

function paper(g, k, base, back, pitch) {
  const { w, h } = k;
  mirrored(k, g, back, () => { outline(g, k); g.fillStyle = base; g.fill(); });
  g.globalCompositeOperation = 'source-atop';
  g.globalCompositeOperation = 'multiply';
  mirrored(k, g, back, () => g.drawImage(SCAN, 0, 0, w, h));
  g.globalCompositeOperation = 'destination-in'; mirrored(k, g, back, () => { outline(g, k); g.fill(); });
  g.globalCompositeOperation = 'source-atop';
  if (pitch) {
    for (let y = pitch * 2.2; y < h; y += pitch) for (let x = 0; x < w; x += 64) line(g, [x, y], [x + 66, y], 2, `rgba(66,74,120,${.17 + rnd() * .16})`);
    const mx = back ? w - 118 : 118; line(g, [mx, 0], [mx, h], 2.5, 'rgba(150,40,40,.36)');
  }
}
/* co se na list dostalo až potom: špína v přehybech, čaj, mastnota, ohmatané okraje */
function dirt(g, k, back, tea) {
  const { w, h } = k; g.globalCompositeOperation = 'source-atop';
  mirrored(k, g, back, () => {
    for (const [q, r, s] of k.seg) { line(g, q, r, 9 * s, `rgba(84,50,18,${.05 * s})`); line(g, q, r, 2.2 * s, `rgba(70,40,14,${.17 * s})`); if (s > 1) for (let i = 0; i < 9; i++) { const f = rnd(), x = q[0] + (r[0] - q[0]) * f, y = q[1] + (r[1] - q[1]) * f; g.fillStyle = `rgba(238,220,180,${.25 + rnd() * .4})`; g.fillRect(x - 4, y - 1.5 + (rnd() - .5) * 6, 2 + rnd() * 9, 1 + rnd() * 2.4); } }
    for (const [x, y, r, d] of k.spots) { g.fillStyle = `rgba(74,42,14,${.08 + d * .2})`; g.beginPath(); g.ellipse(x, y, r, r * (.7 + d * .3), d * 3, 0, 7); g.fill(); }
    if (tea) {
      const [x, y, r] = tea; for (let i = 0; i < 5; i++) { g.lineWidth = 3 + rnd() * 9; g.strokeStyle = `rgba(104,56,14,${.09 + rnd() * .1})`; g.beginPath(); g.arc(x + (rnd() - .5) * 7, y + (rnd() - .5) * 7, r + (rnd() - .5) * 9, rnd() * 6, 4.4 + rnd() * 8); g.stroke(); }
      const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, 'rgba(120,70,20,.03)'); q.addColorStop(.92, 'rgba(120,70,20,.12)'); q.addColorStop(1, 'rgba(120,70,20,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, 2 * r, 2 * r);
      const n = 26, bx = w * .9, by = h * .93; for (const [f, c] of [[1, .13], [.955, -1]]) { g.beginPath(); for (let i = 0; i <= n; i++) { const t = i / n * 6.283, R = (250 + 46 * Math.sin(t * 3 + 1) + 26 * Math.sin(t * 7)) * f; g.lineTo(bx + Math.cos(t) * R, by + Math.sin(t) * R * .8); } if (c > 0) { g.fillStyle = `rgba(96,54,16,${c})`; g.fill(); g.lineWidth = 4; g.strokeStyle = 'rgba(80,42,10,.26)'; g.stroke(); } }
    }
    for (const [lw, al] of [[150, .035], [70, .045], [24, .07], [6, .16]]) { outline(g, k); g.lineWidth = lw; g.strokeStyle = `rgba(72,40,12,${al})`; g.stroke(); }
  });
  g.globalCompositeOperation = 'source-over';
}
function tokens(line) {
  const out = []; let cens = false;
  for (const w of line.split(' ')) {
    let t = w; if (t.startsWith('[[')) { cens = true; t = t.slice(2); }
    const end = t.endsWith(']]'); if (end) t = t.slice(0, -2);
    const no = t.startsWith('--'); if (no) t = t.slice(2, -2);
    const m = t.match(/^(.*)\(\((.*)\)\)(.*)$/);
    out.push({ t: m ? m[1] + m[2] + m[3] : t, ring: m && [m[1], m[2]], cens, no }); if (end) cens = false;
  }
  return out;
}
/* rozvrhne text na linky; vrátí rozteč, aby šly linky nakreslit pod písmo */
function layout(g, text, font, big, foot = 0) {
  const mx = 150, right = W - 74;
  for (let P = big; ; P -= 1) {
    const size = P * 1.02, run = []; g.font = `${size}px ${font}`; const sp = g.measureText(' ').width * 1.7; let y = P * 2.2;
    for (const raw of text.split('\n')) {
      const kind = '~>^'.includes(raw[0]) ? raw[0] : '', toks = tokens(kind ? raw.slice(1) : raw); let x = mx + (kind && kind !== '^' ? 10 : P * .9);
      if (kind === '>') x = right - toks.reduce((a, k) => a + g.measureText(k.t).width + sp, 0);
      for (const k of toks) { k.w = g.measureText(k.t).width; if (x + k.w > right) { x = mx + rnd() * 16; y += P; } run.push({ ...k, x, y, ink: kind === '~' || kind === '^' }); x += k.w + sp * (.88 + rnd() * .3); }
      y += P;
    }
    if (y < H - P * .7 - foot) return { P, size, run, font };
  }
}
function write(g, m, { size, run, font, P }, color) {
  run.forEach((k, i) => {
    const c = k.ink ? m : g, drift = Math.sin(k.x * .004 + k.y * .013) * P * .06; c.save(); c.translate(k.x, k.y - P * .1 + drift + (rnd() - .5) * P * .09); c.rotate((rnd() - .5) * .036); const z = .95 + rnd() * .1; c.scale(z, .94 + rnd() * .13);
    c.font = `${size}px ${font}`; c.fillStyle = c.strokeStyle = k.ink ? '#f00' : color; const flow = .7 + .3 * Math.abs(Math.sin(i * .21)); c.globalAlpha = k.ink ? 1 : flow; c.fillText(k.t, 0, 0); c.lineWidth = size * (.008 + flow * .012); c.strokeText(k.t, 0, 0);
    if (k.no) { c.lineWidth = size * .055; c.globalAlpha = .9; for (let j = 0; j < 3; j++) { c.beginPath(); c.moveTo(-6, -size * (.12 + rnd() * .22)); c.bezierCurveTo(k.w * .3, -size * rnd() * .5, k.w * .6, -size * rnd() * .1, k.w + 8, -size * (.12 + rnd() * .22)); c.stroke(); } }
    if (k.ring) { const a = c.measureText(k.ring[0]).width, w = c.measureText(k.ring[1]).width; c.lineWidth = size * .05; c.beginPath(); c.ellipse(a + w / 2, -size * .17, w * .74, size * .42, -.12, .25, 6.9); c.stroke(); }
    c.restore();
    if (k.cens) {
      const n = run[i + 1], x2 = n && n.cens && n.y === k.y ? n.x + 6 : k.x + k.w + 10; m.save(); m.globalCompositeOperation = 'lighter'; m.lineCap = 'round';
      for (let j = 0; j < 5; j++) { const yy = k.y - P * (.66 - j * .165); m.lineWidth = P * (.2 + rnd() * .07); m.strokeStyle = `rgba(0,255,0,${.72 + rnd() * .28})`; m.beginPath(); m.moveTo(k.x - 4 - rnd() * 12, yy + (rnd() - .5) * 7); m.lineTo(x2 + rnd() * 10, yy + (rnd() - .5) * 7); m.stroke(); } m.restore();
    }
    if (!k.ink && rnd() < .035) { g.fillStyle = color; g.globalAlpha = .75; g.beginPath(); g.ellipse(k.x + k.w + 6, k.y - rnd() * 14, 2 + rnd() * 5, 2 + rnd() * 4, 0, 0, 7); g.fill(); g.globalAlpha = 1; }
  });
}
function tex(c, srgb) {
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8; return t;
}

/* ---------- scéna ---------- */
function openText() {
  const all = (PAGE1 + '\n' + PAGE2 + (openText.extra ? '\n' + openText.extra.trim().replace(/\n\s*\n/g, '\n') : '')).split('\n').filter(l => l[0] !== '~').map(l => l.replace(/^>/, '').replace(/\[\[.*\]\]/, tr('[začerněno]', '[blacked out]')).replace(/--.*?-- /g, '').replace(/\(\(|\)\)/g, ''));
  $('dtext').replaceChildren(...all.map(t => { const p = document.createElement('p'); p.textContent = t; return p; })); $('dlg').showModal(); $('dlg').scrollTop = 0;
}
/* bez 3D grafiky zůstane aspoň text dopisu, ne černá stránka */
let renderer;
try { renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); } catch (e) {
  window.hotovo = true; document.body.classList.add('fail'); $('textb').onclick = openText; $('dclose').onclick = () => $('dlg').close();
  $('msg').textContent = tr('Prohlížeč nepustil 3D grafiku. Zapni hardwarovou akceleraci, zavři ostatní panely, nebo zkus jiný prohlížeč.', 'Your browser refused 3D graphics. Turn on hardware acceleration, close other tabs, or try another browser.'); throw e;
}
renderer.domElement.addEventListener('webglcontextlost', () => { document.body.classList.add('fail'); say(tr('Grafika spadla. Načti stránku znovu.', 'The graphics crashed. Reload the page.'), true); });
document.body.prepend(renderer.domElement);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.35;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene(); scene.background = new THREE.Color('#040201');
const cam = new THREE.PerspectiveCamera(34, 1, .1, 120);

/* tlumené odlesky okolí pro kov a lak */
{
  const s = new THREE.Scene(); s.background = new THREE.Color(0x050201);
  const add = (x, y, z, w, h, c) => { const q = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(...c), side: 2 })); q.position.set(x, y, z); q.lookAt(0, 0, 0); s.add(q); };
  add(6, 5, -4, 2.2, 3, [9, 4.2, 1.2]); add(-9, 3, -6, 6, .5, [.9, .36, .12]); add(0, 9, 3, 7, 3, [.22, .1, .04]);
  const p = new THREE.PMREMGenerator(renderer); scene.environment = p.fromScene(s, .03).texture; scene.environmentIntensity = .45;
}

const load = (n, srgb) => new Promise((ok, no) => new THREE.TextureLoader().load(n, t => {
  t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping; t.repeat.set(3, 3); t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; ok(t);
}, undefined, no));

const flameU = { t: { value: 0 }, sway: { value: 0 } };
const light = new THREE.PointLight('#ffae68', 60, 0, 2);
light.castShadow = true; light.shadow.mapSize.set(1024, 1024); light.shadow.bias = -.002; light.shadow.normalBias = .02; light.shadow.radius = 5; light.shadow.camera.near = .2; light.shadow.camera.far = 40;
const fill = new THREE.PointLight('#ffb067', 0, 0, 2);
const candle = new THREE.Group();
const FLAME_Y = 4.45;
/* zapálení: časy v sekundách od ťuknutí, sirka chytne hned se škrtnutím */
const litU = { value: 0 }, match = { g: new THREE.Group(), t0: 0, stage: 'tma', wick: 0 }, IGN = .11, CATCH = 1.95, OUT = 2.9;

function lathe(pts, mat, seg = 72) { const m = new THREE.Mesh(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), seg), mat); m.castShadow = m.receiveShadow = true; return m; }

/* modely jdou jako text v JSON, soubory .glb by se na veřejném odkazu nenačetly */
const model = async n => {
  const raw = Uint8Array.from(atob((await (await fetch(`model/${n}.json`)).json()).glb), c => c.charCodeAt(0)), L = new GLTFLoader();
  L.register(q => { q.textureLoader = new THREE.TextureLoader(); return { name: 'obrazky' }; });
  const g = await L.parseAsync(raw.buffer, ''); g.scene.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.material.envMapIntensity = 1; } }); return g.scene;
};
async function buildCandle() {
  const stick = await model('svicka'); stick.scale.setScalar(19);
  stick.traverse(o => { if (o.isMesh) o.material.onBeforeCompile = q => {
    q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\nvarying float vH;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvH=position.y;');
    q.fragmentShader = q.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vH;uniform float uLit;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance+=(diffuseColor.rgb+.06)*vec3(1.,.42,.13)*2.2*uLit*pow(smoothstep(.168,.222,vH),1.6);');
    /* svícen si pod vlastním plamenem stíní, čím níž, tím víc */
    q.fragmentShader = q.fragmentShader.replace('#include <aomap_fragment>', '#include <aomap_fragment>\n float own=mix(1.,.1+.9*smoothstep(.13,.2,vH),uLit); reflectedLight.directDiffuse*=own; reflectedLight.directSpecular*=own;');
    q.uniforms.uLit = litU;
  }; });
  const flame = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.75), new THREE.ShaderMaterial({
    uniforms: flameU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
    vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec2 u;uniform float t,sway;void main(){float y=u.y;float x=(u.x-.5)*2.;x-=sway*y*y+.035*sin(y*7.-t*7.)*y;
      float w=.5*pow(clamp(y*1.9,0.,1.),.55)*pow(clamp(1.-y,0.,1.),.62);float d=abs(x)/max(w,.001);float a=smoothstep(1.,.45,d)*smoothstep(0.,.05,y);
      float core=smoothstep(.95,.1,d)*smoothstep(.1,.34,y)*smoothstep(1.,.6,y);vec3 c=mix(vec3(1.5,.42,.05),vec3(3.6,2.5,1.15),core);
      c=mix(vec3(.08,.16,.75),c,smoothstep(.04,.26,y));gl_FragColor=vec4(c*a,a);}` }));
  flame.position.y = FLAME_Y + .22; flame.name = 'flame'; flame.renderOrder = 5;
  /* vysoký plamen nad svícnem nedělá ostrý kruh: tma je jen u podstavce a rozplývá se do stran */
  const [sc, sg] = canvas(256, 256), sq = sg.createRadialGradient(128, 128, 0, 128, 128, 128); for (const [o, a] of [[0, .92], [.27, .88], [.4, .6], [.56, .34], [.75, .13], [1, 0]]) sq.addColorStop(o, `rgba(0,0,0,${a})`); sg.fillStyle = sq; sg.fillRect(0, 0, 256, 256);
  match.shade = new THREE.Mesh(new THREE.PlaneGeometry(6.8, 6.8), new THREE.MeshBasicMaterial({ map: tex(sc), transparent: true, depthWrite: false, opacity: 0 })); match.shade.rotation.x = -Math.PI / 2; match.shade.position.y = .012; match.stick = stick;
  candle.add(stick, flame, light, match.shade); match.flame = flame.clone(); match.flame.name = 'plamen';
  match.g.add(new THREE.Mesh(new THREE.BoxGeometry(.075, 2.3, .075).translate(0, -1.2, 0), new THREE.MeshStandardMaterial({ color: '#b98f58', roughness: .9 })), new THREE.Mesh(new THREE.SphereGeometry(.085, 12, 10).scale(1, 1.5, 1), new THREE.MeshStandardMaterial({ color: '#1a0d0a', roughness: 1 })));
  match.g.rotation.set(.35, 0, .62); match.g.visible = false; scene.add(match.g, match.flame); match.flame.visible = false; light.position.y = FLAME_Y;
}

function sheetMaterial(map, mask, heat, side, bump, turn) {
  const m = new THREE.MeshStandardMaterial({ map, roughness: .96, side, envMapIntensity: .2, normalMap: bump, normalScale: new THREE.Vector2(1.5, 1.5).multiplyScalar(turn), alphaTest: .5 });
  m.onBeforeCompile = s => {
    s.uniforms.maskMap = { value: mask }; s.uniforms.heatMap = { value: heat };
    s.fragmentShader = s.fragmentShader.replace('void main() {', 'uniform sampler2D maskMap,heatMap;\nvoid main() {')
      .replace('#include <map_fragment>', `#include <map_fragment>
        vec3 toL=pointLights[0].position+vViewPosition;float ld=length(toL);
        float trans=max(0.,dot(-normalize(vNormal),toL/ld))*smoothstep(3.4,.5,ld);
        vec2 mk=texture2D(maskMap,vMapUv).rg;float ht=texture2D(heatMap,vMapUv).r;
        diffuseColor.rgb*=1.-.16*ht;
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.085,.026,.006),mk.r*smoothstep(.06,.5,ht)*.95);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.012,.01,.01),mk.g*(1.-.86*smoothstep(.12,.45,trans)));`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.5,.17)*trans*2.6;');
  };
  return m;
}
const items = [];
function buildSheet(front, back, w, h, pose, curl, name) {
  const geo = new THREE.PlaneGeometry(w, h, 36, 50), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) / w * 2, y = p.getY(i) / h * 2;
    const c1 = Math.max(0, x * .55 + y * .75 - .72), c2 = Math.max(0, -x * .6 - y * .7 - .8);
    p.setZ(i, curl * (c1 * c1 * 2.4 + c2 * c2 * 1.8 + .035 * Math.cos(x * 2.1 + y) + .0));
    const fold = (v, c) => Math.max(0, 1 - Math.abs(v - c) * 3.2);
    p.setZ(i, p.getZ(i) + .07 * fold(y, .33) - .07 * fold(y, -.33) + .045 * fold(x, 0) + .018 * Math.sin(x * 9 + y * 4) * Math.cos(y * 11 - x * 3) + .02 * Math.sin(x * 4 - y * 7));
  }
  let low = Infinity; for (let i = 0; i < p.count; i++) low = Math.min(low, p.getZ(i)); geo.translate(0, 0, -low);
  geo.computeVertexNormals();
  const turn = name === 'list2' || name === 'protokol' ? -1 : name === 'fotka' || name === 'obalka' ? .3 : 1, bump = RELIEF.clone(); if (turn < 0) { bump.center.set(.5, .5); bump.rotation = Math.PI; } bump.needsUpdate = true;
  const [hc, hg] = canvas(192, 272); hg.fillStyle = '#000'; hg.fillRect(0, 0, 192, 272); const heat = tex(hc);
  const [ec] = canvas(4, 4), none = tex(ec), g = new THREE.Group();
  const f = new THREE.Mesh(geo, sheetMaterial(tex(front.c, true), front.m ? tex(front.m) : none, heat, THREE.FrontSide, bump, turn));
  const bt = tex(back.c, true); bt.wrapS = THREE.RepeatWrapping; bt.repeat.x = -1;
  const [bc, bhg] = canvas(192, 272); bhg.fillStyle = '#000'; bhg.fillRect(0, 0, 192, 272); const bheat = tex(bc), bmask = back.m ? tex(back.m) : none; bheat.wrapS = bmask.wrapS = THREE.RepeatWrapping;
  const bmat = sheetMaterial(bt, bmask, bheat, THREE.BackSide, bump, -turn), b = new THREE.Mesh(geo, bmat);
  f.castShadow = f.receiveShadow = b.receiveShadow = true; g.add(f, b);
  const it = { g, w, h, hg, heat, bhg, bheat, bmask, name, front: f, over: [], st: 'rest', way: V(0, 0, 0), lift: 0, pos: V(...pose.p), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, pose.r)) };
  g.position.copy(it.pos); g.quaternion.copy(it.q); f.userData.it = b.userData.it = it; items.push(it); scene.add(g); return it;
}
async function buildEnvelope() {
  const pic = (await load(tr('tex/obalka.jpg', 'tex/obalka_en.jpg'), true)).image, w = pic.width, h = pic.height, k = wear(w, h, false), side = back => {
    const [c, g] = canvas(w, h); mirrored(k, g, back, () => { outline(g, k); g.fillStyle = '#e9ddc3'; g.fill(); }); g.globalCompositeOperation = 'source-atop'; if (!back) g.drawImage(pic, 0, 0);
    g.globalCompositeOperation = 'multiply'; g.globalAlpha = .55; mirrored(k, g, back, () => g.drawImage(SCAN, 0, 0, w, h)); g.globalAlpha = 1; g.globalCompositeOperation = 'destination-in'; mirrored(k, g, back, () => { outline(g, k); g.fill(); }); g.globalCompositeOperation = 'source-over'; return [c, g];
  };
  const [f] = side(false), [b, g] = side(true); g.lineWidth = 5; g.strokeStyle = 'rgba(70,45,20,.4)'; g.beginPath(); g.moveTo(10, 10); g.lineTo(w / 2, h * .6); g.lineTo(w - 10, 10); g.stroke();
  return buildSheet({ c: f }, { c: b }, 7.4, 5.17, { p: [-6.0, .05, -1.0], r: .42 }, .25, 'obalka');
}
/* věci, na které jde sáhnout, kromě papírů */
const extras = [];
function extra(name, inner, act) {
  const g = new THREE.Group(); g.add(inner);
  if (act) { const b = new THREE.Box3().setFromObject(inner), z = b.getSize(V(0, 0, 0)), m = new THREE.Mesh(new THREE.BoxGeometry(Math.max(z.x, .9), Math.max(z.y, .2), Math.max(z.z, .9)), new THREE.MeshBasicMaterial({ visible: false })); b.getCenter(m.position); inner.add(m); }
  const e = { g, name, act, pos: V(0, 0, 0), lift: 0, over: [], half: new THREE.Box3().setFromObject(inner).getSize(V(0, 0, 0)).multiplyScalar(.5) }; inner.traverse(o => { o.userData.ex = e; }); extras.push(e); scene.add(g); return e; }
function settle(o, sc, rx = 0) { const i = new THREE.Group(); i.add(o); i.rotation.x = rx; i.scale.setScalar(sc); const b = new THREE.Box3().setFromObject(i), c = b.getCenter(V(0, 0, 0)); i.position.set(-c.x, -b.min.y, -c.z); const g = new THREE.Group(); g.add(i); return g; }
function flagStamp(code) {
  const [c, g] = canvas(420, 300); g.fillStyle = '#efe6d0'; g.fillRect(10, 10, 400, 280); g.save(); g.translate(40, 40); g.beginPath(); g.rect(0, 0, 340, 220); g.clip(); g.scale(340 / 60, 220 / 40);
  const p = (d, f, st, w) => { const q = new Path2D(d); if (f) { g.fillStyle = f; g.fill(q); } if (st) { g.strokeStyle = st; g.lineWidth = w; g.stroke(q); } };
  if (code === 'cs') { p('M0 0h60v20H0z', '#ece8dc'); p('M0 20h60v20H0z', '#b3202a'); p('M0 0l30 20L0 40z', '#1f4676'); }
  else { p('M0 0h60v40H0z', '#1b2f63'); p('M0 0l60 40M60 0L0 40', 0, '#ece8dc', 8); p('M0 0l60 40M60 0L0 40', 0, '#b3202a', 3); p('M30 0v40M0 20h60', 0, '#ece8dc', 13); p('M30 0v40M0 20h60', 0, '#b3202a', 8); }
  g.restore(); g.globalCompositeOperation = 'multiply'; g.globalAlpha = .8; g.drawImage(SCAN, 200, 300, 700, 500, 0, 0, 420, 300); g.globalAlpha = 1; g.globalCompositeOperation = 'destination-out';
  const hole = (x, y) => { g.beginPath(); g.arc(x, y, 9, 0, 7); g.fill(); }; for (let x = 10; x <= 410; x += 26.7) { hole(x, 8); hole(x, 292); } for (let y = 10; y <= 290; y += 28) { hole(8, y); hole(412, y); } g.fillRect(0, 0, 420, 7); g.fillRect(0, 293, 420, 7); g.fillRect(0, 0, 7, 300); g.fillRect(413, 0, 7, 300);
  const geo = new THREE.PlaneGeometry(1.7, 1.21, 10, 6), a = geo.attributes.position; for (let i = 0; i < a.count; i++) a.setZ(i, .03 + .05 * Math.pow(a.getX(i) / .85, 2)); geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex(c, true), roughness: .9, alphaTest: .5, side: 2 })); m.rotation.x = -Math.PI / 2; m.castShadow = m.receiveShadow = true; const w = new THREE.Group(); w.add(m); return w;
}
async function buildThings() {
  const [pen, holder, lighter, glasses] = await Promise.all(['pero', 'svicen', 'zapalovac', 'bryle'].map(model));
  extra('pero', settle(pen, 33), () => startSign()); extra('svicen', settle(holder, 17)); extra('zapalovac', settle(lighter, 26)); extra('bryle', settle(glasses, 14), () => openText());
  glasses.traverse(o => { if (o.isMesh && /glass$/.test(o.material.name)) { o.material.transparent = true; o.material.opacity = .13; o.castShadow = false; } });
  for (const c of ['cs', 'en']) extra(c, flagStamp(c), () => $('l-' + c).click());
}
/* rozmístění [x, y, z, otočení]: na šířku, na výšku */
const PLACE = {
  list1: [[-1.5, .38, 2.7, .36], [-1.0, .5, 2.2, .16]], list2: [[-3.3, .2, 1.9, .02], [1.5, .32, 2.9, -.2]], obalka: [[-6, .05, -1, .42], [-2.1, .05, -3.2, .16]], fotka: [[-1.1, .15, -2.5, .2], [1.1, .19, -4.6, -.14]],
  protokol: [[7, .03, 1.6, -.42], [1.9, .04, 6.4, -.06]], vzkaz: [[2.2, .42, 4.3, -.12], [.2, .6, 4.2, -.04]], pero: [[-2.1, .74, 2.6, -.85], [-1.4, .8, 3.2, -.9]], svicen: [[-4.9, 0, -7, 0], [-3.4, 0, -9, 0]],
  zapalovac: [[8.4, 0, -3.4, -.55], [3.4, 0, -7.4, -.4]], bryle: [[3.3, 0, 3.5, .5], [1.2, .3, 7.5, .3]], cs: [[4.9, 0, -3.7, .12], [-2.2, 0, 6.3, .1]], en: [[6.8, 0, -4.1, -.1], [-2.0, 0, 7.75, -.08]], svicka: [[2.9, 0, -1.7, 0], [2.7, 0, -1.3, 0]]
};
function arrange() {
  const t = cam.aspect < 1 ? 1 : 0; home.set(...PLACE.svicka[t].slice(0, 3));
  for (const it of items) { const p = PLACE[it.name][t]; it.pos.set(p[0], p[1], p[2]); it.q.setFromEuler(new THREE.Euler(-Math.PI / 2, 0, p[3])); }
  for (const e of extras) { const p = PLACE[e.name][t]; e.pos.set(p[0], p[1], p[2]); e.g.rotation.y = p[3]; }
  /* co na čem leží a kudy se to dá vytáhnout, aniž by to projelo skrz */
  const all = [...items, ...extras]; for (const o of all) { o.over = []; const go = q => { for (const u of all) if (u !== o && u.pos.y > q.pos.y + .001 && !o.over.includes(u) && cross(foot(q), foot(u))) { o.over.push(u); go(u); } }; go(o); }
  const wall = [square(home.x, home.z, 1.5), ...extras.filter(e => !e.pos.y).map(foot)];
  for (const it of items) {
    let best = 99; it.way.set(0, 0, 0); if (!it.over.length) continue;
    for (let a = 0; a < 24; a++) { const dx = Math.cos(a * Math.PI / 12), dz = Math.sin(a * Math.PI / 12); let d = 0, ok = true; for (; d < 11; d += .25) { const f = foot(it, dx * d, dz * d); if (d > .5 && wall.some(w => cross(f, w) && !cross(foot(it), w))) { ok = false; break; } if (!it.over.some(u => cross(f, foot(u)))) break; } if (ok && d < best) { best = d; it.way.set(dx * d, 0, dz * d); } }
  }
}
const square = (x, z, r) => [[x - r, z - r], [x + r, z - r], [x + r, z + r], [x - r, z + r]];
function foot(o, dx = 0, dz = 0) {
  const c = Math.cos, s = Math.sin, r = o.half ? o.g.rotation.y : PLACE[o.name][cam.aspect < 1 ? 1 : 0][3], a = o.half ? o.half.x : o.w / 2 * .96, b = o.half ? o.half.z : o.h / 2 * .96;
  return [[-a, -b], [a, -b], [a, b], [-a, b]].map(([x, z]) => [o.pos.x + dx + x * c(r) + z * s(r), o.pos.z + dz - x * s(r) + z * c(r)]);
}
/* překryv dvou natočených obdélníků (oddělující osa) */
function cross(A, B) {
  for (const P of [A, B]) for (let i = 0; i < 2; i++) { const nx = P[i + 1][1] - P[i][1], nz = P[i][0] - P[i + 1][0], a = A.map(p => p[0] * nx + p[1] * nz), b = B.map(p => p[0] * nx + p[1] * nz); if (Math.max(...a) <= Math.min(...b) || Math.max(...b) <= Math.min(...a)) return false; }
  return true;
}
function buildRoom() {
  const [c, g] = canvas(1024, 512); g.fillStyle = '#040201'; g.fillRect(0, 0, 1024, 512);
  const blob = (x, y, rx, ry, col) => { g.save(); g.translate(x, y); g.scale(rx, ry); const q = g.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(0, col); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(-1, -1, 2, 2); g.restore(); };
  blob(600, 330, 420, 190, 'rgba(84,30,9,.75)');
  const m = new THREE.Mesh(new THREE.PlaneGeometry(46, 20), new THREE.MeshBasicMaterial({ map: tex(c, true) })); m.position.set(1, 6, -15); scene.add(m); match.room = m.material;
}

/* ---------- protokol: otázky a věty jsou stejné jako v menu příběhu ve hře ---------- */
const Q = EN ? [
  ["What did you do for a living?", "Before I ended up here, I made a living as", [["Soldier / cop", "a career soldier."], ["Worker / mechanic", "a mechanic in a collective farm workshop."], ["Doctor / scientist", "a medic at a village infirmary."], ["Criminal / hustler", "a thief and a fence."], ["Hunter / farmer", "a hunter in the woods near Ivankiv."]]],
  ["What happened?", "Then it all fell apart:", [["I lost everything", "my house burned down with everything I had."], ["Trouble with the law", "the militia was after me."], ["Heard you can make good money behind the fence", "I owed money I did not have."], ["Someone close went in and never came back", "my brother went into the Zone and never came back."], ["Got offered a job behind the fence", "someone paid me to go there."], ["I just wanted out", "I wanted away from everyone."]]],
  ["What do you expect from this?", "From the Zone I expect to", [["Make money and get out", "make enough and disappear."], ["Prove that I'm worth something", "make a name for myself."], ["Find out what's really going on here", "understand what happened here."], ["Something different from the grey life", "finally live to the full."], ["Do the job I was given", "keep the promise I made."]]],
  ["What did you do when things got rough?", "When things got rough,", [["Plan B", "I always had a plan B ready."], ["The right moment", "I waited and struck at the right moment."], ["First in", "I went in first and asked questions later."], ["To the last", "I fought as long as I could stand."]]],
  ["How did you get past the fence?", "I got past the fence because", [["A guy in a bar knew a gap in the fence", "a guy in a bar sold me a hole in the fence."], ["Came with a military supply convoy", "I hid in a military convoy."], ["Crossed with a group of smugglers", "smugglers took me across."], ["Crawled through on my own", "I cut through the fence on my own."], ["Someone brought me here. I don't know who.", "someone brought me here and I do not know who."]]]
] : [
  ['Čím ses živil?', 'Než jsem skončil tady, živil jsem se jako', [['Voják / policista', 'voják z povolání.'], ['Dělník / mechanik', 'mechanik v kolchozní dílně.'], ['Lékař / vědec', 'felčar na venkovské ošetřovně.'], ['Kriminálník / podvodník', 'zloděj a překupník.'], ['Lovec / farmář', 'lovec v lesích u Ivankova.']]],
  ['Co se stalo?', 'Pak se to všechno sesypalo:', [['Přišel jsem o všechno', 'vyhořel mi dům a s ním všechno, co jsem měl.'], ['Problémy se zákonem', 'hledala mě milice.'], ['Slyšel jsem, že se za plotem dá dobře vydělat', 'dlužil jsem peníze, které jsem neměl.'], ['Někdo blízký tam odešel a nevrátil se', 'bratr odešel do Zóny a nevrátil se.'], ['Nabídli mi práci za plotem', 'někdo mi zaplatil, abych tam šel.'], ['Prostě jsem chtěl pryč', 'chtěl jsem pryč od všech.']]],
  ['Co od toho čekáš?', 'Od Zóny čekám, že', [['Vydělat a odejít', 'vydělám dost a zmizím.'], ['Dokázat, že za něco stojím', 'si udělám jméno.'], ['Zjistit, co se tu doopravdy děje', 'pochopím, co se tu stalo.'], ['Něco jiného než šedý život', 'konečně budu žít naplno.'], ['Splnit úkol, co jsem dostal', 'splním, co jsem slíbil.']]],
  ['Co jsi dělal, když šlo do tuhého?', 'Když šlo do tuhého,', [['Plán B', 'měl jsem vždycky připravený plán B.'], ['Správná chvíle', 'počkal jsem a udeřil ve správnou chvíli.'], ['První', 'šel jsem první a ptal se až potom.'], ['Do posledního', 'pral jsem se, dokud jsem stál na nohou.']]],
  ['Jak ses dostal za plot?', 'Za plot jsem se dostal tak, že', [['Chlap v hospodě znal díru v plotě', 'mi chlap v hospodě prodal díru v plotě.'], ['Přijel jsem s vojenským zásobovacím konvojem', 'jsem se schoval ve vojenském konvoji.'], ['Přešel jsem s partou pašeráků', 'mě převedli pašeráci.'], ['Prolezl jsem sám', 'jsem prostříhal plot sám.'], ['Někdo mě sem přivezl. Nevím kdo.', 'mě sem někdo přivezl a nevím kdo.']]]
];
const pick5 = [-1, -1, -1, -1, -1], boxes = []; let form;
const storyText = () => Q.map(([, a, o], i) => pick5[i] < 0 ? '' : `${a} ${o[pick5[i]][1]}`).filter(Boolean).join(' ');
function drawForm() {
  const { base, c, g } = form; g.globalCompositeOperation = 'copy'; g.drawImage(base, 0, 0); g.globalCompositeOperation = 'source-over'; boxes.length = 0;
  const ink = '#26231d', L = 130; g.fillStyle = g.strokeStyle = ink; g.textBaseline = 'alphabetic'; g.globalAlpha = .88;
  g.font = '700 62px Stroj'; g.fillText(tr('PROTOKOL', 'REPORT'), L, 150); g.font = '40px Stroj'; g.fillText(tr('o zjištění totožnosti', 'on establishing identity'), L + 350, 150); g.font = '29px Stroj'; g.fillText(tr('Vyplňte čitelně. Nečitelní budou tázáni znovu.', 'Write legibly. The illegible will be questioned again.'), L, 200);
  let y = 262, stampY = 0;
  Q.forEach(([q, , opts], i) => {
    g.lineWidth = 2.5; g.beginPath(); g.moveTo(L, y - 36); g.lineTo(W - 110, y - 36); g.stroke(); g.font = '700 42px Stroj'; if (i === 3) stampY = y + 40; g.fillText(`${i + 1}. ${q}`, L, y + 6); y += 52;
    opts.forEach(([n], j) => { g.font = '39px Stroj'; g.strokeRect(L + 6, y - 25, 28, 28); g.fillText(n, L + 58, y); boxes.push([L - 20, y - 34, W - 110, y + 12, i, j]); if (pick5[i] === j) { g.save(); g.strokeStyle = '#1d2050'; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.moveTo(L - 1, y - 30); g.lineTo(L + 41, y + 8); g.moveTo(L + 43, y - 34); g.lineTo(L + 1, y + 6); g.stroke(); g.restore(); } y += 46; });
    y += 34;
  });
  g.font = '700 34px Stroj'; g.fillText(tr('Zapsáno:', 'Recorded:'), L, y + 4); y += 50;
  const t = storyText() || tr('Zatím nic. Mlčení se zapisuje jako přiznání.', 'Nothing yet. Silence is recorded as a confession.'); g.fillStyle = '#1d2050'; let size = 56, lines; const maxY = H - 60;
  do { size -= 2; g.font = `${size}px Ruka`; lines = ['']; for (const w of t.split(' ')) { const l = lines[lines.length - 1]; if (l && g.measureText(l + ' ' + w).width > W - L - 120) lines.push(w); else lines[lines.length - 1] = l ? l + ' ' + w : w; } } while (y + (lines.length - 1) * size * 1.02 > maxY && size > 30);
  g.strokeStyle = '#1d2050'; g.lineWidth = size * .018; lines.forEach((l, i) => { g.fillText(l, L, y + i * size * 1.02); g.strokeText(l, L, y + i * size * 1.02); });
  if (!pick5.includes(-1)) {
    g.save(); g.translate(1195, stampY + 72); g.rotate(-.09); g.strokeStyle = g.fillStyle = '#86190f'; g.globalAlpha = .8; g.lineWidth = 8; g.strokeRect(-215, -72, 430, 144); g.textAlign = 'center'; g.font = '700 56px Stroj'; const [a, b] = tr('OPSAT|PŘÍBĚH', 'COPY|STORY').split('|'); g.fillText(a, 0, -8); g.fillText(b, 0, 48); g.restore();
    boxes.unshift([960, stampY - 20, 1430, stampY + 165, -1, 0]);
  }
  g.globalAlpha = 1; if (form.map) form.map.needsUpdate = true;
}
function buildForm() {
  const k = wear(W, H, false), mk = back => { const [c, g] = canvas(W, H); paper(g, k, '#d8d2bd', back, 0); dirt(g, k, back, [1230, 260, 170]); return [c, g]; };
  const [base] = mk(false), [c, g] = canvas(W, H), [b, h] = mk(true); form = { base, c, g }; drawForm();
  h.fillStyle = '#26231d'; h.globalAlpha = .85; h.font = '46px Stroj'; h.fillText(tr('Rubovou stranu nevyplňujte.', 'Do not fill in the reverse side.'), 160, 260); h.fillText(tr('Kdo ji vyplní, bude tázán proč.', 'Whoever does will be asked why.'), 160, 330);
  const it = buildSheet({ c }, { c: b }, 5.6, 7.93, { p: [7.0, .03, 1.6], r: -.42 }, .22, 'protokol'); form.map = it.front.material.map; return it;
}
async function buildPhoto() {
  const pic = (await load('tex/fotka.jpg', true)).image, w = pic.width, h = pic.height, k = wear(w, h, false), mk = back => {
    const [c, g] = canvas(w, h); outline(g, k); if (back) { g.save(); g.translate(w, 0); g.scale(-1, 1); outline(g, k); g.restore(); } g.fillStyle = '#dcd2b6'; g.fill(); g.globalCompositeOperation = 'source-atop';
    if (!back) g.drawImage(pic, 0, 0); g.globalCompositeOperation = 'multiply'; g.globalAlpha = back ? .9 : .5; g.drawImage(SCAN, 0, 0, w, h); g.globalAlpha = 1; g.globalCompositeOperation = 'destination-in'; g.save(); if (back) { g.translate(w, 0); g.scale(-1, 1); } outline(g, k); g.fill(); g.restore(); return [c, g];
  };
  const [f] = mk(false), [b, g] = mk(true); g.globalCompositeOperation = 'source-over'; g.fillStyle = g.strokeStyle = '#1d1a26'; g.font = '104px Ruka'; g.fillText(tr('Já a brácha na stavbě, jaro.', 'Me and my brother on the site, spring.'), 170, 380);
  const a = tr('Tehdy se teprv vozil ceme', 'Back then they were just carting in ceme'), x = 120; g.font = '92px Ruka'; g.fillText(a + 'nt', x, 540); g.fillText(tr('na zeď.', 'for the wall.'), x + 60, 670); const w1 = g.measureText(a).width, w2 = g.measureText('nt').width; g.lineWidth = 5; g.beginPath(); g.ellipse(x + w1 + w2 / 2, 520, w2 * .76, 46, -.12, .2, 6.9); g.stroke();
  const it = buildSheet({ c: f }, { c: b }, 4.3, 3.0, { p: [-1.1, .06, -2.5], r: .2 }, .3, 'fotka'); it.front.material.roughness = .5; return it;
}

/* ---------- podpis a poslední vzkaz ---------- */
const b64 = t => Uint8Array.from(atob(t), c => c.charCodeAt(0)), wrong = EN ? ["That's somebody else.", "Not that either. Sounds nice, though.", "Nobody here knows that name.", "If it were that easy, the censor would have it too."] : ['To je někdo jinej.', 'Taky ne. Ale zní to hezky.', 'Tohle jméno tu nikdo nezná.', 'Kdyby to bylo tak lehký, má ho cenzor taky.']; let tries = 0;
async function unlock(name) {
  const v = name.normalize('NFD').replace(/[^a-z]/gi, '').toUpperCase(), S = crypto.subtle;
  const base = await S.importKey('raw', new TextEncoder().encode(v), 'PBKDF2', false, ['deriveKey']);
  const key = await S.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: b64(SECRET.salt), iterations: SECRET.n }, base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
  return new TextDecoder().decode(await S.decrypt({ name: 'AES-GCM', iv: b64(SECRET.iv) }, key, b64(SECRET.data)));
}
/* podpis se píše rovnou na řádek dole na druhém listu, vstup z klávesnice drží neviditelné pole */
const SY = H - 215, pero = { base: null, g: null, map: null, note: '', bad: '' };
function drawSign() {
  const { base, g } = pero; if (!g) return; g.globalCompositeOperation = 'copy'; g.drawImage(base, 0, 0); g.globalCompositeOperation = 'source-over'; g.fillStyle = g.strokeStyle = '#1d1a26'; g.globalAlpha = .8;
  for (let x = 330; x < 1330; x += 17) { g.beginPath(); g.arc(x, SY + Math.sin(x * .02) * 3, 2.6, 0, 7); g.fill(); } g.lineWidth = 6; g.beginPath(); g.moveTo(268, SY - 34); g.lineTo(300, SY); g.moveTo(302, SY - 36); g.lineTo(266, SY + 2); g.stroke();
  const on = document.activeElement === $('name'), t = on ? $('name').value : pero.ok || pero.bad; g.globalAlpha = .95; g.font = '150px Ruka'; g.fillText(t, 360, SY - 14); g.lineWidth = 2.5; g.strokeText(t, 360, SY - 14); const w = g.measureText(t).width;
  if (on && pero.blink) g.fillRect(368 + w, SY - 104, 5, 96);
  if (!on && t && !pero.ok) { g.lineWidth = 8; g.beginPath(); g.moveTo(340, SY - 44); g.bezierCurveTo(360 + w * .3, SY - 78, 360 + w * .7, SY - 20, 384 + w, SY - 62); g.stroke(); }
  if (!on && pero.note) { g.font = '78px Ruka'; g.fillText(pero.note, 360, SY + 92); }
  g.globalAlpha = 1; pero.map.needsUpdate = true;
}
setInterval(() => { if (document.activeElement === $('name')) { pero.blink = !pero.blink; drawSign(); } }, 480);
function startSign() {
  if (pero.ok) { const l = items.find(i => i.name === 'list2'); if (held !== l) pick(l); return; }
  const it = items.find(i => i.name === 'list2'); if (held !== it) pick(it); spin.ty = Math.round(spin.ty / (2 * Math.PI)) * 2 * Math.PI; side = 1; aim.set(.8, .55);
  zoomK = cam.aspect > 1 ? 1.5 : 1.25; pan.set(0, .4 * it.h * HS + .3 * Math.tan(cam.fov * Math.PI / 360) * dist(it), 0); $('name').value = ''; pero.note = pero.bad = ''; $('name').focus({ preventScroll: true }); drawSign(); say('');
}
/* vzkaz je na rubu celou dobu citronem: list se otočí, plamen se zachvěje a písmo odshora hnědne */
function reveal(t) {
  const it = items.find(i => i.name === 'list2'), c = it.bmask.image, m = c.getContext('2d'), [k] = canvas(4, 4); m.fillStyle = '#000'; m.fillRect(0, 0, W, H);
  write(null, m, layout(k.getContext('2d'), t.trim().split(/\n\s*\n/).map(l => '^' + l).join('\n'), 'Ruka', 96), '#f00'); it.bhg.fillStyle = '#000'; it.bhg.fillRect(0, 0, 192, 272); it.bmask.needsUpdate = it.bheat.needsUpdate = true;
  if (held !== it) pick(it); spin.ty = (Math.round(spin.ty / (2 * Math.PI)) * 2 + 1) * Math.PI; side = 1; stand(); ui(); play('otoceni', .7); pero.t0 = performance.now(); pero.row = 0;
}
/* postup hnědnutí v řádcích mapy tepla, 0 až 272 za 9 s; začne, až se list otočí */
function browning(now) {
  if (!pero.t0) return 1; const T = (now - pero.t0) / 1000, y = Math.min(300, (T - 1.3) / 9 * 300), it = items.find(i => i.name === 'list2');
  if (y > pero.row) { const g = it.bhg.createLinearGradient(0, y - 26, 0, y); g.addColorStop(0, '#fff'); g.addColorStop(1, 'rgba(255,255,255,0)'); it.bhg.globalCompositeOperation = 'lighten'; it.bhg.fillStyle = g; it.bhg.fillRect(0, 0, 192, y); it.bhg.globalCompositeOperation = 'source-over'; it.bheat.needsUpdate = true; pero.row = y; }
  if (y >= 300) pero.t0 = 0; return 1 - .6 * Math.exp(-Math.pow((T - 1) * 2.6, 2)) * (calm ? 0 : 1) + (T < 3 && !calm ? .12 * Math.sin(T * 23) * Math.max(0, 1 - T / 3) : 0);
}
$('sign').onclick = startSign;
$('name').oninput = () => { if ($('name').value.length === 1) play('podpis', .7); drawSign(); };
$('sform').onsubmit = e => { e.preventDefault(); $('name').blur(); };
$('name').onblur = async () => {
  const n = $('name').value.trim(); $('name').value = ''; zoomK = 1; pan.set(0, 0, 0); if (held) stand(); pero.bad = n; drawSign(); if (!n) return; let t;
  try { t = await unlock(n); } catch { pero.note = wrong[tries++ % wrong.length]; drawSign(); return; }
  pero.bad = ''; pero.ok = n; pero.text = openText.extra = t; drawSign(); setTimeout(() => reveal(t), 900);
};
const copyStory = async () => { try { await navigator.clipboard.writeText(storyText()); say(tr('Opsáno. Vlož to, kam chceš.', 'Copied. Paste it wherever you like.')); } catch { $('dtext').textContent = storyText(); $('dlg').showModal(); } };
$('copy').onclick = copyStory;
function addButton(it, label) { const b = document.createElement('button'); b.textContent = label; b.onclick = () => pick(it); $('items').append(b); }

/* ---------- ovládání ---------- */
let held = null, side = 1, zoomK = 1, spin = { y: 0, x: 0, ty: 0, tx: 0 }, pan = V(0, 0, 0), aim = new THREE.Vector2(.45, -.05), look = { x: 0, y: 0 }, ready = false;
const HS = .45, home = V(2.9, 0, -1.7), ray = new THREE.Raycaster(), tmp = V(0, 0, 0);
/* titulky jako v úvodní scéně hry: psací stroj, 20 znaků za sekundu; celý text je v DOM hned, jen se odkrývá */
const say = (t, stay) => {
  const m = $('msg'), a = document.createElement('span'), b = document.createElement('span'); clearTimeout(say.t); clearInterval(say.i); m.style.opacity = t ? 1 : 0; if (!t) return;
  b.style.opacity = 0; let n = calm ? t.length : 0; const step = () => { a.textContent = t.slice(0, n); b.textContent = t.slice(n); if (n++ >= t.length) clearInterval(say.i); };
  step(); m.replaceChildren(a, b); say.i = setInterval(step, 50); if (!stay) say.t = setTimeout(() => { m.style.opacity = 0; }, t.length * 50 + 5000);
};
function dist(it) { const k = 2 * Math.tan(cam.fov * Math.PI / 360); return Math.max(it.h * HS / k, it.w * HS / (k * cam.aspect)) * 1.13 / zoomK; }
let hov = null, pending = null;
/* svíčka stojí vedle listu, na výšku pod ním */
function stand() {
  const k = Math.tan(cam.fov * Math.PI / 360) * dist(held), hw = held.w * HS / 2 / k / cam.aspect, hh = held.h * HS / 2 / k;
  if (cam.aspect > 1) aim.set(Math.min(.88, hw + .11 / cam.aspect), -.12); else aim.set(.45, Math.max(-.74, -hh - .13));
}
function pick(it) {
  if (held && held !== it) drop(held); held = it; it.st = it.over.length && it.st !== 'held' ? 'out' : 'held'; it.wait = 0; hov = null; play('papir', .8); side = 1; zoomK = 1; spin = { y: 0, x: 0, ty: 0, tx: 0 }; pan.set(0, 0, 0); stand(); ui();
  say('');
}
function drop(it) { it.st = it.over.length ? 'in' : 'rest'; }
function put() { drop(held); play('polozeni', .7); held = null; ui(); say(''); }
function turnCandle() { side = -side; if (side > 0) stand(); else aim.set(0, .1); ui(); }
function ui() { for (const b of ['flip', 'side', 'put']) $(b).hidden = !held; $('items').hidden = !!held; $('sign').hidden = !held || held.name !== 'list2'; $('copy').hidden = !held || held.name !== 'protokol' || pick5.includes(-1); $('side').textContent = side > 0 ? tr('Svíčku za papír', 'Candle behind paper') : tr('Svíčku před papír', 'Candle in front'); }
$('put').onclick = put; $('flip').onclick = () => { spin.ty += Math.PI; };
$('side').onclick = turnCandle;
const el = renderer.domElement, ndc = e => new THREE.Vector2(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2);
const pts = new Map(); let drag = null, pinch = 0;
el.addEventListener('pointerdown', e => {
  if (ready && match.stage === 'tma' && e.pointerType === 'mouse') strike();
  if (!ready || match.stage !== 'sviti') return; pts.set(e.pointerId, e); el.setPointerCapture(e.pointerId); const n = ndc(e);
  if (held) {
    const f = light.getWorldPosition(V(0, 0, 0)).project(cam), px = (n.x - f.x) * innerWidth / 2, py = (n.y - f.y) * innerHeight / 2, r = Math.max(34, innerHeight * .065);
    drag = { mode: Math.abs(px) < r && py < r && py > -r * 3.4 ? 'candle' : 'paper', x: e.clientX, y: e.clientY, ox: f.x - n.x, oy: f.y - n.y, sy: spin.ty, sx: spin.tx, px: pan.x, py: pan.y, m: 0 };
  } else drag = { mode: 'table', x: e.clientX, y: e.clientY, m: 0 };
});
function hit(e) { ray.setFromCamera(ndc(e), cam); const h = ray.intersectObjects([...items.map(i => i.g), ...extras.map(x => x.g)], true)[0], u = h && h.object.userData; return u && (u.it || (u.ex.act && u.ex)) || null; }
el.addEventListener('click', () => { if (!ready) return; wake(); strike(); const f = pending; pending = null; if (f) f(); });
el.addEventListener('pointermove', e => {
  const n = ndc(e); look.x = n.x; look.y = n.y;
  if (!drag) { if (e.pointerType === 'mouse') { hov = held || match.stage !== 'sviti' ? null : hit(e); el.style.cursor = held ? 'grab' : hov ? 'pointer' : 'default'; } return; }
  pts.set(e.pointerId, e); const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.m = Math.max(drag.m, Math.hypot(dx, dy));
  if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); if (pinch) zoomK = clamp(zoomK * d / pinch, 1, 3); pinch = d; return; }
  if (drag.mode === 'candle') aim.set(n.x + drag.ox, n.y + drag.oy);
  else if (drag.mode === 'paper') {
    if (zoomK > 1.15) { const u = 2 * Math.tan(cam.fov * Math.PI / 360) * dist(held) / innerHeight; pan.x = drag.px + dx * u; pan.y = drag.py - dy * u; }
    else { spin.ty = drag.sy + dx / Math.min(innerWidth, 900) * 4.2; spin.tx = clamp(drag.sx + dy / innerHeight * 1.6, -.8, .8); }
  }
});
function up(e) {
  if (!pts.delete(e.pointerId)) return; if (pts.size < 2) pinch = 0; if (pts.size || !drag) return;
  if (drag.m < 8 && e.type === 'pointerup') {
    if (drag.mode === 'table') { const o = hit(e); hov = null; if (o) pending = o.act || (() => pick(o)); }
    else if (drag.mode === 'candle') turnCandle();
    else {
      ray.setFromCamera(ndc(e), cam); const f = ray.intersectObjects(held.g.children)[0], X = f && f.uv.x * W, Y = f && (1 - f.uv.y) * H;
      if (!f) put();
      else if (f.object === held.front && held.name === 'list2' && Y > SY - 170) pending = startSign;
      else if (f.object === held.front && held.name === 'protokol') { const b = boxes.find(q => X > q[0] && X < q[2] && Y > q[1] && Y < q[3]); if (b && b[4] < 0) pending = copyStory; else if (b) { pick5[b[4]] = b[5]; play('krizek', .7); drawForm(); ui(); } }
    }
  }
  if (drag.mode === 'paper') {
    /* stačí krátké tažení, list se dotočí sám */
    const from = Math.round(drag.sy / Math.PI), d = spin.ty - drag.sy, to = Math.abs(d) > .3 ? from + Math.sign(d) * Math.max(1, Math.round(Math.abs(d) / Math.PI)) : from;
    if (held && to !== from) play('otoceni', .7); spin.ty = to * Math.PI; spin.tx = 0;
  }
  drag = null;
}
el.addEventListener('pointerleave', () => { hov = null; }); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
el.addEventListener('wheel', e => { e.preventDefault(); if (held) { zoomK = clamp(zoomK * (e.deltaY < 0 ? 1.1 : .9), 1, 3); if (zoomK === 1) pan.set(0, 0, 0); } }, { passive: false });
addEventListener('keydown', e => {
  if (ready && match.stage === 'tma') { strike(); return; }
  if (!held || e.target === $('name')) { if (e.key === 'Escape') $('name').blur(); return; } if (e.key === 'Escape') put();
  const k = { ArrowLeft: [-.06, 0], ArrowRight: [.06, 0], ArrowUp: [0, .06], ArrowDown: [0, -.06] }[e.key]; if (k) { aim.x += k[0]; aim.y += k[1]; e.preventDefault(); }
});
;
$('textb').onclick = openText; $('dclose').onclick = () => $('dlg').close();

/* ---------- snímek ---------- */
let composer, bloom, ratio;
function size() {
  const w = innerWidth, h = innerHeight; cam.aspect = w / h; cam.fov = cam.aspect > 1 ? 34 : 50; cam.updateProjectionMatrix(); arrange(); if (held && document.activeElement !== $('name')) stand();
  renderer.setPixelRatio(ratio); renderer.setSize(w, h, false); composer.setPixelRatio(ratio); composer.setSize(w, h);
}
addEventListener('resize', () => { if (composer && document.activeElement !== $('name')) size(); });
let last = 0, slow = 0, n = 0, I = 60, F = 0;
const qa = new THREE.Quaternion(), ea = new THREE.Euler();
/* věc pod kurzorem se nadzvedne i s tím, co na ní leží; když se list vytahuje nebo vrací, ostatní mu nadzvednutím uvolní místo */
const rise = o => items.some(i => i.st !== 'rest' && i.st !== 'held' && i.over.includes(o)) ? .85 : !held && hov && (hov === o || hov.over.includes(o)) ? .3 : 0;
/* co leželo na zvednutém listu, klesne na to, co je pod ním */
const sink = o => { const u = items.filter(i => i.over.includes(o)).sort((a, b) => b.pos.y - a.pos.y); if (!u.length || u[0].st === 'rest') return 0; const n = u.find(i => i.st === 'rest'); return n ? u[0].pos.y - n.pos.y : o.half ? o.pos.y : 0; };
const ease = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
/* zvuková karta se po ťuknutí teprve budí a začátek by spolkla: počká se, až hodiny opravdu běží (nejvýš 0,35 s), plamen jde se zvukem */
function strike() {
  if (match.stage !== 'tma') return; wake(); say(''); match.stage = 'hori'; match.t0 = Infinity; const from = performance.now();
  const go = () => { if (ac && ac.currentTime < .06 && performance.now() - from < 350) { setTimeout(go, 8); return; } play('sirka', 1); match.t0 = performance.now() + (ac && ac.outputLatency || 0) * 1000; }; go();
}
/* vrací sílu hlavního světla; to se po dobu škrtání veze na sirce, takže stíny jdou s ní */
function ignite(now, fl) {
  const m = match, T = m.stage === 'tma' ? -1 : m.stage === 'hori' ? Math.max(-1, (now - m.t0) / 1000) : 99, burn = T >= IGN && T < OUT + .35;
  m.wick = m.stage === 'sviti' ? 1 : ease((T - CATCH) / .9); litU.value = m.wick; let I = 1;
  if (m.stage !== 'sviti') {
    const w = V(home.x, FLAME_Y - .02, home.z), a = V(home.x + (cam.aspect > 1 ? 3.4 : 1.2), 2.2, home.z + 6), p = T < CATCH ? a.lerp(w, ease((T - IGN - .35) / (CATCH - IGN - .45))) : w.lerp(V(home.x + 4, 1.4, home.z + 6), ease((T - CATCH - .25) / 1.4));
    if (T < IGN) p.x += .5 * Math.sin(Math.max(0, T) * 9); const flare = T < IGN ? 0 : 1 + 1.6 * Math.exp(-(T - IGN) * 5.5), die = 1 - ease((T - OUT) / .35);
    m.g.visible = m.stage === 'hori' && T < OUT + 1; m.g.position.copy(p); m.flame.visible = burn; m.flame.position.copy(p).add(V(.02, .4, 0)); m.flame.scale.setScalar(.62 * flare * die * (1 + .08 * Math.sin(T * 31))); m.flame.rotation.y = Math.atan2(cam.position.x - p.x, cam.position.z - p.z);
    I = (burn ? .42 * flare * die * (1 - m.wick) : 0) + m.wick; p.y += .3; light.position.copy(p.lerp(V(home.x, FLAME_Y, home.z), m.wick)).sub(candle.position);
    if (T > OUT + 1.2) { m.stage = 'sviti'; m.g.visible = m.flame.visible = false; try { sessionStorage.setItem('sviti', '1'); } catch {} }
  }
  const near = m.stage === 'sviti' ? 1 : ease((T - CATCH + .75) / .6), side1 = m.stage === 'hori' && near < .35; m.stick.traverse(o => { if (o.isMesh) o.castShadow = side1; }); m.shade.material.opacity = near * clamp((candle.scale.x - .7) / .3, 0, 1);
  const f = candle.getObjectByName('flame'); f.visible = m.wick > .02; f.scale.setScalar(.25 + .75 * m.wick); f.position.y = FLAME_Y - .55 + .77 * (.25 + .75 * m.wick);
  const day = m.stage === 'tma' ? 0 : Math.min(1, I); scene.environmentIntensity = .02 + .43 * day; match.room.color.setScalar(.04 + .96 * m.wick); m.day = .035 + .965 * day; return I * fl;
}
function frame(now) {
  const dt = Math.min(.05, (now - last) / 1000 || .016), t = now / 1000, k = 1 - Math.exp(-dt * 5.5);
  if (last && ++n > 20 && n < 200) { slow += now - last > 45 ? 1 : 0; if (n % 45 === 0) { if (slow > 25 && ratio > .6) { ratio = Math.max(.6, ratio * .7); size(); } slow = 0; } }
  last = now;
  const px = calm ? 0 : look.x, py = calm ? 0 : look.y, tall = cam.aspect < 1;
  tmp.set((held ? 0 : px * .5), (tall ? 11.5 : 6.5) + (held ? 0 : py * .3), tall ? 15.4 : 14.3); cam.position.lerp(tmp, k); cam.lookAt(tall ? .2 : .55, tall ? 1.2 : 1.55, tall ? .6 : 0); cam.updateMatrixWorld();
  spin.y = mix(spin.y, spin.ty, k * 1.3 > 1 ? 1 : k * 1.3); spin.x = mix(spin.x, spin.tx, k);
  for (const it of items) {
    it.lift = mix(it.lift, rise(it), Math.min(1, k * 1.6));
    if (it.st === 'out' || it.st === 'in') {
      it.wait = (it.wait || 0) + dt; tmp.copy(it.pos).add(it.way); if (it.st === 'in') tmp.y += .05; const q = 1 - Math.exp(-dt * 10); if (it.st === 'in' || it.wait > .16) it.g.position.lerp(tmp, q);
      it.g.quaternion.slerp(it.q, q); it.g.scale.lerp(V(1, 1, 1), q); if (it.g.position.distanceTo(tmp) < .3) { it.wait = 0; it.st = it.st === 'out' ? 'held' : 'under'; }
    } else if (it.st === 'under') { const q = 1 - Math.exp(-dt * 8); it.g.position.lerp(it.pos, q); it.g.quaternion.slerp(it.q, q); it.g.scale.lerp(V(1, 1, 1), q); if (it.g.position.distanceTo(it.pos) < .12) it.st = 'rest'; }
    else if (it.st === 'held') { const d = dist(it); tmp.set(pan.x, pan.y, -d).applyMatrix4(cam.matrixWorld); it.g.position.lerp(tmp, k); qa.setFromEuler(ea.set(spin.x, spin.y, 0)).premultiply(cam.quaternion); it.g.quaternion.slerp(qa, Math.min(1, k * 1.6)); it.g.scale.lerp(V(HS, HS, HS), k); }
    else { it.g.position.lerp(tmp.copy(it.pos).setY(it.pos.y + it.lift), Math.min(1, k * 1.6)); it.g.quaternion.slerp(it.q, k); it.g.scale.lerp(V(1, 1, 1), k); }
  }
  for (const e of extras) { e.lift = mix(e.lift, rise(e) - sink(e), Math.min(1, k * 1.6)); e.g.position.set(e.pos.x, e.pos.y + e.lift, e.pos.z); }
  let s = 1;
  if (held) {
    s = HS * .36; const d = dist(held) - side * .5; ray.setFromCamera(aim, cam); const dir = ray.ray.direction, dz = dir.dot(cam.getWorldDirection(V(0, 0, 0)));
    tmp.copy(cam.position).addScaledVector(dir, d / dz); tmp.y -= FLAME_Y * s;
  } else tmp.copy(home);
  candle.position.lerp(tmp, Math.min(1, k * (drag && drag.mode === 'candle' ? 2.6 : 1.1))); const cs = mix(candle.scale.x, s, k); candle.scale.setScalar(cs);
  const fl = calm ? 1 : 1 + .05 * Math.sin(t * 11.3) + .035 * Math.sin(t * 17.9 + 1) + .05 * Math.sin(t * 3.1);
  I = mix(I, held ? (side > 0 ? .8 : 1.6) : 92, k); F = mix(F, held ? (side > 0 ? (tall ? 62 : 28) : 6) : 60, k); if (match.stage === 'sviti') light.position.set(calm ? 0 : .04 * Math.sin(t * 5), FLAME_Y, 0); const gust = browning(now); light.intensity = I * ignite(now, fl) * gust; fill.intensity = F * fl * match.day * gust; if (pero.t0) flameU.sway.value += (1 - gust) * .5; fill.position.copy(cam.position).add(V(-1.4, 1.2, 0));
  flameU.t.value = calm ? 0 : t; flameU.sway.value = calm ? 0 : .1 * Math.sin(t * 1.7) + .05 * Math.sin(t * 4.3);
  const fm = candle.getObjectByName('flame'); fm.rotation.y = Math.atan2(cam.position.x - candle.position.x, cam.position.z - candle.position.z);
  if (held && side > 0 && Math.cos(spin.y) > .8 && /^list/.test(held.name)) {
    const f = held.g.worldToLocal(light.getWorldPosition(V(0, 0, 0))), x = (f.x / held.w + .5) * 192, y = (.5 - f.y / held.h) * 272;
    if (f.z > 0 && f.z < 2.6 && x > -30 && x < 222 && y > -30 && y < 302) { const g = held.hg.createRadialGradient(x, y, 0, x, y, 48); g.addColorStop(0, `rgba(255,255,255,${dt * 4.2})`); g.addColorStop(1, 'rgba(255,255,255,0)'); held.hg.fillStyle = g; held.hg.fillRect(x - 48, y - 48, 96, 96); held.heat.needsUpdate = true; }
  }
  if (held && side > 0 && held.name === 'list2' && Math.cos(spin.y) < -.8) {
    const f = held.g.worldToLocal(light.getWorldPosition(V(0, 0, 0))), x = (.5 - f.x / held.w) * 192, y = (.5 - f.y / held.h) * 272;
    if (f.z < 0 && f.z > -2.6 && x > -30 && x < 222 && y > -30 && y < 302) { const g = held.bhg.createRadialGradient(x, y, 0, x, y, 48); g.addColorStop(0, `rgba(255,255,255,${dt * 4.2})`); g.addColorStop(1, 'rgba(255,255,255,0)'); held.bhg.fillStyle = g; held.bhg.fillRect(x - 48, y - 48, 96, 96); held.bheat.needsUpdate = true; }
  }
  composer.render();
  requestAnimationFrame(frame);
}

async function start() {
  await Promise.all(['64px Ruka', '64px Cenzor', '64px Stroj'].map(f => document.fonts.load(f, 'ěščř')));
  const [d, r, nr] = await Promise.all([load('tex/stul_diff.jpg', true), load('tex/stul_rough.jpg'), load('tex/stul_nor_gl.jpg')]);
  const [scan, relief] = await Promise.all([load('tex/papir_c.jpg', true), load('tex/papir_n.jpg')]); SCAN = scan.image; relief.repeat.set(1, 1); RELIEF = relief;
  const table = new THREE.Mesh(new THREE.PlaneGeometry(60, 40), new THREE.MeshPhysicalMaterial({ map: d, roughnessMap: r, normalMap: nr, normalScale: new THREE.Vector2(.35, .35), color: '#b98a70', roughness: .55, clearcoat: .55, clearcoatRoughness: .17, envMapIntensity: .3 }));
  table.rotation.x = -Math.PI / 2; table.receiveShadow = true; scene.add(table);
  buildRoom(); scene.add(candle, fill); await Promise.all([buildCandle(), buildThings()]);
  const sheet = makeSheet = (text, backText, tea, foot = 0, censor = false) => {
    const k = wear(W, H, true), [t] = canvas(4, 4), l = layout(t.getContext('2d'), text, 'Ruka', 96, foot);
    const make = (lay, color, back) => {
      const [c, g] = canvas(W, H), [m, q] = canvas(W, H); q.fillStyle = '#000'; q.fillRect(0, 0, W, H); paper(g, k, '#eadfc4', back, l.P); g.globalCompositeOperation = 'source-over'; if (lay) write(g, q, lay, color);
      if (back && censor) {
        g.save(); g.translate(960, 1880); g.rotate(-.11); g.strokeStyle = g.fillStyle = '#7d1a2a'; g.globalAlpha = .72; g.lineWidth = 9; g.strokeRect(-430, -120, 860, 240); g.lineWidth = 3; g.strokeRect(-412, -102, 824, 204); g.textAlign = 'center';
        g.font = '700 74px Stroj'; g.fillText(tr('VOJENSKÁ CENZURA', 'MILITARY CENSOR'), 0, -14); g.font = '46px Stroj'; g.fillText(tr('zkontrolováno, č. 117', 'inspected, No. 117'), 0, 60);
        g.globalCompositeOperation = 'destination-out'; g.globalAlpha = 1; for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(0,0,0,${rnd() * .05})`; g.fillRect(-440 + rnd() * 880, -130 + rnd() * 260, 3 + rnd() * 12, 2 + rnd() * 5); } g.restore();
      }
      dirt(g, k, back, tea); return { c, m };
    };
    return [make(l, '#1d1a26', false), make(backText && layout(t.getContext('2d'), backText, censor ? 'Cenzor' : 'Ruka', censor ? 122 : 96, censor ? 420 : 0), censor ? '#86190f' : '#1d1a26', true)];
  };
  await buildEnvelope();
  buildSheet(...sheet(PAGE2, '~' + tr('Nejdřív mě podepiš.', 'Sign for me first.'), null, 330), 5.6, 7.93, { p: [-3.3, .12, 1.9], r: .02 }, .2, 'list2');
  buildSheet(...sheet(PAGE1, BACK1, [1180, 1790, 215], 0, true), 5.6, 7.93, { p: [-1.5, .26, 2.7], r: .36 }, .8, 'list1');
  buildForm(); await buildPhoto(); for (const [n, l] of [['list1', tr('Dopis', 'Letter')], ['list2', tr('Druhý list', 'Second page')], ['obalka', tr('Obálka', 'Envelope')], ['fotka', tr('Fotka', 'Photo')], ['protokol', tr('Protokol', 'Report')]]) addButton(items.find(i => i.name === n), l);
  { const it = items.find(i => i.name === 'list2'), c = it.front.material.map.image, [b, q] = canvas(W, H); q.drawImage(c, 0, 0); Object.assign(pero, { base: b, g: c.getContext('2d'), map: it.front.material.map }); drawSign(); }
  ui(); ratio = Math.min(devicePixelRatio, innerWidth < 700 ? 1.6 : 2);
  composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }));
  bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), .2, .55, 1.15); composer.addPass(new RenderPass(scene, cam)); composer.addPass(bloom); composer.addPass(new OutputPass());
  cam.position.set(0, 8.4, 15); candle.position.copy(home); size(); prepare(); await sounds; ready = true; window.hotovo = true; document.body.classList.add('ready');
  let again = ''; try { again = sessionStorage.getItem('sviti'); } catch {}
  if (again) { match.stage = 'sviti'; } else say(tr('Ťukni a škrtni sirkou.', 'Tap to strike a match.'), true);
  requestAnimationFrame(frame);
  window.scena = { pero, ray: () => ray, put, match, strike, PLACE, zvuk: () => [ac && ac.state, Object.keys(buf).length, buf.sirka && lead(buf.sirka).toFixed(3)], rise, cam, extras, spots: () => { const o = {}; for (let y = 6; y < innerHeight; y += 12) for (let x = 6; x < innerWidth; x += 12) { const q = hit({ clientX: x, clientY: y }); if (q) (o[q.name] ||= []).push([x, y]); } for (const k in o) { const a = o[k], mx = a.reduce((t, p) => t + p[0], 0) / a.length, my = a.reduce((t, p) => t + p[1], 0) / a.length; o[k] = [...a.sort((p, q) => Math.hypot(p[0] - mx, p[1] - my) - Math.hypot(q[0] - mx, q[1] - my))[0], a.length]; } return o; },
    at: (u, v) => { const p = held.front.localToWorld(V((u / W - .5) * held.w, (.5 - v / H) * held.h, 0)).project(cam); return [(p.x + 1) / 2 * innerWidth, (1 - p.y) / 2 * innerHeight]; }, flame: () => { const p = light.getWorldPosition(V(0, 0, 0)).project(cam); return [(p.x + 1) / 2 * innerWidth, (1 - p.y) / 2 * innerHeight]; }, SY, side: () => side, story: storyText, boxAt: (i, j) => { const q = boxes.find(b => b[4] === i && b[5] === j), v = held.front.localToWorld(V(((q[0] + 60) / W - .5) * held.w, (.5 - (q[1] + 24) / H) * held.h, 0)).project(cam); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; }, light, held: () => held, pick: i => pick(typeof i === 'string' ? items.find(q => q.name === i) : items[i]), aim, setSide: v => { side = v; ui(); }, spin, setRatio: v => { ratio = v; size(); }, items };
}
start().catch(e => { window.hotovo = true; console.error(e); document.body.classList.add('fail'); $('msg').textContent = tr('Scéna se nenačetla. Text dopisu je pod tlačítkem Jen text.', 'The scene did not load. The letter is under Text only.'); });
