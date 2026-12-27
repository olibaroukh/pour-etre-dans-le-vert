// Tests du moteur d'actions prioritaires (extrait tel quel de pour_etre_dans_le_vert.html) :
//   node test-actions-prioritaires.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
const html = fs.readFileSync(new URL('./pour_etre_dans_le_vert.html', import.meta.url), 'utf8');
const d = html.indexOf('// ==== MOTEUR ACTIONS PRIORITAIRES (début) ===='), f = html.indexOf('// ==== MOTEUR ACTIONS PRIORITAIRES (fin) ====');
assert.ok(d > 0 && f > d, 'moteur introuvable dans le fichier');
const PEDLV_MOTEUR = new Function(html.slice(d, f) + '\nreturn PEDLV_MOTEUR;')();

const OBJ = { nb: Math.round(50 * 17 / 22), pm: 450, sop: 40, tc: 95, pack: 50, mdc: 66, luk: 12, pmpc: 80, pm1: 120, ta: 30, tva: 12, proth: Math.round(30 * 17 / 22), txc: 95, txe: 95, assur: 70, pm_aud: 2350, pm_app: 1250 };
const base = (over = {}) => ({
  OBJ, OBJ_CA: 20, CUR: '€', PRIO: {}, MAX_PRIO: 9, TAUX: {}, isReseau: false, joursEcoules: 17, joursTotal: 22, joursRest: 5, seed: '2026-12|m',
  opts: [
    { nom: 'Marie Dupont', mat: '1001', ca: 11000, nb: 20, pm: 400, sop: 22, tc: 58, pack: 30, mdc: 50, luk: 5, pmpc: 70 },
    { nom: 'Paul Martin', mat: '1002', ca: 14500, nb: 30, pm: 480, sop: 55, tc: 97, pack: 55, mdc: 70, luk: 15, pmpc: 85 },
    { nom: 'Léa Bernard', mat: '1003', ca: 9000, nb: 19, pm: 380, sop: 30, tc: 96, pack: 40, mdc: 60, luk: 8, pmpc: 80 },
    { nom: 'Karim Ali', mat: '1004', ca: 5000, nb: 8, pm: 520, sop: 35, tc: 80, pack: 50, mdc: 66, luk: 12, pmpc: 80 }],
  auds: [{ nom: 'Jo Audio', mat: '2001', proth: 6, ca: 9000, txc: 80, txe: 70, assur: 20, ta: 10, tva: 5, pm_aud: 2000, pm_app: 1100 }],
  magasins: [{ nom: 'Boulogne', pos: 92, obj: 60, ca: 40, raf: 4.0 }], anoms: [], taTot: 12, totCaAud: 9, totProth: 6, ...over });

// 1. classement : la personne qui a le plus gros enjeu passe avant, et le montant est affiché
let r = PEDLV_MOTEUR(base());
const marie = r.cards.find(c => c.titre.startsWith('Marie'));
assert.ok(marie && marie.p === 1, 'Marie (enjeu le plus fort) doit être P1');
assert.match(marie.titre, /≈ .*€ à aller chercher/);
assert.match(marie.detail, /% TC 58%/);
assert.ok(r.cards.length <= 9);
r.cards.forEach(c => assert.ok(c.detail.length <= 340, 'détail trop long : ' + c.titre + ' (' + c.detail.length + ')'));

// 2. tendance : chronique / nouveau / progrès
const histo = { '1001': [{ periode: '2026-11', tc: 57 }, { periode: '2026-10', tc: 60 }, { periode: '2026-09', tc: 55 }], '1003': [{ periode: '2026-11', pm: 455, pack: 50 }], '1004': [{ periode: '2026-11', tc: 70 }] };
r = PEDLV_MOTEUR(base({ histo }));
assert.match(r.cards.find(c => c.titre.startsWith('Marie')).detail, /4e mois sous l'objectif/);
assert.match(r.cards.find(c => c.titre.startsWith('Léa')).detail, /nouveau/);
assert.match(r.cards.find(c => c.titre.startsWith('Karim')).detail, /en progrès/);

// 3. variété : le conseil change d'un mois à l'autre pour une même situation
const m1 = PEDLV_MOTEUR(base({ joursRest: 12, seed: 'a' }));
const m2 = PEDLV_MOTEUR(base({ joursRest: 12, seed: 'a', prevSnap: m1.snapshot }));
const act = x => x.cards.find(c => c.titre.startsWith('Marie')).detail.split('▶')[1];
assert.notEqual(act(m1), act(m2), 'même conseil deux mois de suite');

// 4. bilan du mois précédent
const o2 = base({ prevSnap: { ...m1.snapshot, statuts: {} } }); o2.opts[0].tc = 75;
r = PEDLV_MOTEUR(o2);
const b = r.bilan.find(x => x.nom === 'Marie Dupont' && x.k === 'tc');
assert.ok(b && b.verdict === 'mieux' && b.avant === 58 && b.apres === 75);

// 5. mode réseau : pas de levier « nombre de ventes », libellés magasins
r = PEDLV_MOTEUR(base({ isReseau: true, auds: [], magasins: [], opts: [
  { nom: 'Paris 1', ca: 30000, nb: 50, pm: 420, sop: 20, tc: 70, pack: 30, mdc: 50, luk: 5, pmpc: 70 }, { nom: 'Paris 2', ca: 25000, nb: 40, pm: 430, sop: 25, tc: 75, pack: 35, mdc: 55, luk: 6, pmpc: 75 },
  { nom: 'Lyon', ca: 40000, nb: 60, pm: 470, sop: 45, tc: 96, pack: 55, mdc: 70, luk: 15, pmpc: 85 }, { nom: 'Nice', ca: 20000, nb: 30, pm: 380, sop: 15, tc: 60, pack: 20, mdc: 40, luk: 2, pmpc: 60 }] }));
assert.ok(r.cards.some(c => c.titre.startsWith('Réseau —')));
assert.ok(!r.cards.some(c => /Nombre de ventes/.test(c.titre)));

// 6. tout est au vert : aucune carte (le rapport complète avec des félicitations)
r = PEDLV_MOTEUR(base({ opts: [{ nom: 'A B', mat: '1', ca: 20000, nb: 30, pm: 500, sop: 50, tc: 97, pack: 60, mdc: 70, luk: 15, pmpc: 90 }], auds: [], magasins: [{ nom: 'X', pos: 105, obj: 60, ca: 60, raf: 0 }], taTot: 40 }));
assert.equal(r.cards.length, 0);

// 7. urgences : zéro vente et CA négatif passent en premier
r = PEDLV_MOTEUR(base({ anoms: [{ nom: 'Z Z', ca: -300 }] })); assert.match(r.cards[0].titre, /Anomalie CA/);
const z = base(); z.opts[3].nb = 0; r = PEDLV_MOTEUR(z); assert.ok(r.cards.slice(0, 2).some(c => /Aucune vente/.test(c.titre)));
// 8. focus du jour : équipe (≤3), individuelles nominatives, entraide ; rien en mode réseau
r = PEDLV_MOTEUR(base());
assert.ok(r.focus && r.focus.equipe.length >= 1 && r.focus.equipe.length <= 3, 'focus équipe');
assert.ok(r.focus.individuelles.length >= 1 && r.focus.individuelles.length <= 3);
r.focus.individuelles.forEach(i => { assert.ok(i.pour && i.texte.includes(i.pour), 'prénom dans le texte : ' + i.texte); });
r.focus.equipe.forEach(e => assert.ok(!/Marie|Léa|Karim/.test(e.texte), 'consigne équipe sans nom'));
assert.ok(r.focus.entraide.length <= 3);
r.focus.entraide.forEach(e => { if (e.pour) assert.notEqual(e.aidant, e.pour); });
assert.equal(PEDLV_MOTEUR(base({ isReseau: true })).focus, null);
// 9. TC du magasin sous l'objectif (cas Fresnes, 27/12) : carte magasin + Jade à 90 % n'« concrétise » plus « bien »
const fr = base({ tcMag: 89, opts: [
  { nom: 'Armelle Widar', mat: '1', ca: 13200, nb: 31, pm: 449, sop: 32, tc: 94, pack: 45, mdc: 77, luk: 20, pmpc: 106 },
  { nom: 'Julien Tarrero', mat: '2', ca: 12800, nb: 30, pm: 377, sop: 17, tc: 100, pack: 37, mdc: 75, luk: 19, pmpc: 104 },
  { nom: 'Jade Ecormier', mat: '3', ca: 7000, nb: 19, pm: 338, sop: 32, tc: 90, pack: 42, mdc: 72, luk: 13, pmpc: 110 },
  { nom: 'Emma Baroukh', mat: '4', ca: 6000, nb: 6, pm: 486, sop: 83, tc: 86, pack: 83, mdc: 74, luk: 26, pmpc: 179 }] });
r = PEDLV_MOTEUR(fr);
const ctc = r.cards.find(c => c.tag === 'mag_tc');
assert.ok(ctc, 'carte TC magasin'); assert.equal(ctc.p, 1);   // 6 pts sous l'objectif : priorité 1
assert.match(ctc.titre, /^Taux de concrétisation 89% \(obj\. 95%\) — ≈ .* de ventes perdues/);
assert.ok(ctc.detail.length <= 340, 'détail TC trop long ' + ctc.detail.length);
assert.ok(!r.cards.some(c => /concrétise bien/.test(c.detail)), 'plus de « concrétise bien » à 90 %');
assert.equal(PEDLV_MOTEUR(base({ tcMag: 94 })).cards.some(c => c.tag === 'mag_tc'), false);
console.log('moteur actions prioritaires : OK');
