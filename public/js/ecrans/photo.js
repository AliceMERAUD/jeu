// Appareil photo dans la page. Le site ne voit que l'image qu'on prend ici : il n'a aucun accès à la galerie,
// et rien n'est enregistré sur le téléphone.
import { html, useEffect, useRef, useState } from '../ui.js';

export const photoPossible = () => !!navigator.mediaDevices?.getUserMedia;
const COTE = 800; // taille maximale envoyée, en pixels

/** onPhoto reçoit une image JPEG et renvoie une promesse : faux si l'envoi a raté. */
export function AppareilPhoto({ chose, onPhoto, onFermer }) {
  const video = useRef(), flux = useRef(null);
  const [cote, tourner] = useState('environment'), [prise, prendre] = useState(null), [erreur, dire] = useState(null), [envoi, envoyer] = useState(false);
  const eteindre = () => { flux.current?.getTracks().forEach((t) => t.stop()); flux.current = null; };

  useEffect(() => { // caméra allumée seulement pendant la visée
    if (prise) return undefined;
    let annule = false;
    navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: cote }, width: { ideal: 1280 }, height: { ideal: 1280 } } }).then((f) => {
      if (annule) return f.getTracks().forEach((t) => t.stop());
      flux.current = f;
      video.current.srcObject = f;
      return video.current.play().catch(() => {});
    }, (e) => dire(e.name === 'NotAllowedError' ? 'Tu as refusé l’appareil photo. Autorise-le pour ce site dans ton navigateur, ou coche sans photo.' : 'L’appareil photo ne s’ouvre pas sur ce téléphone.'));
    return () => { annule = true; eteindre(); };
  }, [cote, prise]);
  useEffect(() => () => { if (prise) URL.revokeObjectURL(prise.url); }, [prise]);

  const declencher = () => {
    const v = video.current, r = Math.min(1, COTE / Math.max(v.videoWidth, v.videoHeight));
    if (!v.videoWidth) return;
    const toile = document.createElement('canvas');
    toile.width = Math.round(v.videoWidth * r);
    toile.height = Math.round(v.videoHeight * r);
    toile.getContext('2d').drawImage(v, 0, 0, toile.width, toile.height); // image neuve : ni lieu, ni date, ni modèle du téléphone
    toile.toBlob((image) => prendre({ image, url: URL.createObjectURL(image) }), 'image/jpeg', 0.65);
  };
  const valider = async () => {
    envoyer(true); dire(null);
    const ok = await onPhoto(prise.image);
    if (ok === true) return onFermer();
    envoyer(false);
    return dire(ok || 'La photo n’est pas partie. Réessaie.');
  };

  return html`<div class="appareil" role="dialog" aria-label="Prendre une photo">
    <p class="legende-photo">${chose}</p>
    <div class="viseur">${prise ? html`<img src=${prise.url} alt="Ta photo" />` : html`<video ref=${video} playsinline muted></video>`}
      ${erreur && html`<p class="erreur-photo">${erreur}</p>`}</div>
    <p class="note">Seulement ton groupe, et avec son accord. Jamais les autres passagers.</p>
    ${prise ? html`<div class="duo"><button class="simple" disabled=${envoi} onClick=${() => { dire(null); prendre(null); }}>Reprendre</button>
        <button class="principal" disabled=${envoi} onClick=${valider}>${envoi ? 'Envoi…' : 'Utiliser'}</button></div>`
      : html`<div class="commandes"><button class="lien" onClick=${onFermer}>Annuler</button><button class="declencheur" aria-label="Prendre la photo" onClick=${declencher}></button>
        <button class="lien" onClick=${() => tourner(cote === 'user' ? 'environment' : 'user')}>Retourner</button></div>`}
    ${prise && html`<button class="lien" disabled=${envoi} onClick=${onFermer}>Annuler</button>`}
  </div>`;
}
