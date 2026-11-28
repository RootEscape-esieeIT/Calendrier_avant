/* =========================================================
   Vérification des réponses, entièrement côté serveur.
   Chaque fonction reçoit ce que le navigateur envoie et
   renvoie { ok: true } ou { ok: false, message?, ... }.
   ========================================================= */
'use strict';
const crypto = require('crypto');
// Les règles des mini-jeux « à tester » : le même fichier que celui du navigateur
const L = require('../public/js/logique-jeux');

function normaliser(texte) {
  return String(texte)
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '');
}

const empreinte = (jour, texte) => crypto.createHash('sha256').update('noel-os|' + jour + '|' + normaliser(texte)).digest('hex');

const estObjet = (r) => r !== null && typeof r === 'object' && !Array.isArray(r);

/* ---------- Messages, en français et en anglais ---------- */
const M = {
  fr: {
    pasRange: '🛷 Le traîneau penche : les paquets ne sont pas encore rangés du plus léger au plus lourd. Pèse les voisins dont tu n\'es pas sûr !',
    trajet: (t) => `🦌 Arrivé en <b>${t} minutes</b>… Le Père Noël a calculé qu'il existe un trajet plus rapide. Recommence !`,
    message14: 'DÉCOLLAGE À MINUIT',
    paquets: '📭 Le Pôle Sud n\'arrive pas à ouvrir le message : les paquets ne sont pas dans l\'ordre. Convertis chaque numéro binaire (4 · 2 · 1) et clique sur les paquets dans l\'ordre : 1, 2, 3…',
    debogage: (s) => `🤖 Le robot affiche <b>${s}</b> au lieu de 15… Regarde le tableau : que devient total à chaque tour ?`,
    debogageErreur: '💥 Le robot s\'arrête net : une ligne utilise une boîte qui n\'existe pas encore. Regarde le tableau !',
    mdpFaible: "💥 Ce mot de passe ne résisterait pas à l'ordinateur de glace.",
    innocent: '🔍 Ce morceau n\'a rien de suspect ! Relis le nom du site en partant de la fin : le vrai site du Père Noël est pere-noel.noel.',
    vide: 'Écris une réponse avant de valider.',
    numero: (max) => `Choisis un numéro entre 1 et ${max.toLocaleString('fr-FR')}.`,
    circuit: (n) => `🔔 Ton alarme ne réagit comme la règle que dans <b>${n} situations sur 16</b>. Regarde les lignes en rouge du tableau : qu'attendait la règle ?`,
    robotErreur: '🤖 Le robot ne comprend pas ton programme. Relance-le pour voir quelle ligne pose problème.',
    robotLong: (n, max) => `🤖 Ton programme fait ${n} lignes : la mémoire gelée du robot n'en accepte que ${max}.`,
    robotRate: '🤖 Le robot ne ramasse pas tous les cadeaux, ou ne finit pas sur le traîneau.',
    crepes: '🥞 Les invités ne lisent pas le bon mot… Recommence !',
    motifLong: 'Écris un motif (80 caractères au maximum).',
    motifInvalide: "⚠️ Ce motif n'est pas une expression régulière valide.",
    tri: (b, n) => `📦 Le robot a bien trié <b>${b} étiquettes sur ${n}</b>. Regarde celles qui sont en rouge !`,
    neuroneExemples: (n) => `🤖 Ton robot se trompe encore sur ${n} exemple(s). Règle-le pour qu'il ait tout juste avant de le tester.`,
    neuroneNouveaux: (n) => `🤖 Ton robot ne se trompe sur aucun exemple… mais il se trompe sur <b>${n} nouveau(x) jouet(s)</b> ! Il a appris par cœur au lieu de comprendre ce que les rennes aiment. Un des critères ne compte peut-être pas du tout…`,
  },
  en: {
    pasRange: "🛷 The sleigh is tilting: the parcels aren't sorted from lightest to heaviest yet. Weigh the neighbors you're not sure about!",
    trajet: (t) => `🦌 You arrived in <b>${t} minutes</b>… Santa worked out that there's a faster route. Try again!`,
    message14: 'SLEIGH AT MIDNIGHT',
    paquets: "📭 The South Pole can't open the message: the packets aren't in order. Convert each binary number (4 · 2 · 1) and click the packets in order: 1, 2, 3…",
    debogage: (s) => `🤖 The robot displays <b>${s}</b> instead of 15… Look at the table: what happens to total in each round?`,
    debogageErreur: "💥 The robot stops dead: a line uses a box that doesn't exist yet. Look at the table!",
    mdpFaible: "💥 This password wouldn't stand up to the ice computer.",
    innocent: "🔍 This piece has nothing suspicious about it! Read the website name again, starting from the end: Santa's real website is santa-claus.xmas.",
    vide: 'Type an answer before checking.',
    numero: (max) => `Pick a number between 1 and ${max.toLocaleString('en-US')}.`,
    circuit: (n) => `🔔 Your alarm only follows the rule in <b>${n} situations out of 16</b>. Look at the red rows in the table: what did the rule expect?`,
    robotErreur: "🤖 The robot doesn't understand your program. Run it again to see which line is the problem.",
    robotLong: (n, max) => `🤖 Your program has ${n} lines: the robot's frozen memory only accepts ${max}.`,
    robotRate: "🤖 The robot doesn't pick up all the presents, or doesn't end on the sleigh.",
    crepes: "🥞 The guests aren't reading the right word… Start again!",
    motifLong: 'Type a pattern (80 characters at most).',
    motifInvalide: "⚠️ This pattern isn't a valid regular expression.",
    tri: (b, n) => `📦 The robot sorted <b>${b} labels out of ${n}</b> correctly. Look at the red ones!`,
    neuroneExemples: (n) => `🤖 Your robot is still wrong about ${n} example(s). Adjust it until it gets everything right before testing it.`,
    neuroneNouveaux: (n) => `🤖 Your robot doesn't get a single example wrong… but it's wrong about <b>${n} new toy(s)</b>! It learned by heart instead of understanding what the reindeer like. Maybe one of the criteria doesn't matter at all…`,
  },
};

// Algorithme de Dijkstra : la durée du trajet le plus court entre deux lieux.
function plusCourt(aretes, depart, arrivee) {
  const dist = { [depart]: 0 };
  const faits = new Set();
  for (;;) {
    let u = null;
    for (const k of Object.keys(dist)) if (!faits.has(k) && (u === null || dist[k] < dist[u])) u = k;
    if (u === null || u === arrivee) return dist[arrivee];
    faits.add(u);
    for (const [a, b, w] of aretes) {
      const v = a === u ? b : b === u ? a : null;
      if (v !== null && !faits.has(v) && (dist[v] === undefined || dist[u] + w < dist[v])) dist[v] = dist[u] + w;
    }
  }
}

const MINI_JEUX = {
  // Guirlande binaire : les ampoules allumées doivent valoir 25 (le jour de Noël).
  1(r) {
    if (!estObjet(r) || !Array.isArray(r.bits) || r.bits.length !== 8) return { ok: false };
    return { ok: r.bits.reduce((s, b, i) => s + (b === true ? 128 >> i : 0), 0) === 25 };
  },

  // Alarme anti-Kère : le circuit doit réagir comme la règle dans les 16 situations.
  5(r, J, m) {
    const p = estObjet(r) ? r.portes : null;
    if (!L.circuitValide(p)) return { ok: false };
    const n = L.testerCircuit(p, J.widget.params[0].attendu);
    return n === 16 ? { ok: true } : { ok: false, message: m.circuit(n) };
  },

  // Robot-lutin : on relit le programme et on le rejoue sur la banquise.
  9(r, J, m) {
    const src = estObjet(r) ? r.programme : null;
    if (typeof src !== 'string' || src.length > 1000) return { ok: false };
    const cfg = J.widget.params[0];
    const a = L.analyserProgramme(src);
    if (a.erreur) return { ok: false, message: m.robotErreur };
    if (a.lignes > cfg.maxLignes) return { ok: false, message: m.robotLong(a.lignes, cfg.maxLignes) };
    return L.executerProgramme(a.prog, cfg.grille).ok ? { ok: true } : { ok: false, message: m.robotRate };
  },

  // Crêpes : on rejoue les gestes (assiette = pile, passe-plat = file).
  11(r, J, m) {
    const ops = estObjet(r) ? r.ops : null;
    if (typeof ops !== 'string' || ops.length > 40 || !/^[PFpf]*$/.test(ops)) return { ok: false };
    const cfg = J.widget.params[0];
    const x = L.simulerCrepes(cfg.arrivee, ops);
    return !x.erreur && x.servi === cfg.mot ? { ok: true } : { ok: false, message: m.crepes };
  },

  // Trieuse : le motif doit accepter toutes les vraies étiquettes et refuser toutes les fausses.
  // (Les étiquettes font 12 caractères au plus : même un motif mal écrit reste rapide à tester.)
  15(r, J, m) {
    const motif = estObjet(r) ? r.motif : null;
    if (typeof motif !== 'string' || !motif || motif.length > 80) return { ok: false, message: m.motifLong };
    let re;
    try { re = new RegExp(motif); } catch (e) { return { ok: false, message: m.motifInvalide }; }
    const { garder, jeter } = J.widget.params[0];
    const bons = garder.filter(x => re.test(x)).length + jeter.filter(x => !re.test(x)).length;
    const total = garder.length + jeter.length;
    return bons === total ? { ok: true } : { ok: false, message: m.tri(bons, total) };
  },

  // Tri à la balance : l'ordre chargé dans le traîneau doit aller du plus léger au plus lourd.
  // (r.ordre : les numéros des paquets, dans l'ordre de la rangée)
  6(r, J, m) {
    const [objets] = J.widget.params;
    const o = estObjet(r) ? r.ordre : null;
    if (!Array.isArray(o) || o.length !== objets.length || new Set(o).size !== o.length || !o.every(i => Number.isInteger(i) && objets[i])) return { ok: false };
    const poids = o.map(i => objets[i].poids);
    return poids.every((p, k) => k === 0 || poids[k - 1] <= p) ? { ok: true } : { ok: false, message: m.pasRange };
  },

  // Plus court chemin : le trajet doit exister et durer le minimum possible (calculé par Dijkstra).
  8(r, J, m) {
    const [noeuds, aretes, depart, arrivee] = J.widget.params;
    const c = estObjet(r) ? r.chemin : null;
    if (!Array.isArray(c) || c.length < 2 || c.length > 10 || c[0] !== depart || c[c.length - 1] !== arrivee || new Set(c).size !== c.length) return { ok: false };
    let total = 0;
    for (let i = 1; i < c.length; i++) {
      const a = aretes.find(([x, y]) => (x === c[i - 1] && y === c[i]) || (y === c[i - 1] && x === c[i]));
      if (!a) return { ok: false };
      total += a[2];
    }
    if (total === plusCourt(aretes, depart, arrivee)) return { ok: true };
    return { ok: false, message: m.trajet(total) };
  },

  // Paquets réseau : l'ordre choisi doit reformer le message.
  14(r, J, m) {
    const paquets = J.widget.params[0];
    const o = estObjet(r) ? r.ordre : null;
    if (!Array.isArray(o) || o.length > paquets.length || new Set(o).size !== o.length || !o.every(i => Number.isInteger(i) && paquets[i])) return { ok: false };
    if (o.map(i => paquets[i].data).join('') === m.message14) return { ok: true };
    return { ok: false, message: m.paquets };
  },

  // Débogage : on rejoue le programme corrigé ; il doit afficher le vrai total (15 kg).
  18(r, J, m) {
    const cfg = J.widget.params[0];
    const x = L.executerDebogage(estObjet(r) ? r.ordre : null, cfg.poids);
    if (x.erreur === 'invalide') return { ok: false };
    if (x.erreur) return { ok: false, message: m.debogageErreur };
    const attendu = cfg.poids.reduce((a, p) => a + p, 0);
    return x.sortie === attendu ? { ok: true } : { ok: false, message: m.debogage(x.sortie > 20 ? cfg.trop : x.sortie) };
  },

  // Hameçonnage, en détective : chaque faux message (ceux qui ont des « suspects ») doit être démasqué par
  // un morceau de son lien qui le trahit. Un morceau innocent accusé ({ choix, morceau }) est une erreur.
  21(r, J, m) {
    const messages = J.widget.params[0];
    if (!estObjet(r)) return { ok: false };
    if (estObjet(r.demasques)) {
      const ok = messages.every((x, i) => !x.suspects || (typeof r.demasques[i] === 'string' && x.suspects.includes(r.demasques[i])));
      return ok ? { ok: true } : { ok: false };
    }
    return { ok: false, message: m.innocent };
  },

  // Neurone : tout juste sur les exemples… ET sur les nouveaux jouets (la vérité reste sur le serveur).
  23(r, J, m) {
    if (!estObjet(r) || !estObjet(r.poids)) return { ok: false };
    const cfg = J.widget.params[0];
    const poids = {};
    for (const c of cfg.criteres) {
      const v = r.poids[c.k];
      if (!Number.isInteger(v) || v < -3 || v > 3) return { ok: false };
      poids[c.k] = v;
    }
    const seuil = r.seuil;
    if (!Number.isInteger(seuil) || seuil < -3 || seuil > 6) return { ok: false };
    const fautesExemples = cfg.exemples.filter(x => L.predire(poids, seuil, x.v).aime !== x.aime).length;
    if (fautesExemples) return { ok: false, message: m.neuroneExemples(fautesExemples) };
    const fautes = cfg.nouveaux.filter((x, i) => L.predire(poids, seuil, x.v).aime !== J.verite[i]).length;
    return fautes ? { ok: false, message: m.neuroneNouveaux(fautes) } : { ok: true };
  },
};

function verifier(n, reponse, J, langue = 'fr') {
  const m = M[langue] || M.fr;
  if (MINI_JEUX[n]) return MINI_JEUX[n](reponse, J, m);
  if (typeof reponse !== 'string' || reponse.length > 200 || !J.reponses) return { ok: false };
  if (!normaliser(reponse)) return { ok: false, type: 'info', message: m.vide };
  return { ok: J.reponses.includes(empreinte(n, reponse)) };
}

/* ---------- Jour 7 : la maison mystère est tirée par le serveur ---------- */
// 7 essais : juste ce qu'il faut en visant toujours le milieu (10 jusqu'au 2026-11-28 : on gagnait en jouant au hasard)
const MAISONS = 100, ESSAIS = 7; // (les mêmes que W.dichotomie dans serveur/jours.js)
const parties = new Map();
setInterval(() => {
  const limite = Date.now() - 2 * 3600 * 1000;
  for (const [k, p] of parties) if (p.debut < limite) parties.delete(k);
}, 15 * 60 * 1000).unref();

const nouvellePartie = () => ({ cible: 1 + crypto.randomInt(MAISONS), essais: 0, debut: Date.now() });

function dichotomie(joueur, corps, langue = 'fr') {
  if (!estObjet(corps)) return { erreur: true };
  if (corps.nouvelle || !parties.has(joueur)) {
    if (parties.size > 100000) parties.clear();
    parties.set(joueur, nouvellePartie());
    if (corps.nouvelle) return { essaisRestants: ESSAIS };
  }
  const p = parties.get(joueur);
  const n = Number(corps.essai);
  if (!Number.isInteger(n) || n < 1 || n > MAISONS) return { message: (M[langue] || M.fr).numero(MAISONS) };
  p.essais++;
  if (n === p.cible) { parties.delete(joueur); return { indication: 'trouve', essaisRestants: ESSAIS - p.essais, gagne: true }; }
  const indication = n < p.cible ? 'plus' : 'moins';
  if (p.essais >= ESSAIS) { parties.delete(joueur); return { indication, essaisRestants: 0, perdu: true, cible: p.cible }; }
  return { indication, essaisRestants: ESSAIS - p.essais };
}

module.exports = { verifier, dichotomie, normaliser, empreinte };
