// Le serveur gratuit oublie tout quand il s'endort. Chaque téléphone garde donc une copie du killer, mais scellée :
// illisible, pour que personne n'y trouve les missions des autres, et impossible à modifier.
import { createCipheriv, createDecipheriv, randomBytes, scryptSync } from 'node:crypto';

// Il faut une clé qui survive au redémarrage. Render donne un identifiant de service fixe ; SECRET permet d'en choisir une autre.
const cle = scryptSync(process.env.SECRET || process.env.RENDER_SERVICE_ID || 'fond-du-bus', 'killer', 32);

export function sceller(objet) {
  const iv = randomBytes(12), c = createCipheriv('aes-256-gcm', cle, iv), corps = Buffer.concat([c.update(JSON.stringify(objet), 'utf8'), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), corps]).toString('base64');
}

/** Renvoie l'objet, ou null si la copie est abîmée, trafiquée ou scellée avec une autre clé. */
export function ouvrir(sceau) {
  try {
    const b = Buffer.from(String(sceau).slice(0, 60_000), 'base64'), d = createDecipheriv('aes-256-gcm', cle, b.subarray(0, 12));
    d.setAuthTag(b.subarray(12, 28));
    return JSON.parse(Buffer.concat([d.update(b.subarray(28)), d.final()]).toString('utf8'));
  } catch { return null; }
}
