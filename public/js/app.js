import { render } from '/vendor/preact-htm.js';
import { html, Avis, useEffect, useState } from './ui.js';
import { useLiaison, memoire } from './liaison.js';
import { Accueil } from './ecrans/accueil.js';
import { Local } from './ecrans/local.js';
import { Salon } from './ecrans/salon.js';
import { Commentaires } from './ecrans/commentaires.js';

const codeLien = /^\/([a-z]{4})$/i.exec(location.pathname)?.[1].toUpperCase() ?? null;

function App() {
  const l = useLiaison();
  const [local, jouerLocal] = useState(false);
  const [commente, commenter] = useState(location.pathname === '/commentaires');
  const [avis, poser] = useState(null);
  const avertir = (message) => poser((a) => ({ message, n: (a?.n ?? 0) + 1 }));

  useEffect(() => { // page rechargée en pleine partie : on y retourne
    const s = l.session();
    if (s && (!codeLien || s.code === codeLien)) l.reprendre();
  }, []);
  useEffect(() => { if (l.avis) avertir(l.avis.message); }, [l.avis?.n]);
  useEffect(() => {
    if (l.salon) history.replaceState(null, '', '/' + l.salon.code);
    else if (l.statut === 'libre' && !codeLien) history.replaceState(null, '', commente ? '/commentaires' : '/');
  }, [l.salon?.code, l.statut, commente]);

  let ecran;
  if (l.salon) ecran = html`<${Salon} l=${l} />`;
  else if (commente) ecran = html`<${Commentaires} quitter=${() => { commenter(false); scrollTo(0, 0); }} />`;
  else if (local) ecran = html`<${Local} avertir=${avertir} voulu=${typeof local === 'string' ? local : null} quitter=${() => jouerLocal(false)} />`;
  else ecran = html`<${Accueil} l=${l} codeLien=${codeLien} local=${(jeu) => jouerLocal(jeu ?? true)} commenter=${() => { commenter(true); scrollTo(0, 0); }} enCours=${!!memoire.lire('fdb.local')?.partie} />`;
  return html`${ecran}<${Avis} avis=${avis} />`;
}

render(html`<${App} />`, document.getElementById('app'));
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  navigator.serviceWorker.register('/sw.js').catch(() => {});
}
