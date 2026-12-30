import { render } from '/vendor/preact-htm.js';
import { html, Avis, useEffect, useState } from './ui.js';
import { useLiaison, memoire } from './liaison.js';
import { Accueil } from './ecrans/accueil.js';
import { Local } from './ecrans/local.js';
import { Salon } from './ecrans/salon.js';
import { Commentaires } from './ecrans/commentaires.js';
import { Credits } from './ecrans/credits.js';
import { Confidentialite } from './ecrans/confidentialite.js';

const codeLien = /^\/([a-z]{4})$/i.exec(location.pathname)?.[1].toUpperCase() ?? null;

function App() {
  const l = useLiaison();
  const [local, jouerLocal] = useState(false);
  const [commente, commenter] = useState(location.pathname === '/commentaires');
  const [credits, voirCredits] = useState(location.pathname === '/credits');
  const [prive, voirPrive] = useState(location.pathname === '/confidentialite');
  const [avis, poser] = useState(null), [ecrit, ecrire] = useState(false); // ecrit : le panneau des commentaires, par-dessus la page
  const avertir = (message) => poser((a) => ({ message, n: (a?.n ?? 0) + 1 }));

  useEffect(() => { // page rechargée en pleine partie : on y retourne
    const s = l.session();
    if (s && (!codeLien || s.code === codeLien)) l.reprendre();
  }, []);
  useEffect(() => { if (l.avis) avertir(l.avis.message); }, [l.avis?.n]);
  useEffect(() => {
    if (l.salon) history.replaceState(null, '', '/' + l.salon.code);
    else if (l.statut === 'libre' && !codeLien) history.replaceState(null, '', commente ? '/commentaires' : credits ? '/credits' : prive ? '/confidentialite' : '/');
  }, [l.salon?.code, l.statut, commente, credits, prive]);

  let ecran;
  if (l.salon) ecran = html`<${Salon} l=${l} />`;
  else if (commente) ecran = html`<${Commentaires} quitter=${() => { commenter(false); scrollTo(0, 0); }} />`;
  else if (credits) ecran = html`<${Credits} quitter=${() => { voirCredits(false); scrollTo(0, 0); }} />`;
  else if (prive) ecran = html`<${Confidentialite} quitter=${() => { voirPrive(false); scrollTo(0, 0); }} commenter=${() => ecrire(true)} />`;
  else if (local) ecran = html`<${Local} avertir=${avertir} voulu=${typeof local === 'string' ? local : null} quitter=${() => jouerLocal(false)} />`;
  else ecran = html`<${Accueil} l=${l} codeLien=${codeLien} local=${(jeu) => jouerLocal(jeu ?? true)} commenter=${() => { commenter(true); scrollTo(0, 0); }} credits=${() => { voirCredits(true); scrollTo(0, 0); }} enCours=${!!memoire.lire('fdb.local')?.partie} />`;
  const sujet = l.partie?.jeu ?? l.salon?.choix ?? (local ? memoire.lire('fdb.local')?.choix : '');
  return html`${ecran}${!commente && html`<footer class="pied"><button class="lien" onClick=${() => ecrire(true)}>Mettre tes idées ou commentaires</button>${!l.salon && !local && !prive && html`<button class="lien" onClick=${() => { voirCredits(false); voirPrive(true); scrollTo(0, 0); }}>Confidentialité</button>`}</footer>`}
    ${ecrit && html`<${Commentaires} dessus sujet=${sujet} quitter=${() => ecrire(false)} />`}<${Avis} avis=${avis} />`;
}

render(html`<${App} />`, document.getElementById('app'));
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  navigator.serviceWorker.register('/sw.js').catch(() => {});
}
