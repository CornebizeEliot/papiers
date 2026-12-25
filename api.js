// Échanges avec le serveur : comptes, base, fichiers, fonctions
export const BASE = 'https://vokhfylymhhowpumrwcx.supabase.co';
const CLE = 'sb_publishable_n4uCQgaKPfQWzFujxOOrFw_QW6lyGmh'; // clé publique : ne donne accès à rien sans compte
export class Erreur extends Error { constructor(code, statut = 0) { super(code); this.code = code; this.statut = statut; } }
let session = JSON.parse(localStorage.getItem('session') || 'null');
let renouvellement = null, surDeconnexion = () => {};
export const quandDeconnecte = (f) => { surDeconnexion = f; };
export const moi = () => session?.user ?? null;
const garder = (s) => { session = s && { access_token: s.access_token, refresh_token: s.refresh_token, fin: Date.now() + s.expires_in * 1000, user: { id: s.user.id, email: s.user.email } }; s ? localStorage.setItem('session', JSON.stringify(session)) : localStorage.removeItem('session'); };

async function appel(chemin, { method = 'GET', headers = {}, body, delai = 30000 } = {}) {
  let r;
  try { r = await fetch(BASE + chemin, { method, headers: { apikey: CLE, ...headers }, body, cache: 'no-store', signal: AbortSignal.timeout(delai) }); }
  catch { throw new Erreur('reseau'); }
  if (r.ok) return r;
  let d = {}; try { d = await r.json(); } catch { /* réponse sans détail */ }
  throw new Erreur(d.erreur || d.error_code || d.code || d.error || 'http_' + r.status, r.status);
}
const json = { 'Content-Type': 'application/json' };
async function jeton() {
  if (!session) throw new Erreur('connexion_requise', 401);
  if (session.fin - Date.now() > 60000) return session.access_token;
  renouvellement ??= (async () => {
    try { garder(await (await appel('/auth/v1/token?grant_type=refresh_token', { method: 'POST', headers: json, body: JSON.stringify({ refresh_token: session.refresh_token }) })).json()); }
    catch (e) { if (e.statut >= 400 && e.statut < 500 && e.statut !== 429) { garder(null); surDeconnexion(); } throw e; }
    finally { renouvellement = null; }
  })();
  await renouvellement; return session.access_token;
}
const connecte = async (chemin, o = {}) => appel(chemin, { ...o, headers: { ...o.headers, Authorization: 'Bearer ' + await jeton() } });

export async function connexion(email, motdepasse) { garder(await (await appel('/auth/v1/token?grant_type=password', { method: 'POST', headers: json, body: JSON.stringify({ email, password: motdepasse }) })).json()); }
export const inscription = (email, motdepasse, code) => appel('/functions/v1/serveur/inscription', { method: 'POST', headers: json, body: JSON.stringify({ email, motdepasse, code }) });
export async function deconnexion() { try { await connecte('/auth/v1/logout?scope=local', { method: 'POST', delai: 5000 }); } catch { /* on ferme quand même ici */ } garder(null); }
export const oublierSession = () => garder(null);

export const lireTable = async (t, q = '') => (await connecte(`/rest/v1/${t}?${q}`)).json();
export const ajouter = (t, o, conflit) => connecte(`/rest/v1/${t}${conflit ? '?on_conflict=' + conflit : ''}`, { method: 'POST', headers: { ...json, Prefer: 'return=minimal' + (conflit ? ',resolution=ignore-duplicates' : '') }, body: JSON.stringify(o) });
export const modifier = async (t, q, o) => (await connecte(`/rest/v1/${t}?${q}`, { method: 'PATCH', headers: { ...json, Prefer: 'return=representation' }, body: JSON.stringify(o) })).json();
export const supprimer = (t, q) => connecte(`/rest/v1/${t}?${q}`, { method: 'DELETE' });
export const rpc = async (nom, o, q = '') => { const t = await (await connecte(`/rest/v1/rpc/${nom}?${q}`, { method: 'POST', headers: json, body: JSON.stringify(o) })).text(); return t ? JSON.parse(t) : null; };

export async function envoyerFichier(chemin, blob, mime) {
  try { await connecte('/storage/v1/object/documents/' + chemin, { method: 'POST', headers: { 'Content-Type': mime, 'cache-control': 'max-age=0' }, body: blob, delai: 90000 }); }
  catch (e) { if (!/duplicate|exists/i.test(e.code) && e.statut !== 409) throw e; } // déjà arrivé avant la coupure
}
export async function supprimerFichiers(chemins) { if (chemins.length) await connecte('/storage/v1/object/documents', { method: 'DELETE', headers: json, body: JSON.stringify({ prefixes: chemins }) }); }
export async function liens(chemins) { // liens valables 2 minutes
  if (!chemins.length) return [];
  const l = await (await connecte('/storage/v1/object/sign/documents', { method: 'POST', headers: json, body: JSON.stringify({ expiresIn: 120, paths: chemins }) })).json();
  return l.map((x) => BASE + '/storage/v1' + x.signedURL);
}
export const telecharger = async (chemin) => (await connecte('/storage/v1/object/authenticated/documents/' + chemin, { delai: 90000 })).blob();
export const fonction = async (nom, o = {}, delai = 120000) => (await connecte('/functions/v1' + (nom[0] === '/' ? nom : '/serveur/' + nom) + '?forceFunctionRegion=eu-west-3', { method: 'POST', headers: json, body: JSON.stringify(o), delai })).json();
export const clePush = async () => (await (await appel('/functions/v1/serveur/cle-push')).json()).cle;
