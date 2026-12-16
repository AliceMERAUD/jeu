import test from 'node:test';
import assert from 'node:assert/strict';
import { ia, ERREURS_MAX, nbPilotes } from '../public/js/jeux/ia.js';
import { FEUX, MODULES, MORSE, choisirModules, creerBus, dire, distances, direTerme, hasard, manuel, nbModules, nbModulesPour, passage, secondes, vrai } from '../public/js/jeux/modules.js';
import { Salon } from '../serveur/salon.js';

const J = (n) => Array.from({ length: n }, (_, i) => ({ id: 'abcdefghij'[i], nom: 'ABCDEFGHIJ'[i] }));
const ctx = (t = 0, plus = {}) => ({ maintenant: t, hote: true, ...plus });
const regle = (l, b, m) => l.find((x) => !x.si || vrai(x.si, b, m));

/** Résout un module comme une équipe : avec ce que voit le pilote, et le manuel que le téléphone des guides a réécrit tout seul. Jamais la solution. */
const EQUIPE = {
  fils: (v, R, b) => { const { alors } = regle(R[v.fils.length], b, v); return { i: alors.k === 'n' ? alors.n - 1 : v.fils.lastIndexOf(alors.c) }; },
  leviers: (v, R, b) => ({ valeur: v.couleurs.map((_, i) => vrai(R[i], b, { couleurs: v.couleurs, i })) }),
  panneaux: (v, R) => { const c = R.filter((x) => v.boutons.every((s) => x.includes(s))); assert.equal(c.length, 1, 'une seule colonne possible'); const s = c[0].filter((x) => v.boutons.includes(x))[v.faits.length]; return { i: v.boutons.indexOf(s) }; },
  soute: (v, R, b) => { const { ordre } = regle(R, b, v), l = v.valises.map((x, i) => ({ ...x, i })); const t = { leger: () => l.sort((x, y) => x.kg - y.kg), lourd: () => l.sort((x, y) => y.kg - x.kg), alpha: () => l.sort((x, y) => x.e.localeCompare(y.e)), inverse: () => l.sort((x, y) => y.e.localeCompare(x.e)), gauche: () => l, droite: () => l.reverse() }[ordre](); return { i: t[v.faits.length].i }; },
  bouton: (v, R, b, j) => { if (!v.tenu) return { geste: regle(R.regles, b, v).geste }; const c = String(R.bandes[v.tenu]); let s = j.reste; while (!`${Math.floor(s / 60)}${String(s % 60).padStart(2, '0')}`.includes(c)) s--; j.attendre(j.reste - s); return { geste: 'relacher', affiche: s }; },
  girouette: (v, R) => { const l = R.filter((m) => [...m].every((x, i) => v.colonnes[i].includes(x))); assert.equal(l.length, 1, 'un seul mot possible'); assert.ok(v.colonnes.every((c) => c.length >= 3 && new Set(c).size === c.length)); return { valeur: l[0] }; },
  clignotants: (v, R, b, j) => ({ c: R[vrai(R.si, b) ? 'oui' : 'non'][Math.min(2, j.erreurs)][v.suite[v.saisie]] }),
  composteur: (v, R, b) => { const n = { valises: b.valises, fin: +b.plaque[5], debut: +b.plaque[3], voyants: b.voyants.filter((x) => x.on).length, ligne: b.ligne % 10, t0: +v.ticket[0], t1: +v.ticket[1], t2: +v.ticket[2], t3: +v.ticket[3] }; return { valeur: R.map((l) => (n[l.a] + (l.b ? n[l.b] : 0) + l.plus + (l.si && vrai(l.si, b) ? l.bonus : 0)) % 10).join('') }; },
  annonces: (v, R) => { const lu = v.boutons[R.lire[v.affiche]]; return { i: v.boutons.indexOf(R.listes[lu].find((m) => v.boutons.includes(m))) }; },
  gps: (v, R) => { const g = R.filter((x) => [...x.reperes].sort().join() === [...v.reperes].sort().join()); assert.equal(g.length, 1, 'un seul plan possible'); const d = distances(g[0], v.but), n = Object.entries({ gauche: -1, droite: 1, haut: -v.t, bas: v.t }).find(([s, x]) => { const c = v.pos + x; return c >= 0 && c < v.t ** 2 && !(s === 'gauche' && v.pos % v.t === 0) && !(s === 'droite' && v.pos % v.t === v.t - 1) && passage(g[0], v.pos, c) && d[c] < d[v.pos]; }); return { sens: n[0] }; },
  sieges: (v, R, b, j) => { const m = j.note, x = R[v.etape][v.affiche]; if (v.etape === 0) m.length = 0; const i = { place: () => x.n - 1, numero: () => v.boutons.indexOf(x.n), memePlace: () => m[x.e - 1][0], memeNumero: () => v.boutons.indexOf(m[x.e - 1][1]) }[x.k](); m.push([i, v.boutons[i]]); return { i }; },
  cables: (v, R, b) => ({ i: v.cables.findIndex((c, i) => !v.coupes.includes(i) && { C: true, N: false, P: vrai({ k: R.pair ? 'paire' : 'impaire' }, b), S: b.valises > R.valises, V: b.voyants.some((x) => x.n === R.voyant && x.on) }[R.cases[c.couleur][c.signe]]) }),
  phares: (v, R) => { const l = Object.fromEntries(Object.entries(MORSE).map(([a, b]) => [b, a])); return { valeur: R[v.morse.map((x) => l[x]).join('')] }; },
};

test('IA : les 13 modules se résolvent toujours avec le manuel, à tous les niveaux', () => {
  const vus = {};
  for (let niveau = 1; niveau <= 20; niveau++) for (let k = 0; k < 60; k++) {
    const r = hasard(niveau * 1000 + k), b = creerBus(r), graine = Math.floor(r() * 2 ** 31), M = manuel(graine, niveau); assert.deepEqual(M, manuel(graine, niveau), 'même graine, même manuel');
    assert.match(b.plaque, /^[A-Z]{2}-\d{3}-[A-Z]{2}$/);
    for (const [id, R] of Object.entries(M)) {
      const def = MODULES[id], m = def.creer(r, R, b, niveau), j = { reste: 500, erreurs: k % 3, r, note: [], attendre(s) { this.reste -= s; } }; let x, coups = 0; vus[id] = (vus[id] ?? 0) + 1;
      assert.ok(!JSON.stringify(def.vue(m)).includes('"sol"') && !('mot' in def.vue(m) && id !== 'bouton'), 'la solution ne sort pas');
      do { assert.ok(++coups < 80, id); x = def.agir(m, EQUIPE[id](def.vue(m), R, b, j), R, j); assert.ok(x === 'avance' || x === 'resolu', `${id} niveau ${niveau} : ${x} ${JSON.stringify(def.vue(m))}`); } while (x !== 'resolu');
    }
  }
  assert.deepEqual(Object.keys(vus).sort(), Object.keys(MODULES).sort());
});

test('IA : le manuel se lit, change vraiment, et les réponses sont variées', () => {
  const textes = new Set(), voir = (o) => { if (o && typeof o === 'object') { if (o.k && !['n', 'de', 'place', 'numero', 'memePlace', 'memeNumero'].includes(o.k)) { const t = dire(o); assert.ok(t !== '?' && !/undefined|NaN/.test(t), JSON.stringify(o)); textes.add(t); } Object.values(o).forEach(voir); } };
  const fils = new Set(), gestes = {}, ordres = {}, sols = {};
  for (let k = 0; k < 400; k++) { const r = hasard(k), M = manuel(k * 31 + 7, 9), b = creerBus(r); voir(M); fils.add(JSON.stringify(M.fils)); for (const l of M.composteur) assert.ok(direTerme(l.a)); const g = MODULES.bouton.creer(r, M.bouton, b, 9).sol; gestes[g] = (gestes[g] ?? 0) + 1; const o = MODULES.soute.creer(r, M.soute, b, 9); ordres[o.sol.join('')] = 1; const s = MODULES.fils.creer(r, M.fils, b, 9).sol; sols[s] = (sols[s] ?? 0) + 1; }
  assert.ok(textes.size > 80); assert.equal(fils.size, 400, 'jamais deux fois le même manuel'); assert.ok(gestes.bref > 80 && gestes.tenir > 80, JSON.stringify(gestes)); assert.ok(Object.keys(ordres).length > 60); assert.ok(Object.keys(sols).length >= 5 && Math.max(...Object.values(sols)) < 180, JSON.stringify(sols));
});

test('IA : les mauvaises réponses sont refusées', () => {
  let faux = 0;
  for (let k = 0; k < 300; k++) { const r = hasard(k), b = creerBus(r), M = manuel(k, 8), j = { reste: 300, erreurs: 0, r };
    const f = MODULES.fils.creer(r, M.fils, b, 8), i = (f.sol + 1) % f.fils.length; assert.equal(MODULES.fils.agir(f, { i }), 'faux'); assert.equal(MODULES.fils.agir(f, { i }), null, 'déjà coupé'); assert.equal(MODULES.fils.agir(f, { i: f.sol }), 'resolu');
    const g = MODULES.gps.creer(r, M.gps, b, 8); for (const sens of ['gauche', 'droite', 'haut', 'bas', 'x']) { const avant = g.pos, x = MODULES.gps.agir({ ...g }, { sens }, M.gps, j); if (x === 'faux') faux++; assert.equal(g.pos, avant); }
    const p = MODULES.bouton.creer(r, M.bouton, b, 8); p.sol = 'bref'; MODULES.bouton.agir(p, { geste: 'tenir' }, M.bouton, j); assert.equal(MODULES.bouton.agir(p, { geste: 'relacher', affiche: 300 }, M.bouton, j), 'faux', 'il fallait un appui bref');
    const q = MODULES.bouton.creer(r, M.bouton, b, 8); q.sol = 'tenir'; MODULES.bouton.agir(q, { geste: 'tenir' }, M.bouton, j); const c = M.bouton.bandes[q.tenu], s = [...Array(60).keys()].map((x) => 240 + x).find((x) => `${Math.floor(x / 60)}${String(x % 60).padStart(2, '0')}`.includes(String(c))); assert.equal(MODULES.bouton.agir(q, { geste: 'relacher', affiche: s }, M.bouton, { ...j, reste: s - 30 < 0 ? 0 : 200 }), `${Math.floor(200 / 60)}20`.includes(String(c)) ? 'resolu' : 'faux', 'on ne peut pas mentir sur le chrono');
    const bad = [['fils', { i: 'x' }], ['leviers', { valeur: [1] }], ['leviers', {}], ['panneaux', { i: 9 }], ['soute', {}], ['girouette', { valeur: 5 }], ['clignotants', { c: 'rose' }], ['composteur', { valeur: '12' }], ['annonces', { i: -1 }], ['sieges', {}], ['cables', { i: 77 }], ['phares', { valeur: 3 }]];
    for (const [id, a] of bad) assert.equal(MODULES[id].agir(MODULES[id].creer(r, M[id], b, 8), a, M[id], j), null, id);
  }
  assert.ok(faux > 300); assert.equal(FEUX.length, 4);
});

test('IA : de plus en plus de modules, les nouveaux arrivent à leur niveau, le temps se resserre', () => {
  let avant = 0, marge = 99;
  for (let n = 1; n <= 20; n++) { const l = choisirModules(hasard(n), n); assert.equal(l.length, nbModules(n)); assert.ok(l.length >= avant); avant = l.length; for (const id of l) assert.ok(MODULES[id].des <= n); if (n > 1) for (const [id, m] of Object.entries(MODULES)) if (m.des === n) assert.ok(l.includes(id), `${id} doit être là au niveau ${n}`);
    const m = secondes(l, n) / l.reduce((s, id) => s + MODULES[id].cout, 0); if (n > 1) assert.ok(m < marge + 0.35); marge = Math.min(marge, m); assert.ok(secondes(l, n, 'rapide') < secondes(l, n) && secondes(l, n) < secondes(l, n, 'tranquille')); }
  assert.ok(nbModules(1) === 2 && nbModules(10) === 9 && nbModules(20) === 13);
});

/** Joue un niveau entier avec seulement les vues, comme de vrais téléphones. */
function jouer(etat, t) {
  ia.agir(etat, etat.pilotes[0], { type: 'commencer', essai: etat.essai }, ctx(t)); assert.equal(etat.phase, 'jeu'); const guide = etat.ordre.find((p) => p !== etat.pilotes[0]), note = {};
  for (let k = 0; etat.phase === 'jeu'; k++) {
    assert.ok(k < 900); const v = JSON.parse(JSON.stringify(ia.vue(etat, etat.pilotes[0]))), g = JSON.parse(JSON.stringify(ia.vue(etat, guide))), M = manuel(g.manuel.graine, g.niveau); ia.tic(etat, ctx(t)); if (etat.portes?.limite) ia.agir(etat, etat.pilotes[0], { type: 'portes' }, ctx(t));
    const i = v.modules.findIndex((m) => !m.fait), m = v.modules[i], j = { reste: Math.ceil((etat.fin - t) / 1000), erreurs: v.erreurs, note: note[i] ??= [], attendre(s) { t += s * 1000; } };
    const a = EQUIPE[m.type](m.d, M[m.type], v.bus, j); if (a.geste === 'relacher') ia.tic(etat, ctx(t)); if (etat.portes?.limite) ia.agir(etat, etat.pilotes[0], { type: 'portes' }, ctx(t)); ia.agir(etat, etat.pilotes[0], { type: 'module', m: i, essai: v.essai, ...a }, ctx(t)); t += 400;
  }
  return t;
}

test('IA : une équipe qui suit le manuel va du niveau 1 au niveau 20', () => {
  const e = ia.creer(J(4), {}, ctx()); let t = 1000; const pilotes = [];
  for (let n = 1; n <= 20; n++) { assert.equal(e.niveau, n); assert.equal(e.phase, 'pret'); pilotes.push(e.pilotes[0]); const { graine } = e; t = jouer(e, t); assert.ok(e.gagne, `niveau ${n} : ${e.cause}`); assert.equal(e.erreurs, 0); ia.agir(e, 'a', { type: 'suivant', essai: e.essai }, ctx(t)); assert.notEqual(e.graine, n < 20 ? graine : -1); }
  assert.equal(e.phase, 'fin'); for (const p of 'abcd') assert.equal(pilotes.filter((x) => x === p).length, 5, 'chacun pilote autant'); assert.equal(e.historique.length, 20); assert.equal(ia.vainqueurs(e), null);
});

test('IA : chacun ne voit que ce qu’il doit', () => {
  for (let k = 0; k < 40; k++) {
    const e = ia.creer(J(4), { niveau: 9, partage: k % 2 === 1 }, ctx()); assert.ok(!('manuel' in ia.vue(e, 'a')) && !('graine' in ia.vue(e, 'a')) && !ia.vue(e, e.pilotes[0]).modules); ia.agir(e, 'b', { type: 'piloter' }, ctx()); assert.equal(e.pilotes[0], 'b'); ia.agir(e, 'c', { type: 'commencer', essai: 1 }, ctx());
    const p = ia.vue(e, 'b'); assert.ok(p.modules && p.bus && !p.manuel); assert.ok(!JSON.stringify(p).match(/"sol"|graine/)); const pages = new Set(); for (const g of 'acd') { const v = ia.vue(e, g); assert.ok(!v.modules && !v.bus); v.manuel.pages.forEach((x) => pages.add(x)); if (k % 2) assert.ok(v.manuel.pages.length <= 5); else assert.equal(v.manuel.pages.length, 13); } assert.equal(pages.size, 13, 'à eux tous, ils ont toutes les pages');
    ia.agir(e, 'a', { type: 'module', m: 0, i: 0, essai: 1 }, ctx()); assert.equal(e.erreurs, 0, 'un guide ne touche à rien');
  }
  const e = ia.creer(J(10), { niveau: 1, partage: true }, ctx()); ia.agir(e, e.pilotes[0], { type: 'commencer', essai: 1 }, ctx()); for (const g of e.ordre) if (!e.pilotes.includes(g)) assert.ok(ia.vue(e, g).manuel.pages.length >= 1, 'même avec beaucoup de guides, chacun a une page');
});

test('IA : erreurs, temps écoulé, portes, départ du pilote et salon', () => {
  let e = ia.creer(J(3), {}, ctx()); ia.agir(e, 'a', { type: 'commencer', essai: 1 }, ctx()); const [pilote] = e.pilotes; for (let k = 0; k < ERREURS_MAX; k++) { assert.equal(e.phase, 'jeu'); const i = e.modules.findIndex((m) => m.type === 'leviers'); if (i < 0) { e.modules[0] = { type: 'leviers', fait: false, p: 0, d: { couleurs: ['rouge'], depart: [false], sol: [true] } }; } const n = e.modules.findIndex((m) => m.type === 'leviers'); ia.agir(e, pilote, { type: 'module', essai: 1, m: n, valeur: e.modules[n].d.sol.map((x) => !x) }, ctx(1000)); }
  assert.equal(e.phase, 'bilan'); assert.equal(e.gagne, false); assert.equal(e.cause, 'leviers'); const g = e.graine; ia.agir(e, 'b', { type: 'suivant', essai: 1 }, ctx(2000)); assert.equal(e.niveau, 1, 'on réessaie le même niveau'); assert.notEqual(e.graine, g); assert.notEqual(e.pilotes[0], pilote); assert.equal(e.erreurs, 0); ia.agir(e, 'b', { type: 'suivant', essai: 1 }, ctx(2000)); assert.equal(e.essai, 2, 'double appui sans effet');
  ia.agir(e, 'a', { type: 'forcer' }, ctx(0)); assert.equal(ia.tic(e, ctx(e.fin - 1)), false); assert.equal(ia.tic(e, ctx(e.fin)), true); assert.equal(e.cause, 'temps'); ia.agir(e, 'a', { type: 'arreter' }, ctx()); assert.equal(e.phase, 'fin');
  e = ia.creer(J(3), { niveau: 6 }, ctx()); ia.agir(e, 'a', { type: 'commencer', essai: 1 }, ctx(0)); let t = e.portes.prochaine; assert.ok(ia.tic(e, ctx(t))); assert.ok(ia.vue(e, e.pilotes[0]).portes); assert.ok(!ia.vue(e, e.ordre.find((p) => p !== e.pilotes[0])).portes); ia.agir(e, e.pilotes[0], { type: 'portes' }, ctx(t + 1000)); assert.equal(e.erreurs, 0); t = e.portes.prochaine; ia.tic(e, ctx(t)); ia.tic(e, ctx(t + 20_000)); assert.equal(e.erreurs, 1, 'portes oubliées');
  const parti = e.pilotes[0]; ia.partir(e, parti, ctx(t)); assert.ok(e.ordre.includes(e.pilotes[0]) && e.phase === 'jeu'); assert.ok(ia.vue(e, e.pilotes[0]).modules, 'le suivant prend le volant'); ia.partir(e, e.pilotes[0], ctx(t)); assert.equal(e.phase, 'fin');
  const s = new Salon('TEST', () => 5000), [a, b] = [s.entrer('Ana'), s.entrer('Bob')]; s.agir(a, { type: 'choisir', jeu: 'ia' }); s.agir(a, { type: 'lancer' }); s.jouer(b, { type: 'commencer', essai: 1 }); assert.equal(s.partie.phase, 'pret', 'on attend que tout le monde soit prêt'); s.jouer(a, { type: 'commencer', essai: 1 }); const c = s.entrer('Cléo'); assert.ok(s.vue(c).partie.manuel, 'un retardataire aide tout de suite'); assert.ok(JSON.stringify(s.vue(c)).length < 2500, 'le manuel ne passe pas par le réseau');
});

test('IA : à 5 ou plus, plusieurs pilotes, et une équipe qui se parle va jusqu’au niveau 20', () => {
  assert.deepEqual([2, 3, 4, 5, 6, 7, 9, 10].map(nbPilotes), [1, 1, 1, 2, 2, 3, 3, 4]);
  for (const nb of [5, 7, 10]) {
    const e = ia.creer(J(nb), {}, ctx()); let t = 1000; const tours = {};
    for (let n = 1; n <= 20; n++) {
      assert.equal(e.pilotes.length, nbPilotes(nb)); assert.equal(new Set(e.pilotes).size, e.pilotes.length); for (const p of e.pilotes) tours[p] = (tours[p] ?? 0) + 1;
      assert.ok(e.pilotes.every((_, p) => e.modules.some((m) => m.p === p)), 'chaque pilote a au moins un module'); assert.equal(e.modules.length, nbModulesPour(n, e.pilotes.length));
      ia.agir(e, 'a', { type: 'commencer', essai: e.essai }, ctx(t)); const note = {};
      const vues = () => Object.fromEntries(e.ordre.map((p) => [p, JSON.parse(JSON.stringify(ia.vue(e, p)))])), V0 = vues(), guides = e.ordre.filter((p) => !e.pilotes.includes(p));
      assert.deepEqual(Object.assign({}, ...e.pilotes.map((p) => V0[p].bus)), e.bus, 'à eux tous, les pilotes ont toutes les infos'); assert.ok(e.pilotes.every((p) => Object.keys(V0[p].bus).length < 4));
      const pages = new Set(guides.flatMap((g) => V0[g].manuel.pages)); assert.equal(pages.size, Object.values(MODULES).filter((m) => m.des <= n).length); for (const [id, l] of Object.entries(V0[e.pilotes[0]].pagesDe)) for (const g of guides) assert.equal(l.includes(g), V0[g].manuel.pages.includes(id), 'on sait qui a la page'); for (const g of guides) assert.ok(V0[g].manuel.pages.some((id) => e.modules.some((m) => m.type === id)), 'chaque guide a une page qui sert');
      for (let k = 0; e.phase === 'jeu'; k++) {
        assert.ok(k < 3000); ia.tic(e, ctx(t)); for (const p of e.pilotes) if (ia.vue(e, p).portes) ia.agir(e, p, { type: 'portes' }, ctx(t));
        const V = vues(), bus = Object.assign({}, ...e.pilotes.map((p) => V[p].bus)), p = e.pilotes[k % e.pilotes.length], v = V[p]; if (!v.modules) { assert.ok(v.manuel && !v.manuel.partage, 'celui qui a fini aide'); continue; }
        const m = v.modules.find((x) => !x.fait), M = manuel(V[guides[0]].manuel.graine, v.niveau), j = { reste: Math.ceil((e.fin - t) / 1000), erreurs: v.erreurs, note: note[m.i] ??= [], attendre(s) { t += s * 1000; } }, a = EQUIPE[m.type](m.d, M[m.type], bus, j);
        for (const q of e.pilotes) if (q !== p) { const avant = e.dernier?.n; ia.agir(e, q, { type: 'module', m: m.i, essai: v.essai, ...a }, ctx(t)); assert.equal(e.dernier?.n, avant, 'on ne touche pas au tableau d’un autre'); }
        if (a.geste === 'relacher') { ia.tic(e, ctx(t)); for (const q of e.pilotes) if (ia.vue(e, q).portes) ia.agir(e, q, { type: 'portes' }, ctx(t)); } ia.agir(e, p, { type: 'module', m: m.i, essai: v.essai, ...a }, ctx(t)); t += 150;
      }
      assert.ok(e.gagne, `${nb} joueurs, niveau ${n} : ${e.cause}`); assert.equal(e.erreurs, 0); ia.agir(e, 'a', { type: 'suivant', essai: e.essai }, ctx(t));
    }
    const l = Object.values(tours); assert.equal(l.length, nb); assert.ok(Math.max(...l) - Math.min(...l) <= 1, 'chacun pilote autant');
  }
});

test('IA : à plusieurs pilotes, les départs et les coupures de réseau ne bloquent personne', () => {
  const ligne = (...l) => ({ enLigne: new Set(l) }), e = ia.creer(J(6), { niveau: 6 }, ctx()); ia.agir(e, e.ordre.find((p) => !e.pilotes.includes(p)), { type: 'piloter', de: e.pilotes[1] }, ctx()); assert.equal(new Set(e.pilotes).size, 2); ia.agir(e, 'a', { type: 'commencer', essai: 1 }, ctx(0));
  const [p, q] = e.pilotes, g = e.ordre.find((x) => !e.pilotes.includes(x)); assert.equal(ia.vue(e, p).max, 4); assert.equal(ia.tic(e, ctx(1, ligne(...e.ordre))), false);
  assert.equal(ia.tic(e, ctx(2, ligne(...e.ordre.filter((x) => x !== g)))), true, 'un guide disparaît : ses pages vont aux autres'); const pages = new Set(e.ordre.filter((x) => !e.pilotes.includes(x) && x !== g).flatMap((x) => ia.vue(e, x).manuel.pages)); assert.equal(pages.size, 10);
  ia.tic(e, ctx(3, ligne(...e.ordre.filter((x) => x !== p)))); assert.ok(!e.pilotes.includes(p) && e.pilotes.includes(q) && e.pilotes.length === 2); assert.ok(ia.vue(e, e.pilotes[0]).modules.length, 'son remplaçant a ses modules'); assert.ok(ia.vue(e, p).manuel, 'à son retour, il est guide');
  for (const x of e.ordre.filter((y) => !e.pilotes.includes(y)).slice(0, 3)) ia.partir(e, x, ctx(4)); assert.equal(e.ordre.length, 3); const [r] = e.pilotes; ia.partir(e, r, ctx(5)); assert.equal(e.pilotes.length, 1, 'il faut garder un guide'); assert.equal(e.phase, 'jeu'); assert.equal(ia.vue(e, e.pilotes[0]).modules.length, e.modules.length); assert.equal(Object.keys(ia.vue(e, e.pilotes[0]).bus).length, 4);
  const l = ia.creer(J(8), {}, ctx(0, { local: true })); assert.equal(l.pilotes.length, 1, 'un seul téléphone : un seul tableau');
});
