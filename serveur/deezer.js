// Lien avec l'API publique de Deezer : playlists, titres et extraits de 30 secondes. Aucune clé nécessaire.
import { Refus } from '../public/js/jeux/commun.js';
import { propre } from '../public/js/jeux/texte.js';

const API = 'https://api.deezer.com';
const MAX_PISTES = 300;
const memoire = new Map(); // chemin → { fin, valeur } : évite de redemander dix fois la même playlist
const DIX_MINUTES = 600_000;

export function creerDeezer({ fetch = globalThis.fetch, maintenant = Date.now } = {}) {
  async function lire(chemin, garder = true) {
    const vu = memoire.get(chemin);
    if (garder && vu && vu.fin > maintenant()) return vu.valeur;
    let valeur;
    try {
      const r = await fetch(API + chemin, { signal: AbortSignal.timeout(8000) });
      valeur = await r.json();
    } catch {
      throw new Refus('Deezer ne répond pas. Réessaie dans un instant.');
    }
    if (valeur?.error) {
      if (valeur.error.code === 4) throw new Refus('Trop de demandes à Deezer d’un coup. Attends quelques secondes.');
      throw new Refus('Deezer ne trouve pas cette playlist. Vérifie qu’elle est publique.');
    }
    if (garder) {
      if (memoire.size > 300) memoire.clear();
      memoire.set(chemin, { fin: maintenant() + DIX_MINUTES, valeur });
    }
    return valeur;
  }

  const piste = (t) => ({ id: t.id, titre: propre(t.title_short || t.title, 120), artiste: propre(t.artist?.name, 120) });
  const jouable = (t) => t?.id && t.readable !== false && t.preview && t.artist?.name;

  /** Numéro de playlist à partir d'un lien, y compris les liens courts « link.deezer.com ». */
  async function numero(lien) {
    const texte = String(lien).trim();
    if (/^\d{3,20}$/.test(texte)) return texte;
    if (/spotify|youtu\.?be/i.test(texte)) {
      throw new Refus('Spotify et YouTube ne permettent pas ce genre de jeu. Cherche une playlist Deezer, ou colle la liste des titres.');
    }
    let url;
    try { url = new URL(/(https?:\/\/\S+)/.exec(texte)?.[1] ?? 'https://' + texte); } catch { throw new Refus('Ce lien n’est pas un lien de playlist Deezer.'); }
    for (let saut = 0; saut < 4; saut++) {
      if (url.protocol !== 'https:' || !/(^|\.)deezer\.(com|page\.link)$/.test(url.hostname)) break; // on ne suit que Deezer
      const id = /playlist\/(\d+)/.exec(url.href)?.[1];
      if (id) return id;
      let suite;
      try { suite = (await fetch(url, { redirect: 'manual', signal: AbortSignal.timeout(8000) })).headers.get('location'); } catch { throw new Refus('Deezer ne répond pas. Réessaie dans un instant.'); }
      if (!suite) break;
      url = new URL(suite, url);
    }
    throw new Refus('Ce lien n’est pas un lien de playlist Deezer.');
  }

  return {
    /** Playlists dont le nom correspond. */
    async chercher(q) {
      q = propre(q, 80);
      if (q.length < 2) throw new Refus('Écris un nom de playlist.');
      const r = await lire(`/search/playlist?limit=12&q=${encodeURIComponent(q)}`);
      return (r.data ?? []).filter((p) => p.nb_tracks >= 5).map((p) => ({ id: String(p.id), titre: propre(p.title, 80), nb: p.nb_tracks, par: propre(p.user?.name, 40) }));
    },

    /** Des morceaux qui ont un extrait, pour une recherche « titre ou artiste ». */
    async titres(q) {
      q = propre(q, 80);
      if (q.length < 2) throw new Refus('Écris un titre ou un artiste.');
      const r = await lire(`/search?limit=15&q=${encodeURIComponent(q)}`);
      return unique((r.data ?? []).filter(jouable).map((t) => ({ ...piste(t), id: String(t.id), image: /^https:\/\/[a-z0-9.-]*dzcdn\.net\//.test(t.album?.cover_small ?? '') ? t.album.cover_small : null }))).slice(0, 10);
    },

    /** Une playlist et ses morceaux qui ont un extrait. */
    async charger(lien) {
      const id = await numero(lien);
      const [infos, liste] = [await lire(`/playlist/${id}?limit=1`), await lire(`/playlist/${id}/tracks?limit=${MAX_PISTES}`)];
      const pistes = unique((liste.data ?? []).filter(jouable).map(piste));
      if (pistes.length < 3) throw new Refus('Cette playlist n’a pas assez de morceaux avec un extrait.');
      return { titre: propre(infos.title, 80), nb: pistes.length, pistes };
    },

    /** Une liste écrite, par exemple « Stromae - Papaoutai », une ligne par morceau. */
    async depuisListe(texte) {
      const lignes = [...new Set(String(texte).split('\n').map((l) => propre(l.replace(/^\s*\d+[.)]\s+/, ''), 120)).filter((l) => l.length > 2))].slice(0, 60);
      if (lignes.length < 3) throw new Refus('Colle au moins 3 titres, un par ligne.');
      const pistes = [];
      for (let i = 0; i < lignes.length; i += 5) { // par petits paquets : Deezer limite le nombre de demandes
        const lot = await Promise.all(lignes.slice(i, i + 5).map((l) => lire(`/search?limit=3&q=${encodeURIComponent(l.replace(/\s[-–—]\s/g, ' '))}`).catch(() => null)));
        for (const r of lot) { const t = r?.data?.find(jouable); if (t) pistes.push(piste(t)); }
      }
      const garde = unique(pistes);
      if (garde.length < 3) throw new Refus('Deezer n’a pas reconnu assez de titres. Écris « Artiste - Titre », un par ligne.');
      return { titre: `Votre liste (${garde.length} titres sur ${lignes.length})`, nb: garde.length, pistes: garde };
    },

    /** Adresse de l'extrait. Elle n'est valable que quelques minutes, donc on la redemande à chaque fois. */
    async extrait(id) {
      if (!/^\d{1,20}$/.test(String(id))) throw new Refus('Morceau inconnu.');
      const url = new URL((await lire(`/track/${id}`, false)).preview || 'https://x.invalid');
      if (url.protocol !== 'https:' || !/(^|\.)(dzcdn\.net|deezer\.com)$/.test(url.hostname)) throw new Refus('Cet extrait n’est pas disponible.');
      return url.href;
    },
  };
}

const unique = (pistes) => {
  const vus = new Set();
  return pistes.filter((p) => { const k = `${p.titre}|${p.artiste}`.toLowerCase(); return !vus.has(k) && vus.add(k); });
};
