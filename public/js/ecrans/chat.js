// Le chat du salon, pour se parler sans faire de bruit. Un bouton dans le bandeau, un panneau en bas qui laisse voir le jeu.
import { html, coin, Couronne, useEffect, useRef, useState } from '../ui.js';
import { liaison, useChat } from '../liaison.js';

const RAPIDES = ['Oui', 'Non', 'Attends', 'Chut !', 'Bien joué', 'Je sais !'];
const dispo = () => liaison.salon && liaison.salon.chat !== false && !liaison.chat.coupe;
const nonLus = (c) => c.messages.filter((m) => m.n > c.lu && m.de !== liaison.salon?.moi);
const Bulle = () => html`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 3.500h14a2.500 2.500 0 0 1 2.500 2.500v8.500A2.500 2.500 0 0 1 19 17h-7.500L6 21.500V17H5a2.500 2.500 0 0 1-2.500-2.500V6A2.500 2.500 0 0 1 5 3.500z" fill="none" stroke="#17211B" stroke-width="1.750" stroke-linejoin="round" /><path d="M7 8.500h10M7 12.200h6" stroke="#17211B" stroke-width="1.750" stroke-linecap="round" /></svg>`;

function BoutonChat() {
  const c = useChat(), n = nonLus(c).length;
  if (!dispo()) return null;
  return html`<button type="button" class="bouton-chat" aria-expanded=${c.ouvert} aria-label=${`Chat${n ? `, ${n} message${n > 1 ? 's' : ''} à lire` : ''}`} onClick=${() => liaison.ouvrirChat(!c.ouvert)}><${Bulle} />${n > 0 && html`<b>${n > 9 ? '9+' : n}</b>`}</button>`;
}
coin.dessiner = () => html`<${BoutonChat} />`;

/** Le dernier message passe quelques secondes sous le bandeau. */
function Apercu({ c }) {
  const m = nonLus(c).at(-1), vu = useRef(m?.n ?? 0), [montre, voir] = useState(null);
  useEffect(() => {
    if (!m || m.n <= vu.current) return undefined;
    vu.current = m.n; voir(m);
    const t = setTimeout(() => voir(null), 4500);
    return () => clearTimeout(t);
  }, [m?.n]);
  if (!montre || montre.n <= c.lu) return null;
  return html`<button type="button" class="apercu-chat" onClick=${() => liaison.ouvrirChat(true)}><span><strong>${montre.nom}</strong> ${montre.texte}</span></button>`;
}

function Panneau({ c }) {
  const [texte, ecrire] = useState(''), boite = useRef(), fil = useRef(), bas = useRef(true), moi = liaison.salon.moi;
  useEffect(() => { // le jeu garde la place qu'il faut au-dessus ; sur iPhone, on remonte au-dessus du clavier
    const vv = window.visualViewport, racine = document.documentElement.style;
    const placer = () => {
      if (!boite.current) return;
      const clavier = vv ? Math.max(0, innerHeight - vv.height - vv.offsetTop) : 0;
      boite.current.style.bottom = `${clavier}px`;
      racine.setProperty('--chat', `${boite.current.offsetHeight + clavier}px`);
    };
    placer();
    vv?.addEventListener('resize', placer); vv?.addEventListener('scroll', placer); addEventListener('resize', placer);
    return () => { vv?.removeEventListener('resize', placer); vv?.removeEventListener('scroll', placer); removeEventListener('resize', placer); racine.removeProperty('--chat'); };
  }, []);
  useEffect(() => { if (bas.current && fil.current) fil.current.scrollTop = fil.current.scrollHeight; }, [c.messages.at(-1)?.n]);
  const envoyer = (t) => { if (!t.trim()) return; bas.current = true; if (liaison.ecrire(t.trim())) ecrire(''); };
  return html`<section class="chat" ref=${boite} aria-label="Chat du salon" onKeyDown=${(e) => { if (e.key === 'Escape') liaison.ouvrirChat(false); }}>
    <header><h2>Chat</h2><button type="button" class="lien" onClick=${() => { liaison.couperChat(true); liaison.avertir('Chat enlevé pour toi. Pour le remettre, ouvre « ' + (liaison.partie ? `Salon ${liaison.salon.code}` : 'Vous êtes…') + ' ».'); }}>Enlever le chat</button><button type="button" class="croix" aria-label="Fermer" onClick=${() => liaison.ouvrirChat(false)}>×</button></header>
    <div class="fil-chat" ref=${fil} role="log" onScroll=${(e) => { const f = e.currentTarget; bas.current = f.scrollHeight - f.scrollTop - f.clientHeight < 40; }}>
      ${c.messages.length ? c.messages.map((m, i) => html`<p key=${m.n} class=${m.de === moi ? 'moi' : ''}>${m.de !== moi && c.messages[i - 1]?.de !== m.de && html`<small>${m.nom}<${Couronne} id=${m.de} /></small>`}<span>${m.texte}</span></p>`) : html`<p class="vide">Écrivez-vous ici sans faire de bruit. Tout le salon voit les messages.</p>`}</div>
    <div class="rapides">${RAPIDES.map((t) => html`<button key=${t} type="button" onClick=${() => { if (texte.trim()) ecrire(`${texte.trim()} ${t}`); else envoyer(t); }}>${t}</button>`)}</div>
    <form onSubmit=${(e) => { e.preventDefault(); envoyer(texte); }}><input aria-label="Ton message" placeholder="Ton message" maxlength="200" autocomplete="off" enterkeyhint="send" value=${texte} onInput=${(e) => ecrire(e.target.value)} /><button class="principal">Envoyer</button></form></section>`;
}

/** occupe : en plein mini-jeu, le chat se range et ne dérange pas. */
export function Chat({ occupe }) {
  const c = useChat();
  useEffect(() => { if (occupe && c.ouvert) liaison.ouvrirChat(false); }, [occupe]);
  if (!dispo()) return null;
  return c.ouvert ? html`<${Panneau} c=${c} />` : !occupe && html`<${Apercu} c=${c} />`;
}

/** Remettre le chat chez soi, ou le fermer pour tout le monde (l'hôte). */
export function ReglagesChat({ s, hote, agir }) {
  const c = useChat(), pourTous = s.chat !== false;
  return html`${pourTous && html`<button type="button" class="simple" onClick=${() => liaison.couperChat(!c.coupe)}>${c.coupe ? 'Remettre le chat' : 'Enlever le chat pour moi'}</button>`}
    ${hote && html`<button type="button" class="simple" onClick=${() => agir('chat', { ouvert: !pourTous })}>${pourTous ? 'Fermer le chat pour tout le monde' : 'Rouvrir le chat pour tout le monde'}</button>`}`;
}
