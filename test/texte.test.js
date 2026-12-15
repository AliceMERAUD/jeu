import test from 'node:test';
import assert from 'node:assert/strict';
import { chercher, comparer, estTrouve, estVide, tropProche } from '../public/js/jeux/texte.js';

const niveau = (phrase, mot) => chercher(phrase, mot)?.niveau ?? null;

test('un mot piège est reconnu dans une phrase, accents et pluriels compris', () => {
  for (const [p, m] of [
    ['on y va avec des Éléphants !', 'éléphant'], ['les chevaux', 'cheval'], ['GATEAU', 'gâteau'], ['la tour eiffel', 'Tour Eiffel'],
    ['deux bateaux', 'bateau'], ['c.h.a.t', 'chat'], ['un c h a t', 'chat'], ['ch4t', 'chat'], ["l'école", 'école'],
  ]) assert.equal(niveau(p, m), 'exact', `${p} / ${m}`);
});

test('un mot piège mal orthographié est repéré', () => {
  for (const [p, m] of [
    ['un éléfan', 'éléphant'], ['le boulangé', 'boulanger'], ['un shat', 'chat'],
    ['ordinnateur', 'ordinateur'], ['ordianteur', 'ordinateur'], ['tourne vis', 'tournevis'], ['pomedeterre', 'pomme de terre'],
    ['garson', 'garçon'], ['kafé', 'café'], ['bato', 'bateau'], ['farmacie', 'pharmacie'], ['chokolat', 'chocolat'],
    ['anniverssaire', 'anniversaire'], ['vélau', 'vélo'], ['fenaitre', 'fenêtre'], ['arrêt bus', 'arrêt de bus'], ['kouto', 'couteau'],
  ]) assert.ok(['exact', 'faute'].includes(niveau(p, m)), `${p} / ${m} → ${niveau(p, m)}`);
});

test('pas de fausse alerte sur des mots différents', () => {
  for (const [p, m] of [
    ['un achat', 'chat'], ['la mer', 'mère noël'], ['une porte', 'portefeuille'], ['le pain', 'pin parasol'], ['une poire', 'poivre'],
    ['il fait chaud dehors', 'chat'], ['une table', 'tableau'], ['le roi est là', 'loi'], ['un bus', 'but'], ['la lune', 'dune'],
  ]) assert.ok(!['exact', 'faute'].includes(niveau(p, m)), `${p} / ${m} → ${niveau(p, m)}`);
});

test('bonne réponse : fautes tolérées, mais pas un autre mot', () => {
  for (const [p, m] of [['c’est un hélicoptere ?', 'hélicoptère'], ['elicoptère', 'hélicoptère'], ['tour eifel', 'tour Eiffel'], ['la tartiflete', 'tartiflette']]) {
    assert.ok(estTrouve(p, m), `${p} / ${m}`);
  }
  for (const [p, m] of [['boulangerie', 'boulanger'], ['princesse', 'prince'], ['tour', 'tour Eiffel'], ['cochon', 'cornichon']]) {
    assert.ok(!estTrouve(p, m), `${p} / ${m}`);
  }
});

test('le meneur ne peut pas donner la réponse', () => {
  for (const [p, m] of [['le boulanger', 'boulangerie'], ['Eiffel', 'tour Eiffel'], ['princesse', 'prince charmant'], ['va chez le pharmacien', 'pharmacie']]) {
    assert.ok(tropProche(p, m), `${p} / ${m}`);
  }
  assert.equal(tropProche('ça roule et ça transporte des gens', 'bus'), null);
});

test('même famille, mots vides', () => {
  assert.equal(comparer('prince', 'princesse'), 'famille');
  assert.ok(estVide('le') && estVide('de la') && estVide('') && !estVide('eau'));
});
