// Héritage 0x00 — logique du jeu (aucun drapeau en clair ici : seulement des empreintes)
"use strict";

const CHALLENGES = [
  {id:"F01", t:"Le carnet", w:"Bureau", d:"Le blog de Victor contient une note qu'il s'adressait à lui-même.",
   h:"Les navigateurs savent afficher le code source d'une page (Ctrl+U)."},
  {id:"F02", t:"Les brouillons", w:"Bureau", d:"Certaines pages ne sont pas faites pour être indexées.",
   h:"Les robots d'indexation lisent un fichier bien connu à la racine du blog : robots.txt."},
  {id:"F03", t:"Le sel oublié", w:"Archives", d:"Victor dit avoir retiré son fichier de configuration du dépôt. Vraiment ?",
   h:"git log -p, ou git show sur le commit qui précède « Oups »."},
  {id:"F04", t:"La branche orpheline", w:"Archives", d:"Une branche a été supprimée, mais Git garde ses objets.",
   h:"git fsck --lost-found (ou --unreachable), puis git show sur le commit trouvé."},
  {id:"F05", t:"Gagner du temps", w:"Bureau", d:"Faites un check-in valide sur le dead man's switch. Bonus : +24 h.",
   h:"Le script deadman.sh explique le calcul du jeton ; le sel est dans l'historique Git."},
  {id:"F06", t:"Souvenir d'Annecy", w:"Léa", d:"Une photo dit toujours plus que ce qu'elle montre.",
   h:"exiftool lea_photo_lac.png : regardez la description de l'image."},
  {id:"F07", t:"Dans les détails", w:"Léa", d:"Papa cachait toujours des choses dans les détails. Récupérez le morceau n° 1.",
   h:"Les métadonnées décrivent la méthode : bit de poids faible du canal rouge, pixel par pixel, ligne par ligne, octets en MSB d'abord."},
  {id:"F08", t:"Le sceau", w:"Hugo", d:"Un des courriels porte un sceau que seul le vrai Victor pouvait apposer.",
   h:"Les en-têtes X-… personnalisés sont souvent encodés en base64."},
  {id:"F09", t:"Le faussaire", w:"Hugo", d:"Trouvez l'adresse IP d'origine du faussaire. Format : HERITAGE{a.b.c.d}.",
   h:"Lisez les lignes Received de bas en haut : la plus basse est la plus proche de l'expéditeur."},
  {id:"F10", t:"Rien à cacher", w:"Marc", d:"Marc prétend que son téléphone est propre. Les bases SQLite ont de la mémoire.",
   h:"Un DELETE ne remet pas les octets à zéro : essayez strings marc_sms.db."},
  {id:"F11", t:"La recette", w:"Claire", d:"Ouvrez le coffre de Victor.",
   h:"Le nom du chat et l'année de naissance sont dans la section « À propos » du blog."},
  {id:"F12", t:"Ce qui a été jeté", w:"Claire", d:"L'interface du coffre n'affiche pas tout ce qu'il contient.",
   h:"Déchiffrez le fichier .vault vous-même (PBKDF2-SHA256 100 000 itérations puis AES-256-GCM) et lisez tout le JSON."},
  {id:"F13", t:"La vraie signature", w:"Notaire", d:"Deux testaments signés « Agnès Rolland ». Un seul est authentique.",
   h:"gpg --import les clés, gpg --verify chaque fichier, puis comparez l'empreinte à celle du registre de l'étude."},
  {id:"F14", t:"Le 7e mot", w:"Claire", d:"Retrouvez le mot manquant du portefeuille froid.",
   h:"En BIP39, les 4 derniers bits d'une phrase de 12 mots sont une somme de contrôle (SHA-256 de l'entropie)."},
  {id:"F15", t:"Trois sur cinq", w:"Coffre final", d:"Reconstituez la clé avec trois morceaux authentiques.",
   h:"Les morceaux authentiques : Léa (photo), Hugo (le courriel au sceau), Claire (coffre), la notaire (version signée par la bonne clé). Marc ment."},
  {id:"F16", t:"Dernières volontés", w:"Coffre final", d:"Lisez le testament jusqu'à la dernière ligne.",
   h:"Il apparaît dès que la bonne clé est reconstituée."},
];

const HINT_COST = 6 * 3600, CHECKIN_BONUS = 24 * 3600, START = 72 * 3600, SPEED = 6;
const KEY = "heritage0x00";
let S = load();

function load(){
  try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.start) return s; } catch(e){}
  return {start: Date.now(), solved:{}, hints:{}, checkin:false, penalty:0};
}
function save(){ try { localStorage.setItem(KEY, JSON.stringify(S)); } catch(e){} }

// ------------------------------------------------------------- utilitaires crypto
const enc = new TextEncoder(), dec = new TextDecoder();
const b64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
async function sha256hex(s){
  const h = await crypto.subtle.digest("SHA-256", enc.encode(s));
  return [...new Uint8Array(h)].map(b => b.toString(16).padStart(2,"0")).join("");
}
async function sha256raw(s){ return new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode(s))); }
async function aesDecrypt(rawKey, blob){
  const key = await crypto.subtle.importKey("raw", rawKey, "AES-GCM", false, ["decrypt"]);
  const pt = await crypto.subtle.decrypt({name:"AES-GCM", iv:b64(blob.iv)}, key, b64(blob.ct));
  return dec.decode(pt);
}

// ------------------------------------------------------------- horloge
function remaining(){
  const elapsed = (Date.now() - S.start) / 1000 * SPEED;
  return START - elapsed - S.penalty + (S.checkin ? CHECKIN_BONUS : 0);
}
function tick(){
  const r = Math.max(0, Math.floor(remaining()));
  const h = Math.floor(r/3600), m = Math.floor(r%3600/60), s = r%60;
  const p = n => String(n).padStart(2,"0");
  document.getElementById("clock").textContent = r > 0 ? `${p(h)}:${p(m)}:${p(s)}` : "00:00:00";
  const box = document.getElementById("clock-box");
  box.classList.toggle("dead", r <= 0);
  box.querySelector(".clock-label").textContent = r > 0 ? "Effacement du serveur dans" : "Serveur effacé — mode archive";
}
setInterval(tick, 1000);

function toast(msg){
  const t = document.getElementById("toast"); t.textContent = msg; t.classList.add("show");
  clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove("show"), 3500);
}

// ------------------------------------------------------------- onglets
document.querySelectorAll("#tabs button").forEach(b => b.onclick = () => {
  document.querySelectorAll("#tabs button").forEach(x => x.classList.toggle("active", x === b));
  document.querySelectorAll(".panel").forEach(p => p.classList.toggle("active", p.id === b.dataset.tab));
});

// ------------------------------------------------------------- drapeaux
function renderFlags(){
  const list = document.getElementById("flag-list"); list.innerHTML = "";
  for (const c of CHALLENGES){
    const done = !!S.solved[c.id];
    const el = document.createElement("div");
    el.className = "flag" + (done ? " done" : "");
    el.innerHTML = `<span class="n">${c.id}</span> <span class="where">· ${c.w}</span><h4>${done ? "✓ " : ""}${c.t}</h4><p>${c.d}</p>`;
    if (S.hints[c.id]) {
      const h = document.createElement("div"); h.className = "hint"; h.textContent = "Indice : " + c.h; el.appendChild(h);
    } else if (!done) {
      const btn = document.createElement("button"); btn.className = "ghost small"; btn.textContent = "Indice (−6 h)";
      btn.onclick = () => { if (confirm("Cet indice coûte 6 heures de jeu. On y va ?")) { S.hints[c.id] = true; S.penalty += HINT_COST; save(); renderFlags(); tick(); } };
      el.appendChild(btn);
    }
    list.appendChild(el);
  }
  document.getElementById("score").textContent = Object.keys(S.solved).length;
}

document.getElementById("flag-form").onsubmit = async e => {
  e.preventDefault();
  const v = document.getElementById("flag-in").value.trim();
  const msg = document.getElementById("flag-msg");
  const h = await sha256hex(v);
  if (h === DATA.trapHash){
    S.penalty += HINT_COST; save(); tick();
    msg.className = "msg bad"; msg.textContent = "Piège ! Ce testament est signé par une fausse clé au nom de la notaire. Le faussaire vous a coûté 6 heures.";
    return;
  }
  const id = Object.keys(DATA.flagHashes).find(k => DATA.flagHashes[k] === h);
  if (!id){ msg.className = "msg bad"; msg.textContent = "Ce drapeau n'appartient pas à cette succession."; return; }
  if (S.solved[id]){ msg.className = "msg"; msg.textContent = `Déjà trouvé (${id}).`; return; }
  S.solved[id] = Date.now(); save(); renderFlags();
  const c = CHALLENGES.find(x => x.id === id);
  msg.className = "msg ok"; msg.textContent = `✓ ${id} — ${c.t}`;
  document.getElementById("flag-in").value = "";
  if (Object.keys(S.solved).length === 16) toast(remaining() > 0 ? "Succession réglée avant l'effacement. Victor serait fier." : "Succession réglée… en mode archive.");
};

// ------------------------------------------------------------- check-in
document.getElementById("checkin-form").onsubmit = async e => {
  e.preventDefault();
  const tok = document.getElementById("checkin-token").value.trim().toLowerCase();
  const out = document.getElementById("checkin-out");
  if (!/^[0-9a-f]{16}$/.test(tok)){ out.textContent = "HTTP 400 — jeton mal formé (16 caractères hexadécimaux attendus)"; return; }
  if (await sha256hex(tok) !== DATA.checkinHash){ out.textContent = "HTTP 403 — jeton refusé"; return; }
  const txt = await aesDecrypt(await sha256raw("deadman:" + tok), DATA.checkinBlob);
  out.textContent = "HTTP 200 — " + txt;
  if (!S.checkin){ S.checkin = true; save(); const b = document.getElementById("clock-box"); b.classList.add("pulse"); setTimeout(()=>b.classList.remove("pulse"),1200); toast("+24 heures. Le serveur respire encore."); }
  tick();
};

// ------------------------------------------------------------- coffre de Claire
document.getElementById("vault-form").onsubmit = async e => {
  e.preventDefault();
  const out = document.getElementById("vault-out");
  out.innerHTML = "<p class='n'>Dérivation de la clé…</p>";
  const pw = document.getElementById("vault-pw").value;
  const v = DATA.vault;
  try {
    const base = await crypto.subtle.importKey("raw", enc.encode(pw), "PBKDF2", false, ["deriveBits"]);
    const bits = await crypto.subtle.deriveBits({name:"PBKDF2", hash:"SHA-256", salt:b64(v.salt), iterations:v.iterations}, base, 256);
    const data = JSON.parse(await aesDecrypt(new Uint8Array(bits), v));
    out.innerHTML = "";
    // l'interface ne montre que les groupes non masqués
    for (const g of data.groupes.filter(g => !g.masque_dans_interface)){
      for (const en of g.entrees){
        const d = document.createElement("div"); d.className = "vault-entry";
        d.innerHTML = `<b></b><div>utilisateur : <span class="u"></span></div><div class="s"></div><div class="n"></div>`;
        d.querySelector("b").textContent = en.titre;
        d.querySelector(".u").textContent = en.utilisateur;
        d.querySelector(".s").textContent = en.secret;
        d.querySelector(".n").textContent = en.note;
        out.appendChild(d);
      }
    }
  } catch(err){
    out.innerHTML = "<p class='err'>Mot de passe incorrect.</p>";
  }
};

// ------------------------------------------------------------- Shamir
const P = (1n << 127n) - 1n;
const mod = a => ((a % P) + P) % P;
function inv(a){ // exponentiation rapide : a^(P-2) mod P
  let r = 1n, b = mod(a), e = P - 2n;
  while (e > 0n){ if (e & 1n) r = r * b % P; b = b * b % P; e >>= 1n; }
  return r;
}
function lagrange0(pts){
  let s = 0n;
  for (let i = 0; i < pts.length; i++){
    let num = 1n, den = 1n;
    for (let j = 0; j < pts.length; j++){ if (i === j) continue; num = mod(num * -pts[j][0]); den = mod(den * (pts[i][0] - pts[j][0])); }
    s = mod(s + pts[i][1] * num % P * inv(den));
  }
  return s;
}
document.getElementById("combine").onclick = async () => {
  const out = document.getElementById("final-out");
  const lines = document.getElementById("shares-in").value.split(/\s+/).filter(Boolean);
  const pts = [], seen = new Set();
  for (const l of lines){
    const m = l.match(/^(\d+)-([0-9a-fA-F]+)$/);
    if (!m){ out.textContent = "Format invalide : " + l; return; }
    const x = BigInt(m[1]);
    if (seen.has(m[1])){ out.textContent = `Deux morceaux portent le même x (${m[1]}). Il faut choisir.`; return; }
    seen.add(m[1]); pts.push([x, BigInt("0x" + m[2])]);
  }
  if (pts.length < 3){ out.textContent = "Il faut au moins trois morceaux."; return; }
  const secretHex = lagrange0(pts).toString(16).padStart(32, "0");
  if (await sha256hex("heritage-check:" + secretHex) !== DATA.finalHash){
    out.textContent = `Secret obtenu : ${secretHex}\nLe coffre reste fermé. Au moins un de ces morceaux est faux.`;
    return;
  }
  const res = JSON.parse(await aesDecrypt(await sha256raw("heritage:" + secretHex), DATA.finalBlob));
  out.textContent = `Secret : ${secretHex}\nCoffre ouvert. ${res.flag}\n\n${res.testament}`;
};

// ------------------------------------------------------------- init
document.getElementById("marc-share").textContent = DATA.shares.marc;
document.getElementById("fpr").textContent = DATA.realFpr;
document.getElementById("reset").onclick = () => { if (confirm("Effacer toute la progression ?")) { localStorage.removeItem(KEY); S = load(); save(); renderFlags(); tick(); } };
save(); renderFlags(); tick();
