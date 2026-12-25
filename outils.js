// Dates (toujours des jours, jamais des heures), textes, calendrier, archive
export const aujourdhui = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const utc = (s) => Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10));
const iso = (n) => new Date(n).toISOString().slice(0, 10);
export const ecart = (a, b) => Math.round((utc(b) - utc(a)) / 864e5);
export const plusJours = (s, n) => iso(utc(s) + n * 864e5);
export function moinsMois(s, n) { const m = +s.slice(0, 4) * 12 + +s.slice(5, 7) - 1 - n, a = Math.floor(m / 12), mo = m - a * 12; return iso(Date.UTC(a, mo, Math.min(+s.slice(8, 10), new Date(Date.UTC(a, mo + 1, 0)).getUTCDate()))); }
export const limite = (d) => !d.date_echeance ? null : !d.preavis_nombre ? d.date_echeance : d.preavis_unite === 'mois' ? moinsMois(d.date_echeance, d.preavis_nombre) : plusJours(d.date_echeance, -d.preavis_nombre * (d.preavis_unite === 'semaines' ? 7 : 1));
const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const N = '\u00a0';
export const jourMois = (s) => (+s.slice(8, 10) === 1 ? '1er' : +s.slice(8, 10)) + N + MOIS[+s.slice(5, 7) - 1];
export const dateLongue = (s) => jourMois(s) + N + s.slice(0, 4);
export const dateCourte = (s) => s.slice(0, 4) === aujourdhui().slice(0, 4) ? jourMois(s) : dateLongue(s);
export const duree = (n) => n === 0 ? 'Aujourd’hui' : n === 1 ? 'Demain' : n < 60 ? n + N + 'jours' : n < 730 ? Math.floor(n / 30.44) + N + 'mois' : Math.floor(n / 365.25) + N + 'ans';
export const etat = (n) => n < 0 ? 'retard' : n <= 30 ? 'proche' : 'loin';
export const etatTexte = (n) => n < 0 ? `En retard de ${-n}${N}jour${n < -1 ? 's' : ''}` : n === 0 ? 'Aujourd’hui' : n === 1 ? 'Demain' : 'Dans ' + duree(n);
export const TYPES = { contrat: 'Contrat', facture: 'Facture', identite: 'Pièce d’identité', garantie: 'Garantie', courrier: 'Courrier', evenement: 'Événement', autre: 'Autre' };
export const ACTIONS = { resilier: 'Résilier', payer: 'Payer', renouveler: 'Renouveler', repondre: 'Répondre', garantie: 'Fin de garantie', echeance: 'Simple échéance', evenement: 'Événement' };
export const actionParType = { contrat: 'resilier', facture: 'payer', identite: 'renouveler', garantie: 'garantie', courrier: 'repondre', evenement: 'evenement', autre: 'echeance' };
export const rappelsParType = (t) => t === 'identite' ? [180, 30, 7, 1] : t === 'evenement' ? [7, 1, 0] : [30, 7, 1];
export function quoiFaire(d, date = limite(d)) {
  if (!date || d.type === 'evenement' || d.action === 'evenement') return d.titre || (d.dicte ? 'Sans titre' : 'Nouveau document');
  if (d.action === 'garantie') return 'Garantie jusqu’au' + N + dateCourte(date);
  if (d.action === 'echeance') return 'Échéance le' + N + dateCourte(date);
  return ACTIONS[d.action] + ' avant le' + N + dateCourte(date);
}
export function argent(d) { if (d.montant == null) return ''; try { return new Intl.NumberFormat('fr-FR', { style: 'currency', currency: d.devise || 'EUR' }).format(d.montant); } catch { return d.montant + ' ' + d.devise; } }
export const enListe = (l) => l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' et ' + l.at(-1);
export const datesRappels = (d) => { const l = limite(d), a = aujourdhui(); return l ? [...d.rappels].sort((x, y) => y - x).map((j) => plusJours(l, -j)).filter((x) => x >= a) : []; };

export function calendrier(d) {
  const l = limite(d), z = (s) => String(s).replace(/([\\;,])/g, '\\$1').replace(/\r?\n/g, '\\n'), c = (s) => s.replace(/-/g, '');
  const titre = d.type === 'evenement' ? d.titre : `${ACTIONS[d.action]} : ${d.titre}`;
  const lignes = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Papiers//FR', 'METHOD:PUBLISH', 'BEGIN:VEVENT', 'UID:' + d.id + '@papiers', 'DTSTAMP:' + new Date().toISOString().replace(/[-:]|\.\d+/g, ''), 'DTSTART;VALUE=DATE:' + c(l), 'DTEND;VALUE=DATE:' + c(plusJours(l, 1)), 'SUMMARY:' + z(titre), 'DESCRIPTION:' + z([d.organisme, d.resume].filter(Boolean).join('. ')), 'TRANSP:TRANSPARENT', ...(d.repete === 'an' ? ['RRULE:FREQ=YEARLY'] : []),
    ...d.rappels.flatMap((j) => ['BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + z(titre), 'TRIGGER:' + (j ? `-P${j - 1}DT15H` : 'PT9H'), 'END:VALARM']), 'END:VEVENT', 'END:VCALENDAR'];
  const o = new TextEncoder();
  const plier = (s) => { const r = []; let b = ''; for (const ch of s) { if (o.encode(b + ch).length > 73) { r.push(b); b = ' '; } b += ch; } return [...r, b].join('\r\n'); };
  return lignes.map(plier).join('\r\n') + '\r\n';
}
const TABLE = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n; });
const crc = (o) => { let c = -1; for (const b of o) c = TABLE[(c ^ b) & 255] ^ (c >>> 8); return ~c >>> 0; };
export function archive(fichiers) { // zip sans compression : [{nom, octets}]
  const parts = [], index = []; let pos = 0;
  const bloc = (vals) => { const v = new DataView(new ArrayBuffer(vals.reduce((n, [t]) => n + t, 0))); let i = 0; for (const [t, x] of vals) { t === 4 ? v.setUint32(i, x, true) : v.setUint16(i, x, true); i += t; } return new Uint8Array(v.buffer); };
  for (const f of fichiers) {
    const nom = new TextEncoder().encode(f.nom), n = f.octets.length, commun = [[2, 20], [2, 0x800], [2, 0], [2, 0], [2, 0x21], [4, crc(f.octets)], [4, n], [4, n], [2, nom.length], [2, 0]];
    parts.push(bloc([[4, 0x04034b50], ...commun]), nom, f.octets);
    index.push(bloc([[4, 0x02014b50], [2, 20], ...commun, [2, 0], [2, 0], [2, 0], [4, 0], [4, pos]]), nom);
    pos += 30 + nom.length + n;
  }
  const taille = index.reduce((n, x) => n + x.length, 0);
  return new Blob([...parts, ...index, bloc([[4, 0x06054b50], [2, 0], [2, 0], [2, fichiers.length], [2, fichiers.length], [4, taille], [4, pos], [2, 0]])], { type: 'application/zip' });
}
// Ajout en cours, gardé sur le téléphone tant que tout n'est pas arrivé
const base = () => new Promise((ok, non) => { const r = indexedDB.open('papiers', 1); r.onupgradeneeded = () => r.result.createObjectStore('ajout'); r.onsuccess = () => ok(r.result); r.onerror = () => non(r.error); });
const store = async (mode, f) => { const b = await base(); return new Promise((ok, non) => { const t = b.transaction('ajout', mode), r = f(t.objectStore('ajout')); t.oncomplete = () => { b.close(); ok(r.result); }; t.onerror = () => { b.close(); non(t.error); }; }); };
export const garderAjout = (a) => store('readwrite', (s) => s.put(a, 'courant'));
export const reprendreAjout = () => store('readonly', (s) => s.get('courant'));
export const oublierAjout = () => store('readwrite', (s) => s.delete('courant'));
export async function preparerImage(fichier) {
  const img = await createImageBitmap(fichier, { imageOrientation: 'from-image' });
  const k = Math.min(1, 2200 / Math.max(img.width, img.height)), c = document.createElement('canvas');
  c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
  const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height); img.close();
  const b = await new Promise((r) => c.toBlob(r, 'image/jpeg', .86)); c.width = c.height = 0;
  if (!b) throw new Error('image'); return b;
}
