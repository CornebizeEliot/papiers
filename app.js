import * as api from './api.js';
import * as o from './outils.js';
const VERSION = '1.1.0';

// ---------- petits outils d'affichage ----------
class Brut { constructor(s) { this.s = s; } }
const protege = (v) => v instanceof Brut ? v.s : Array.isArray(v) ? v.map(protege).join('') : v == null || v === false ? '' : String(v).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const h = (t, ...v) => new Brut(t.reduce((s, x, i) => s + protege(v[i - 1]) + x)); // tout texte inséré est neutralisé
const $ = (s, r = document) => r.querySelector(s);
const TRACES = {
  calendrier: '<rect class="p" x="3.5" y="5" width="17" height="15.5" rx="4"/><path d="M8 3v3M16 3v3"/><path class="v" d="M8.3 13.4l2.6 2.6 4.8-5"/>',
  dossier: '<path class="p" d="M3.5 8a3 3 0 0 1 3-3h2.6l2.4 2.5h6a3 3 0 0 1 3 3V16a3 3 0 0 1-3 3h-11a3 3 0 0 1-3-3z"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', fermer: '<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>', retour: '<path d="M14.5 5.5L8 12l6.5 6.5"/>',
  reglages: '<path d="M4 8h7M18 8h2M4 16h2M13 16h7"/><circle cx="14.5" cy="8" r="2.6"/><circle cx="9.5" cy="16" r="2.6"/>',
  photo: '<path class="p" d="M3 10a3 3 0 0 1 3-3h1.6L9 4.8h6L16.4 7H18a3 3 0 0 1 3 3v6.5a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3z"/><circle class="v" cx="12" cy="13" r="3.4"/>',
  image: '<rect class="p" x="3.5" y="4.5" width="17" height="15" rx="4"/><path class="v" d="M6.8 16l3.7-4.2 2.6 2.6 1.6-1.6 2.6 3"/>',
  pdf: '<path class="p" d="M5.5 6a3 3 0 0 1 3-3H14l4.5 4.5V18a3 3 0 0 1-3 3h-7a3 3 0 0 1-3-3z"/><path class="v" d="M9 12.5h6M9 16h4"/>',
  micro: '<rect class="p" x="8.5" y="3" width="7" height="11.5" rx="3.5"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3"/>',
  agrandir: '<path d="M9 4.5H6.5a2 2 0 0 0-2 2V9M15 4.5h2.5a2 2 0 0 1 2 2V9M9 19.5H6.5a2 2 0 0 1-2-2V15M15 19.5h2.5a2 2 0 0 0 2-2V15"/>'
};
const icone = (n) => new Brut(`<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${TRACES[n]}</svg>`);
const VIGNETTES = {
  contrat: ['#d9e6ff', '<rect x="13" y="13" width="28" height="42" rx="4" fill="#fff"/><path d="M18 22h18M18 28h18M18 34h12" stroke="#9db4dd" stroke-width="2.4" stroke-linecap="round"/><path d="M19 47c4-7 6-5 6-1s4 1 6-1 3 1 5 0" stroke="#2456b8" stroke-width="2.2" fill="none" stroke-linecap="round"/>'],
  facture: ['#ece4f2', '<path d="M14 14h26v40l-4.3-3.2-4.4 3.2-4.3-3.2-4.3 3.2-4.4-3.2L14 54z" fill="#fff"/><path d="M19 23h16M19 29h16" stroke="#c3b2cf" stroke-width="2.4" stroke-linecap="round"/><path d="M28 40h7" stroke="#6d4785" stroke-width="3" stroke-linecap="round"/>'],
  courrier: ['#dcefe4', '<rect x="9" y="20" width="36" height="27" rx="5" fill="#fff"/><path d="M11 24l16 12 16-12" stroke="#2f8157" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'],
  identite: ['#5b2333', '<circle cx="27" cy="30" r="9" fill="none" stroke="#f0cf8d" stroke-width="2.4"/><path d="M18 30h18M27 21c-5 5-5 13 0 18M27 21c5 5 5 13 0 18M20 50h14" stroke="#f0cf8d" stroke-width="2" fill="none" stroke-linecap="round"/>'],
  garantie: ['#d5e9ee', '<path d="M27 13l15 5v13c0 10-7 17-15 21-8-4-15-11-15-21V18z" fill="#fff"/><path d="M20 32l5 5 10-11" stroke="#257186" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'],
  evenement: ['#fbe3dc', '<rect x="11" y="16" width="32" height="36" rx="6" fill="#fff"/><path d="M11 27h32" stroke="#e6b3a4" stroke-width="2.4"/><path d="M20 12v8M34 12v8" stroke="#a8432a" stroke-width="3" stroke-linecap="round"/><circle cx="27" cy="39" r="5" fill="#a8432a"/>'],
  autre: ['#e6e8e8', '<rect x="13" y="13" width="28" height="42" rx="4" fill="#fff"/><path d="M18 22h18M18 28h18M18 34h18M18 40h10" stroke="#b4b9bb" stroke-width="2.4" stroke-linecap="round"/>']
};
const vignette = (t) => new Brut(`<span class="mini" style="background:${VIGNETTES[t][0]}"><svg class="doc" viewBox="0 0 54 66" aria-hidden="true">${VIGNETTES[t][1]}</svg></span>`);
let horloge;
const dire = (t) => { $('#message').innerHTML = h`<div>${t}</div>`.s; clearTimeout(horloge); horloge = setTimeout(() => { $('#message').innerHTML = ''; }, 3500); };
const PHRASES = {
  reseau: 'Pas de connexion internet. Rien n’est perdu.', invalid_credentials: 'E-mail ou mot de passe incorrect.', invitation_refusee: 'Cette invitation n’est pas valable pour cet e-mail.',
  mot_de_passe_court: 'Le mot de passe doit faire au moins 10 caractères.', mot_de_passe_faible: 'Ce mot de passe est trop facile à deviner.', compte_existant: 'Un compte existe déjà avec cet e-mail.',
  over_request_rate_limit: 'Trop d’essais. Réessayer dans quelques minutes.', connexion_requise: 'Il faut se reconnecter.',
  cle_absente: 'La lecture par l’IA n’est pas encore activée.', limite_personne: 'Limite de lectures atteinte pour aujourd’hui.', limite_globale: 'La lecture est très demandée aujourd’hui. Elle reprendra demain.',
  phrase: 'Dire ou écrire une phrase courte.', date_telephone: 'La date du téléphone semble fausse. La vérifier dans ses réglages.',
  ia_occupee: 'L’IA est occupée. Réessayer dans une minute.', lecture_impossible: 'L’IA n’a pas réussi à lire ce document.', trop_long: 'Ce document est trop long pour être lu.', fichier_absent: 'Une page n’est pas bien arrivée. Réessayer.'
};
const phrase = (e) => PHRASES[e.code] || 'Quelque chose n’a pas marché. Réessayer.';

const rendre = (contenu, actions = {}) => { $('#app').innerHTML = `<main class="ecran">${contenu.s}</main>`; brancher($('#app'), actions); };
function feuille(titre, contenu, actions = {}) {
  const avant = document.activeElement;
  $('#dessus').innerHTML = h`<div class="voile" data-a="fermer"></div><section class="feuille" role="dialog" aria-modal="true" aria-label="${titre}"><div class="tete"><h1>${titre}</h1><button class="rond" data-a="fermer" aria-label="Fermer">${icone('fermer')}</button></div>${contenu}</section>`.s;
  $('#app').inert = true;
  brancher($('#dessus'), { fermer: () => { fermerFeuille(); avant?.isConnected && avant.focus({ preventScroll: true }); }, ...actions });
}
const fermerFeuille = () => { $('#dessus').innerHTML = ''; $('#app').inert = false; };
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') $('#dessus [data-a=fermer]')?.click(); });
function brancher(zone, actions) {
  zone.querySelectorAll('[data-a]').forEach((b) => b.addEventListener('click', async (e) => {
    const f = actions[b.dataset.a]; if (!f || b.dataset.occupe) return;
    b.dataset.occupe = '1';
    try { await f(b.dataset.v, e); } catch (x) { dire(phrase(x)); } finally { delete b.dataset.occupe; }
  }));
}

// ---------- données ----------
const COLONNES = 'id,statut,type,action,titre,organisme,date_document,date_echeance,preavis_nombre,preavis_unite,montant,devise,montant_periode,resume,incertains,note_date,autres_dates,rappels,lu_par_ia,cree_le,repete,dicte';
let docs = [], profil = null, ajoutEnCours = null, dernierEcran = 'accueil', rechercheEnCours = '';
async function charger() {
  [docs, [profil]] = await Promise.all([api.lireTable('documents', `select=${COLONNES}&order=cree_le.desc&limit=2000`), api.lireTable('profils', 'select=fuseau,consentement_ia')]);
  ajoutEnCours = await o.reprendreAjout().catch(() => null);
  if (ajoutEnCours && ajoutEnCours.user !== api.moi().id) { await o.oublierAjout(); ajoutEnCours = null; }
  const f = Intl.DateTimeFormat().resolvedOptions().timeZone;
  if (profil && f && f !== profil.fuseau) api.modifier('profils', 'user_id=eq.' + api.moi().id, { fuseau: f }).then(() => { profil.fuseau = f; }).catch(() => {});
}
const remplacer = (d) => { const i = docs.findIndex((x) => x.id === d.id); i < 0 ? docs.unshift(d) : docs[i] = d; };
const CHAMPS = ['type', 'action', 'titre', 'organisme', 'date_document', 'date_echeance', 'preavis_nombre', 'preavis_unite', 'montant', 'devise', 'montant_periode', 'resume', 'incertains', 'rappels', 'repete'];
async function enregistrer(d, plus = {}) {
  const [r] = await api.modifier('documents', `id=eq.${d.id}&select=${COLONNES}`, { ...Object.fromEntries(CHAMPS.map((c) => [c, d[c]])), ...plus });
  if (!r) throw new api.Erreur('introuvable'); remplacer(r); return r;
}

// ---------- connexion ----------
function porte(invite = false, message = '') {
  fermerFeuille();
  rendre(h`<form class="porte"><h1>Papiers</h1><p>${invite ? 'Créer un compte avec une invitation.' : 'Les papiers rangés, les échéances à temps.'}</p>
    <label class="champ"><span>E-mail</span><input name="email" type="email" autocomplete="username" autocapitalize="none" required></label>
    <label class="champ"><span>Mot de passe${invite ? ', 10 caractères au moins' : ''}</span><input name="mdp" type="password" autocomplete="${invite ? 'new-password' : 'current-password'}" ${invite ? new Brut('minlength="10"') : ''} required></label>
    ${invite && h`<label class="champ"><span>Code d’invitation</span><input name="code" autocomplete="off" autocapitalize="characters" required></label>`}
    <div class="erreur" role="alert">${message}</div><button class="noir">${invite ? 'Créer mon compte' : 'Se connecter'}</button><button type="button" class="texte" data-a="autre">${invite ? 'J’ai déjà un compte' : 'J’ai une invitation'}</button></form>`, { autre: () => porte(!invite) });
  $('form').addEventListener('submit', async (e) => {
    e.preventDefault(); const f = e.target, b = $('.noir', f); b.disabled = true; $('.erreur').textContent = '';
    try {
      if (invite) await api.inscription(f.email.value.trim(), f.mdp.value, f.code.value.trim());
      await api.connexion(f.email.value.trim(), f.mdp.value); await demarrer();
    } catch (x) { if ($('.erreur')) $('.erreur').textContent = phrase(x); b.disabled = false; }
  });
}
const cleChoix = () => 'choix-ia-' + api.moi().id;
function explication(retour) {
  fermerFeuille();
  rendre(h`<div class="porte"><h1>Lecture par l’IA</h1><p>À savoir avant le premier document.</p><ul>
    <li>Pour remplir les dates à ta place, l’app envoie les photos du document, ou la phrase dictée, à Anthropic, une société américaine.</li>
    <li>Anthropic lit le document et renvoie le résultat. Ses conditions prévoient une conservation limitée, et pas d’entraînement de ses modèles avec ces données.</li>
    <li>À chaque document, la lecture peut être coupée. Il reste alors dans l’app, et les dates se saisissent à la main.</li>
    <li>Aucun rappel n’est créé sans validation.</li></ul>
    <button class="noir" data-a="oui">Autoriser la lecture</button><button class="second" data-a="non">Continuer sans l’IA</button></div>`, {
    oui: async () => { await consentir(true); retour(); }, non: async () => { await consentir(false); retour(); }
  });
}
async function consentir(oui) { const v = oui ? new Date().toISOString() : null; await api.modifier('profils', 'user_id=eq.' + api.moi().id, { consentement_ia: v }); profil.consentement_ia = v; localStorage.setItem(cleChoix(), oui ? 'oui' : 'non'); }

// ---------- accueil ----------
const nav = (ici) => h`<nav class="nav"><div><button class="onglet ${ici === 'accueil' && 'ici'}" data-a="accueil">${icone('calendrier')}À faire</button><button class="onglet ${ici === 'documents' && 'ici'}" data-a="documents">${icone('dossier')}Documents</button></div><button class="plus" data-a="ajouter" aria-label="Ajouter un document">${icone('plus')}</button></nav>`;
const actionsNav = { accueil: () => accueil(), documents: () => ecranDocuments(), ajouter: () => choisirSource(), ouvrir: (id) => detail(id), reglages: () => reglages() };
const quandDit = (d, l = o.limite(d)) => l ? 'Le ' + o.dateLongue(l) + (d.repete ? ', chaque année' : '') : '';
const sous = (d) => d.type === 'evenement' ? quandDit(d) || 'Sans date' : [d.titre, d.organisme].filter(Boolean).join(', ');
const passe = (d) => d.action === 'garantie' || d.action === 'evenement'; // rien à rattraper une fois la date passée
const ligne = (d) => { const l = o.limite(d), n = l && o.ecart(o.aujourdhui(), l); return h`<button class="ligne" data-a="ouvrir" data-v="${d.id}">${vignette(d.type)}<span><b>${d.statut === 'actif' && l ? o.quoiFaire(d, l) : d.titre || 'Document à vérifier'}</b><span class="qui">${l && (d.statut === 'actif' || d.type === 'evenement') ? sous(d) : d.organisme || o.TYPES[d.type]}</span></span>${d.statut === 'fait' ? h`<span class="puce">Fait</span>` : d.statut === 'brouillon' ? h`<span class="puce proche">À vérifier</span>` : l && h`<span class="puce ${o.etat(n)}">${n < 0 ? (d.action === 'garantie' ? 'Terminée' : passe(d) ? 'Passé' : 'En retard') : o.duree(n)}</span>`}</button>`; };
function accueil() {
  dernierEcran = 'accueil'; fermerFeuille();
  const t = o.aujourdhui();
  const liste = docs.filter((d) => d.statut === 'actif' && o.limite(d) && !(passe(d) && o.limite(d) < t)).sort((a, b) => o.limite(a) < o.limite(b) ? -1 : 1);
  const [un, ...reste] = liste, brouillons = docs.filter((d) => d.statut === 'brouillon' && d.id !== ajoutEnCours?.id);
  let grand = '';
  if (un) {
    const l = o.limite(un), n = o.ecart(t, l), payer = un.action === 'payer' && un.montant != null;
    grand = h`<section class="urgent ${o.etat(n)}"><button class="haut" data-a="ouvrir" data-v="${un.id}"><span class="etat">${o.etatTexte(n)}${payer && h`, le ${o.dateCourte(l)}`}</span><h2>${payer ? 'Payer ' + o.argent(un) : o.quoiFaire(un, l)}</h2><p>${sous(un)}</p></button>${!passe(un) && h`<button class="noir" data-a="fait" data-v="${un.id}">C’est fait</button>`}</section>`;
  }
  rendre(h`<div class="defile"><div class="tete"><h1>À faire</h1><button class="rond" data-a="reglages" aria-label="Réglages">${icone('reglages')}</button></div>
    ${ajoutEnCours && h`<div class="bandeau"><b>Ajout non terminé</b><p>${ajoutEnCours.pages.length} page${ajoutEnCours.pages.length > 1 && 's'} sur ce téléphone.</p><button class="noir" data-a="reprendre">Reprendre</button></div>`}
    ${brouillons.map(ligne)}
    ${grand}${un && bandeauRappels()}${reste.length > 0 && h`<h2 class="sous">Ensuite</h2>${reste.map(ligne)}`}
    ${!un && !brouillons.length && !ajoutEnCours && h`<div class="accueil-vide"><h2>${docs.length ? 'Rien à faire pour l’instant' : 'Un premier papier ?'}</h2><p>${docs.length ? 'Les prochaines échéances apparaîtront ici.' : 'Une facture, un contrat, un passeport. Une photo suffit.'}</p><button class="noir" data-a="ajouter">${icone('photo')}Ajouter un document</button></div>`}</div>${nav('accueil')}`,
  { ...actionsNav, fait: marquerFait, reprendre: () => ecranPages(ajoutEnCours), activer: activerRappels, plustard: () => { localStorage.setItem('rappels-plus-tard', String(Date.now())); accueil(); } });
}
async function marquerFait(id) {
  const e = docs.find((d) => d.id === id);
  if (e.repete) { await enregistrer({ ...e, date_echeance: o.moinsMois(e.date_echeance, -12) }, { statut: 'actif' }); dire('Noté. Prochaine fois : ' + o.dateLongue(o.moinsMois(e.date_echeance, -12))); return accueil(); }
  await enregistrer(docs.find((d) => d.id === id), { statut: 'fait' }); dire('C’est noté'); accueil(); }

// ---------- notifications ----------
const pushPossible = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
const iphone = /iPhone|iPad/.test(navigator.userAgent), installee = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
function bandeauRappels() {
  if (Date.now() - +(localStorage.getItem('rappels-plus-tard') || 0) < 7 * 864e5) return '';
  if (iphone && !installee) return h`<div class="bandeau"><b>Installer pour être prévenu</b><p>Dans Safari : bouton Partager, puis « Sur l’écran d’accueil ».</p><button class="second" style="background:#fff;margin:0" data-a="plustard">Plus tard</button></div>`;
  if (!pushPossible() || Notification.permission !== 'default') return '';
  return h`<div class="bandeau"><b>Être prévenu à temps</b><p>Une notification avant chaque échéance.</p><button class="noir" data-a="activer">Activer les rappels</button><button class="texte" data-a="plustard" style="margin-bottom:-10px">Plus tard</button></div>`;
}
async function abonner() {
  const reg = await navigator.serviceWorker.ready, cle = await api.clePush();
  const octets = Uint8Array.from(atob(cle.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
  let s = await reg.pushManager.getSubscription();
  if (s && btoa(String.fromCharCode(...new Uint8Array(s.options.applicationServerKey || []))) !== btoa(String.fromCharCode(...octets))) { await s.unsubscribe(); s = null; }
  s ??= await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: octets });
  const j = s.toJSON(); await api.rpc('push_enregistrer', { p_endpoint: j.endpoint, p_p256dh: j.keys.p256dh, p_auth: j.keys.auth });
}
async function activerRappels() {
  if (!pushPossible()) return dire('Les notifications marchent une fois l’app installée.');
  const p = await Notification.requestPermission();
  if (p !== 'granted') { dire('Notifications refusées. Elles se réactivent dans les réglages du téléphone.'); return dernierEcran === 'reglages' ? reglages() : accueil(); }
  await abonner(); dire('Rappels activés'); dernierEcran === 'reglages' ? reglages() : accueil();
}

// ---------- ajout ----------
const MAX = 15 * 1024 * 1024;
function choisirSource(suite) {
  feuille('Ajouter', h`<button class="photo" data-a="photo">${icone('photo')}<span><b>Prendre en photo</b><span>${suite ? 'La page suivante' : 'Une ou plusieurs pages'}</span></span></button><div class="duo"><button data-a="image">${icone('image')}Image</button><button data-a="pdf">${icone('pdf')}PDF</button></div>
    ${!suite && h`<button class="dicter" data-a="dicter">${icone('micro')}<span><b>Dicter</b><span>« 15 décembre, anniversaire de Michel »</span></span></button>`}
    <input type="file" id="f-photo" accept="image/*" capture="environment" hidden><input type="file" id="f-image" accept="image/*" multiple hidden><input type="file" id="f-pdf" accept="application/pdf" hidden>`,
  { dicter: () => profil?.consentement_ia ? dicter() : explication(() => { accueil(); if (profil.consentement_ia) dicter(); }), photo: () => $('#f-photo').click(), image: () => $('#f-image').click(), pdf: () => $('#f-pdf').click() });
  $('#dessus').querySelectorAll('input[type=file]').forEach((i) => i.addEventListener('change', () => i.files.length && recevoir([...i.files], suite)));
}
const Ecoute = window.SpeechRecognition || window.webkitSpeechRecognition;
// Dans l'app installée sur iPhone, le micro direct ne répond pas : on passe par celui du clavier
const microDirect = () => Ecoute && !iphone && !localStorage.getItem('micro-ko');
function dicter(phrase = '') {
  let ecoute = null;
  feuille('Dicter', h`<label class="champ"><span id="aide-dictee">${microDirect() ? 'Parler ou écrire' : 'Toucher le micro du clavier, puis parler'}</span><textarea id="v" maxlength="300" enterkeyhint="done" placeholder="Devoir de japonais mardi prochain">${phrase}</textarea></label>
    ${microDirect() && h`<button class="second" data-a="parler" style="margin:0 0 10px">${icone('micro')}<span id="etat-micro">Parler</span></button>`}<button class="noir" data-a="ok">Continuer</button>`, {
    parler: () => {
      if (ecoute) return ecoute.stop();
      const avant = $('#v').value.trim(); ecoute = new Ecoute(); ecoute.lang = 'fr-FR'; ecoute.interimResults = true;
      ecoute.onresult = (e) => { if ($('#v')) $('#v').value = [avant, [...e.results].map((r) => r[0].transcript).join('')].filter(Boolean).join(' ').slice(0, 300); };
      ecoute.onerror = (e) => { if (e.error === 'service-not-allowed') { localStorage.setItem('micro-ko', '1'); $('[data-a=parler]')?.remove(); } if (e.error !== 'no-speech' && e.error !== 'aborted') dire(e.error === 'not-allowed' ? 'Le micro est bloqué. Écrire la phrase, ou l’autoriser.' : 'Le micro ne répond pas. Écrire la phrase.'); };
      ecoute.onend = () => { ecoute = null; if ($('#etat-micro')) $('#etat-micro').textContent = 'Parler'; };
      ecoute.start(); $('#etat-micro').textContent = 'J’écoute. Toucher pour arrêter';
    },
    ok: async () => {
      const t = $('#v').value.trim(); if (!t) return dire('Dire ou écrire quelque chose');
      ecoute?.abort(); $('#v').blur(); const b = $('#dessus .noir'); b.disabled = true; b.textContent = 'Un instant';
      try {
        const id = crypto.randomUUID(), r = await api.fonction('/dictee', { phrase: t, aujourdhui: o.aujourdhui() }, 45000);
        await api.ajouter('documents', { id, ...r, texte: t }, 'id');
        const [d] = await api.lireTable('documents', `id=eq.${id}&select=${COLONNES}`); remplacer(d); await detail(id);
      } catch (e) { if (b.isConnected) { b.disabled = false; b.textContent = 'Continuer'; } throw e; }
    }
  });
  const v = $('#v'); v.focus(); v.setSelectionRange(v.value.length, v.value.length);
  v.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); $('#dessus .noir').click(); } });
}
async function recevoir(fichiers, suite) {
  const a = suite || { id: crypto.randomUUID(), user: api.moi().id, ia: !!profil?.consentement_ia, pages: [] };
  if (!suite && ajoutEnCours) { if (!confirm('Un ajout n’est pas terminé. Le remplacer ?')) return; await jeter(ajoutEnCours); }
  fermerFeuille(); dire('Préparation');
  for (const f of fichiers) {
    if (a.pages.length >= 20) { dire('20 pages au maximum'); break; }
    try {
      if (f.type === 'application/pdf') { if (f.size > MAX) { dire('Ce PDF dépasse 15 Mo'); continue; } a.pages.push({ cle: crypto.randomUUID(), blob: new Blob([await f.arrayBuffer()], { type: f.type }), mime: f.type, nom: f.name }); }
      else a.pages.push({ cle: crypto.randomUUID(), blob: await o.preparerImage(f), mime: 'image/jpeg' });
    } catch { dire('Cette image ne peut pas être ouverte'); }
  }
  if (!a.pages.length) return;
  ajoutEnCours = a; await o.garderAjout(a).catch(() => {}); ecranPages(a);
}
async function jeter(a) {
  if (a.cree) { await api.supprimerFichiers(a.pages.map((p) => chemin(a, p))); await api.supprimer('documents', 'id=eq.' + a.id); docs = docs.filter((d) => d.id !== a.id); }
  await o.oublierAjout().catch(() => {}); ajoutEnCours = null;
}
const adresses = []; const adresse = (b) => { const u = URL.createObjectURL(b); adresses.push(u); return u; };
const purger = () => adresses.splice(0).forEach((u) => URL.revokeObjectURL(u));
const apercu = (p) => p.mime === 'application/pdf' ? h`<div class="pdf">${icone('pdf')}${p.nom || 'PDF'}</div>` : h`<img src="${adresse(p.blob)}" alt="">`;
function ecranPages(a) {
  purger(); const n = a.pages.length;
  rendre(h`<div class="defile avecpied"><div class="tete"><h1>${n} page${n > 1 && 's'}</h1><button class="rond" data-a="quitter" aria-label="Fermer">${icone('fermer')}</button></div>
    <div class="pages">${a.pages.map((p, k) => h`<div class="pg">${apercu(p)}<button class="rond" data-a="oter" data-v="${k}" aria-label="Retirer la page ${k + 1}">${icone('fermer')}</button><span class="num">Page ${k + 1}</span></div>`)}</div>
    <button class="autre" data-a="autre">${icone('plus')}Ajouter une page</button>
    <div class="ia"><div><b>Lecture par l’IA</b><p>${a.ia ? 'Les pages sont envoyées à Anthropic pour être lues.' : 'Rien n’est envoyé à l’IA. Saisie à la main.'}</p></div><button class="inter" style="min-height:44px;height:44px;background:none" role="switch" aria-checked="${a.ia}" aria-label="Lecture par l’IA" data-a="ia"></button></div></div>
    <div class="colle"><button class="noir" data-a="envoyer">${a.ia ? 'Lire le document' : 'Continuer'}</button></div>`, {
    autre: () => choisirSource(a),
    oter: async (k) => { const [p] = a.pages.splice(+k, 1); if (a.cree) { await api.supprimer('pages', 'chemin=eq.' + chemin(a, p)); await api.supprimerFichiers([chemin(a, p)]); } if (!a.pages.length) { await jeter(a); return accueil(); } await o.garderAjout(a); ecranPages(a); },
    ia: () => { if (!a.ia && !profil.consentement_ia) return explication(() => { a.ia = !!profil.consentement_ia; ecranPages(a); }); a.ia = !a.ia; o.garderAjout(a).catch(() => {}); ecranPages(a); },
    quitter: () => feuille('Fermer', h`<p>Garder ces pages pour plus tard ?</p><button class="noir" data-a="garder">Garder</button><button class="second rouge" data-a="jeter">Supprimer ces pages</button>`, { garder: accueil, jeter: async () => { await jeter(a); accueil(); } }),
    envoyer: () => envoyer(a)
  });
  if (n > 1) $('.pages').scrollLeft = 1e5;
}
const chemin = (a, p) => `${a.user}/${a.id}/${p.cle}.${p.mime === 'application/pdf' ? 'pdf' : 'jpg'}`;
async function envoyer(a) {
  purger();
  rendre(h`<div class="attente"><div class="image">${a.pages[0].mime === 'application/pdf' ? icone('pdf') : h`<img src="${adresse(a.pages[0].blob)}" alt="">`}</div><h1 role="status">Envoi</h1><p></p></div>`);
  const etape = (t, p = '') => { $('.attente h1').textContent = t; $('.attente p').textContent = p; };
  try {
    // Chaque étape peut être refaite sans doublon après une coupure
    await api.ajouter('documents', { id: a.id }, 'id'); a.cree = true; await o.garderAjout(a).catch(() => {});
    let k = 0;
    for (const p of a.pages) {
      k++; etape('Envoi', a.pages.length > 1 ? `Page ${k} sur ${a.pages.length}` : '');
      if (!p.envoyee) { await api.envoyerFichier(chemin(a, p), p.blob, p.mime); await api.ajouter('pages', { document_id: a.id, position: k, chemin: chemin(a, p), mime: p.mime, taille: p.blob.size }, 'chemin'); p.envoyee = true; await o.garderAjout(a).catch(() => {}); }
    }
    let d, lisible = true;
    if (a.ia) { etape('Lecture', 'Quelques secondes'); ({ document: d, lisible } = await api.fonction('lire', { document_id: a.id })); } else [d] = await api.lireTable('documents', `id=eq.${a.id}&select=${COLONNES}`);
    remplacer(d); await o.oublierAjout().catch(() => {}); ajoutEnCours = null; await detail(d.id, { lisible, locales: a.pages });
  } catch (e) {
    if (!$('.attente')) return dire(phrase(e));
    const lecture = a.pages.every((p) => p.envoyee);
    $('.attente').classList.add('arret'); etape(lecture ? 'Lecture impossible' : 'Envoi interrompu', phrase(e));
    $('.attente').insertAdjacentHTML('beforeend', h`<button class="noir" data-a="re">Réessayer</button>${lecture && h`<button class="second" style="margin:0" data-a="main">Remplir à la main</button>`}<button class="texte" data-a="tard">Plus tard</button>`.s);
    brancher($('.attente'), { re: () => envoyer(a), main: () => { a.ia = false; return envoyer(a); }, tard: accueil });
  }
}

// ---------- vérification et détail ----------
async function detail(id, { lisible = true, locales } = {}) {
  fermerFeuille(); purger();
  const d = structuredClone(docs.find((x) => x.id === id)); if (!d) return accueil();
  const neuf = d.statut === 'brouillon'; let sansDate = false, pages = [], urls = [];
  const info = (nom, v, a, c = '', champ = a) => h`<button class="info ${c} ${d.incertains.includes(champ) && 'doute'} ${!v && 'vide'}" data-a="editer" data-v="${a}"><span>${nom}${d.incertains.includes(champ) && ', à vérifier'}</span><b>${v || 'Ajouter'}</b></button>`;
  function dessiner() {
    const l = o.limite(d), n = l && o.ecart(o.aujourdhui(), l), pos = $('.page-doc')?.scrollTop || 0, r = o.datesRappels(d);
    const lignes = [
      ['date_document', () => info('Date du document', d.date_document && o.dateLongue(d.date_document), 'date_document')],
      ['date_echeance', () => info(d.type === 'contrat' ? 'Fin du contrat' : d.type === 'evenement' ? 'Date' : 'Échéance', d.date_echeance && o.dateLongue(d.date_echeance), 'date_echeance')],
      ['preavis', () => d.type === 'contrat' || d.preavis_nombre ? info('Préavis', d.preavis_nombre && `${d.preavis_nombre} ${d.preavis_nombre === 1 ? d.preavis_unite.replace(/s$/, d.preavis_unite === 'mois' ? 's' : '') : d.preavis_unite}`, 'preavis') : ''],
      ['montant', () => info('Montant', [o.argent(d), d.montant_periode].filter(Boolean).join(' '), 'montant')]
    ].filter(([c]) => d.type !== 'evenement' || c === 'date_echeance' || (c === 'montant' && d.montant != null)).sort((a, b) => d.incertains.includes(b[0]) - d.incertains.includes(a[0]));
    rendre(h`<div class="page-doc ${d.dicte && 'dit'}"><button class="fond" data-a="voir" aria-label="Agrandir le document">${!pages.length ? '' : pages[0].mime === 'application/pdf' ? h`<span class="pdf">${icone('pdf')}Ouvrir le PDF</span>` : h`<img src="${urls[0]}" alt="">`}</button>
      <div class="pan"><div class="nom">${(l && d.type !== 'evenement' ? sous(d) : d.organisme) || o.TYPES[d.type]}</div><h2>${o.quoiFaire(d, l)}</h2>
      ${d.statut === 'fait' ? h`<p>C’est fait.</p>` : l && h`<p>${d.type === 'evenement' ? quandDit(d, l) + '. ' : ''}${d.preavis_nombre ? `Fin le ${o.dateLongue(d.date_echeance)}, moins le préavis. ` : ''}${n < 0 && passe(d) ? (d.action === 'garantie' ? 'Garantie terminée.' : 'C’est passé.') : o.etatTexte(n) + '.'}</p>`}
      ${!lisible && h`<div class="absente"><b>Photo difficile à lire</b><p style="margin-bottom:0">Tout vérifier, ou reprendre la photo.</p></div>`}
      ${neuf && !l && !sansDate && h`<div class="absente"><b>${d.dicte ? 'Quelle date ?' : d.lu_par_ia ? 'Aucune date limite trouvée' : 'Quelle est la date limite ?'}</b><p>${d.note_date ? `${d.dicte ? 'Tu as dit' : 'Le document dit'} « ${d.note_date.replace(/[.\s]+$/, '')} ».` : d.lu_par_ia ? 'Le document n’en donne pas.' : 'Elle sert à créer les rappels.'}</p><div><button data-a="editer" data-v="date_echeance">Choisir une date</button><button data-a="sansdate">Sans date</button></div></div>`}
      ${neuf && l && d.incertains.includes('date_echeance') && h`<div class="absente"><b>Date à vérifier</b><p style="margin-bottom:0">${d.note_date ? `${d.dicte ? 'Tu as dit' : 'Le document dit'} « ${d.note_date.replace(/[.\s]+$/, '')} ».` : 'Comparer avec le document.'}</p></div>`}
      <div class="infos">${lignes.map(([, f]) => f())}
      ${l && d.type === 'evenement' && info('Répétition', d.repete ? 'Chaque année' : 'Une seule fois', 'repete')}
      ${l && d.statut !== 'fait' && info('Rappels', r.length ? o.enListe(r.map(o.dateCourte)) : 'Aucun rappel à venir', 'rappels', 'large')}
      ${info('Titre', d.titre, 'titre')}${d.type !== 'evenement' && info('Organisme', d.organisme, 'organisme')}
      ${info('Type', o.TYPES[d.type] + (d.type === d.action ? '' : ', ' + (d.type === 'evenement' && d.action === 'echeance' ? 'à faire avant la date' : o.ACTIONS[d.action].toLowerCase())), 'type', 'large')}${d.type !== 'evenement' && info('Résumé', d.resume, 'resume', 'large')}</div>
      <p class="aide">Toucher une information pour la corriger</p>
      ${!neuf && h`<div class="trois">${d.statut === 'actif' && l && h`<button class="second" data-a="agenda">Calendrier</button>`}${d.date_echeance && !d.repete && h`<button class="second" data-a="renouveler">Renouveler</button>`}</div>${d.statut === 'fait' && h`<button class="second" data-a="refaire">Remettre à faire</button>`}<button class="second rouge" data-a="supprimer">Supprimer</button>`}</div></div>
      <div class="barre"></div><button class="rond flot" style="left:16px" data-a="fermer" aria-label="Fermer">${icone('fermer')}</button><button class="rond flot" style="right:16px" data-a="voir" aria-label="Agrandir le document">${icone('agrandir')}</button>
      ${neuf ? h`<div class="colle"><button class="noir" data-a="valider" ${(!d.titre || (!l && !sansDate)) && new Brut('disabled')}>${!d.titre && (l || sansDate) ? 'Ajouter un titre' : 'Valider'}</button></div>` : d.statut === 'actif' && !passe(d) && h`<div class="colle"><button class="noir" data-a="fait">C’est fait</button></div>`}`, {
      voir: () => visionneuse(pages), editer: (c) => editer(d, c, async () => { if (c === 'date_echeance') sansDate = false; if (!neuf) Object.assign(d, await enregistrer(d)); dessiner(); }),
      sansdate: () => { sansDate = true; dessiner(); },
      valider: async () => { await enregistrer(d, { statut: 'actif' }); dire(d.dicte ? 'C’est noté' : 'Document rangé'); accueil(); },
      fait: () => marquerFait(d.id), refaire: async () => { Object.assign(d, await enregistrer(d, { statut: 'actif' })); dessiner(); },
      fermer: () => neuf ? feuille('Fermer', h`<p>Ce document n’est pas validé. Aucun rappel ne sera créé.</p><button class="noir" data-a="garder">Finir plus tard</button><button class="second rouge" data-a="jeter">Supprimer</button>`, { garder: async () => { await enregistrer(d); accueil(); }, jeter: () => effacer(d, pages) }) : dernierEcran === 'documents' ? ecranDocuments() : accueil(),
      agenda: () => partager(new File([o.calendrier(d)], 'echeance.ics', { type: 'text/calendar' })),
      renouveler: () => feuille('Renouveler', h`<label class="champ"><span>Nouvelle échéance</span><input type="date" id="v" value="${o.moinsMois(d.date_echeance, -12)}"></label><button class="noir" data-a="ok">Renouveler</button>`, { ok: async () => { const v = $('#v').value; if (!v || v <= d.date_echeance) return dire('Choisir une date plus lointaine'); d.date_echeance = v; d.incertains = d.incertains.filter((x) => x !== 'date_echeance'); fermerFeuille(); Object.assign(d, await enregistrer(d, { statut: 'actif' })); dire('Échéance renouvelée'); dessiner(); } }),
      supprimer: () => feuille('Supprimer ?', h`<p>${d.dicte ? 'Ce sera effacé pour de bon.' : 'Le document et ses pages seront effacés pour de bon.'}</p><button class="noir" data-a="oui">Supprimer</button><button class="second" data-a="fermer">Annuler</button>`, { oui: () => effacer(d, pages) })
    });
    const z = $('.page-doc'), barre = () => $('.barre').classList.toggle('vue', z.scrollTop > 150);
    z.addEventListener('scroll', barre, { passive: true }); z.scrollTop = pos; barre();
  }
  if (locales) { pages = locales.map((p) => ({ chemin: chemin({ id, user: api.moi().id }, p), mime: p.mime })); urls = [adresse(locales[0].blob)]; } // tout de suite, sans attendre le réseau
  dessiner();
  if (locales || d.dicte) return;
  try { pages = await api.lireTable('pages', `document_id=eq.${id}&order=position&select=chemin,mime`); urls = await api.liens(pages.slice(0, 1).map((p) => p.chemin)); if ($('.page-doc') && !$('#dessus').innerHTML) dessiner(); } catch (e) { dire(phrase(e)); }
}
async function effacer(d, pages) { await api.supprimerFichiers(pages.map((p) => p.chemin)); await api.supprimer('documents', 'id=eq.' + d.id); docs = docs.filter((x) => x.id !== d.id); dire(d.dicte ? 'Supprimé' : 'Document supprimé'); dernierEcran === 'documents' ? ecranDocuments() : accueil(); }
async function visionneuse(pages) {
  if (!pages.length) return;
  const u = await api.liens(pages.map((p) => p.chemin));
  $('#dessus').innerHTML = h`<div class="visionneuse"><button class="rond flot" data-a="fermer" aria-label="Fermer">${icone('fermer')}</button>${pages.map((p, k) => p.mime === 'application/pdf' ? h`<div style="padding:0 20px 12px"><a class="second" target="_blank" rel="noopener noreferrer" href="${u[k]}">${icone('pdf')}Ouvrir le PDF${pages.length > 1 && ` (page ${k + 1})`}</a></div>` : h`<img src="${u[k]}" alt="Page ${k + 1}">`)}</div>`.s;
  $('#app').inert = true; brancher($('#dessus'), { fermer: fermerFeuille });
  $('.visionneuse').addEventListener('click', (e) => e.target.tagName === 'IMG' && $('.visionneuse').classList.toggle('grand'));
}
const choix = (liste, actuel) => Object.entries(liste).map(([k, t]) => h`<option value="${k}" ${k === String(actuel) && new Brut('selected')}>${t}</option>`);
function editer(d, c, fini) {
  const ok = h`<button class="noir" data-a="ok">Enregistrer</button>`, sur = (n) => { d.incertains = d.incertains.filter((x) => x !== n); };
  const ferme = async (n) => { sur(n); fermerFeuille(); await fini(); };
  const F = {
    titre: () => feuille('Titre', h`<label class="champ"><span>Un nom court</span><input id="v" maxlength="120" value="${d.titre}"></label>${ok}`, { ok: () => { const v = $('#v').value.trim(); if (!v) return dire('Il faut un titre'); d.titre = v; return ferme('titre'); } }),
    organisme: () => feuille('Organisme', h`<label class="champ"><span>Entreprise ou administration</span><input id="v" maxlength="120" value="${d.organisme || ''}"></label>${ok}`, { ok: () => { d.organisme = $('#v').value.trim() || null; return ferme('organisme'); } }),
    repete: () => feuille('Répétition', h`<button class="noir" data-a="an">Chaque année</button><button class="second" data-a="non">Une seule fois</button>`, { an: () => { d.repete = 'an'; return ferme('repete'); }, non: () => { d.repete = null; return ferme('repete'); } }),
    resume: () => feuille('Résumé', h`<label class="champ"><span>En une phrase</span><textarea id="v" maxlength="500">${d.resume || ''}</textarea></label>${ok}`, { ok: () => { d.resume = $('#v').value.trim() || null; return ferme('resume'); } }),
    date_document: () => feuille('Date du document', h`<label class="champ"><span>Date écrite dessus</span><input id="v" type="date" value="${d.date_document || ''}"></label>${ok}<button class="second" data-a="sans">Sans date</button>`, { ok: () => { d.date_document = $('#v').value || null; return ferme('date_document'); }, sans: () => { d.date_document = null; return ferme('date_document'); } }),
    date_echeance: () => feuille(d.type === 'contrat' ? 'Fin du contrat' : d.type === 'evenement' ? 'Date' : 'Échéance', h`${d.autres_dates?.length > 0 && h`<p style="margin-bottom:8px">Autres dates possibles</p><div class="options">${d.autres_dates.map((x) => h`<button class="option" data-a="prendre" data-v="${x.date}">${o.dateLongue(x.date)}${x.sens && ' : ' + x.sens}</button>`)}</div>`}<label class="champ"><span>${d.type === 'contrat' ? 'Sans enlever le préavis' : d.type === 'evenement' ? 'Quel jour ?' : 'Date limite'}</span><input id="v" type="date" value="${d.date_echeance || ''}"></label>${ok}${d.date_echeance && h`<button class="second" data-a="sans">Sans date</button>`}`, {
      prendre: (v) => { $('#v').value = v; }, ok: () => { const v = $('#v').value; if (!v) return dire('Choisir une date'); d.date_echeance = v; return ferme('date_echeance'); }, sans: () => { d.date_echeance = d.preavis_nombre = d.preavis_unite = null; return ferme('date_echeance'); } }),
    preavis: () => feuille('Préavis', h`<div class="deuxchamps"><label class="champ"><span>Durée</span><input id="v" type="number" inputmode="numeric" min="1" max="730" value="${d.preavis_nombre || ''}"></label><label class="champ"><span>Unité</span><select id="w">${choix({ jours: 'jours', semaines: 'semaines', mois: 'mois' }, d.preavis_unite || 'mois')}</select></label></div>${ok}<button class="second" data-a="sans">Sans préavis</button>`, { ok: () => { const v = +$('#v').value; if (!Number.isInteger(v) || v < 1 || v > 730) return dire('Indiquer une durée'); d.preavis_nombre = v; d.preavis_unite = $('#w').value; return ferme('preavis'); }, sans: () => { d.preavis_nombre = d.preavis_unite = null; return ferme('preavis'); } }),
    montant: () => feuille('Montant', h`<div class="deuxchamps"><label class="champ"><span>Somme</span><input id="v" inputmode="decimal" value="${d.montant == null ? '' : String(d.montant).replace('.', ',')}"></label><label class="champ"><span>Monnaie</span><select id="w">${choix(Object.fromEntries([...new Set(['EUR', 'USD', 'GBP', 'CHF', d.devise || 'EUR'])].map((x) => [x, x])), d.devise || 'EUR')}</select></label></div><label class="champ"><span>Fréquence</span><select id="x">${choix({ '': 'Une fois', 'par mois': 'Par mois', 'par an': 'Par an', ...(d.montant_periode && { [d.montant_periode]: d.montant_periode }) }, d.montant_periode || '')}</select></label>${ok}<button class="second" data-a="sans">Sans montant</button>`, { ok: () => { const v = parseFloat($('#v').value.replace(/[\s\u00a0\u202f]/g, '').replace(',', '.')); if (!isFinite(v)) return dire('Indiquer une somme'); d.montant = Math.round(v * 100) / 100; d.devise = $('#w').value; d.montant_periode = $('#x').value || null; return ferme('montant'); }, sans: () => { d.montant = d.devise = d.montant_periode = null; return ferme('montant'); } }),
    type: () => { feuille('Type', h`<label class="champ"><span>Document</span><select id="v">${choix(o.TYPES, d.type)}</select></label><label class="champ"><span>À faire</span><select id="w">${choix(o.ACTIONS, d.action)}</select></label>${ok}`, { ok: () => { const t = $('#v').value; if (t !== d.type && String(d.rappels) === String(o.rappelsParType(d.type))) d.rappels = o.rappelsParType(t); d.type = t; d.action = $('#w').value; return ferme('type'); } }); $('#v').addEventListener('change', () => { $('#w').value = o.actionParType[$('#v').value]; }); },
    rappels: () => { const pris = new Set(d.rappels); feuille('Rappels', h`<p>Prévenir combien de temps avant ?</p><div class="options">${[...new Set([180, 90, 60, 30, 14, 7, 3, 1, 0, ...d.rappels])].sort((a, b) => b - a).map((j) => h`<button class="option" data-a="jour" data-v="${j}" aria-pressed="${pris.has(j)}">${j === 0 ? 'Le jour même' : j >= 60 && j % 30 === 0 ? j / 30 + ' mois' : j + (j > 1 ? ' jours' : ' jour')}</button>`)}</div>${ok}`, { jour: (v, e) => { const j = +v; if (pris.has(j)) pris.delete(j); else if (pris.size >= 8) return dire('8 rappels au maximum'); else pris.add(j); e.currentTarget?.setAttribute('aria-pressed', pris.has(j)); $(`[data-v="${v}"]`, $('#dessus')).setAttribute('aria-pressed', pris.has(j)); }, ok: () => { d.rappels = [...pris].sort((a, b) => b - a); return ferme('rappels'); } }); }
  };
  F[c]();
}
async function partager(fichier) {
  if (navigator.canShare?.({ files: [fichier] })) { try { return await navigator.share({ files: [fichier] }); } catch (e) { if (e.name === 'AbortError') return; } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(fichier); a.download = fichier.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}

// ---------- documents et recherche ----------
function ecranDocuments() {
  dernierEcran = 'documents'; fermerFeuille();
  rendre(h`<div class="defile"><div class="tete"><h1>Documents</h1><button class="rond" data-a="reglages" aria-label="Réglages">${icone('reglages')}</button></div><input class="recherche" type="search" enterkeyhint="search" placeholder="Chercher un mot" aria-label="Chercher un mot" value="${rechercheEnCours}"><div id="liste"></div></div>${nav('documents')}`, actionsNav);
  let attente, tour = 0;
  const montrer = (l, q) => { const z = $('#liste'); if (!z) return; z.innerHTML = (l.length ? h`${l.map(ligne)}` : h`<p style="color:var(--gris);padding:24px 0">${q ? 'Aucun document avec ce mot.' : 'Aucun document pour l’instant.'}</p>`).s; brancher(z, actionsNav); };
  const chercher = async () => { const q = rechercheEnCours = $('.recherche').value.trim(), moi = ++tour; if (!q) return montrer(docs); try { const l = await api.rpc('chercher', { q }, 'select=' + COLONNES); if (moi === tour) montrer(l, q); } catch (e) { dire(phrase(e)); } };
  $('.recherche').addEventListener('input', () => { clearTimeout(attente); attente = setTimeout(chercher, 250); });
  montrer(docs); if (rechercheEnCours) chercher();
}

// ---------- réglages ----------
function reglages() {
  const avant = dernierEcran; dernierEcran = 'reglages'; fermerFeuille();
  const actifs = pushPossible() && Notification.permission === 'granted';
  rendre(h`<div class="defile sansnav"><div class="tete"><h1>Réglages</h1><button class="rond" data-a="fermer" aria-label="Fermer">${icone('fermer')}</button></div>
    <button class="reglage" data-a="rappels">Notifications<span>${actifs ? 'Activées' : 'Activer'}</span></button>
    <button class="reglage" data-a="ia">Lecture par l’IA<span>${profil?.consentement_ia ? 'Autorisée' : 'Coupée'}</span></button>
    <button class="reglage" data-a="exporter"><div>Tout exporter<small>Documents et données, dans un fichier zip</small></div></button>
    <button class="reglage" data-a="maj">Mettre à jour l’app<span>Version ${VERSION}</span></button>
    <h2 class="sous">Compte</h2><div class="reglage"><span style="text-align:left">${api.moi().email}</span></div>
    <button class="reglage" data-a="sortir">Se déconnecter</button><button class="reglage rouge" data-a="supprimer">Supprimer mon compte</button></div>`, {
    fermer: () => avant === 'documents' ? ecranDocuments() : accueil(), rappels: () => actifs ? abonner().then(() => dire('Les notifications sont activées')) : activerRappels(), ia: () => explication(reglages), exporter, maj: miseAJour,
    sortir: async () => { if (ajoutEnCours && !confirm('Un ajout n’est pas terminé et sera perdu. Se déconnecter ?')) return; await quitterPush(); await o.oublierAjout().catch(() => {}); await api.deconnexion(); vider(); porte(); },
    supprimer: () => feuille('Supprimer mon compte', h`<p>Le compte, tous les documents et tous les rappels seront effacés pour de bon. Penser à exporter avant.</p><label class="champ"><span>Mot de passe, pour confirmer</span><input id="v" type="password" autocomplete="current-password"></label><button class="noir" data-a="oui" style="background:var(--retard)">Tout supprimer</button><button class="second" data-a="fermer">Annuler</button>`, { oui: async () => { await api.connexion(api.moi().email, $('#v').value); await quitterPush(); await api.fonction('supprimer-compte'); await o.oublierAjout().catch(() => {}); api.oublierSession(); localStorage.clear(); vider(); porte(false, ''); dire('Compte supprimé'); } })
  });
}
const vider = () => { docs = []; profil = null; ajoutEnCours = null; rechercheEnCours = ''; purger(); };
async function quitterPush() { try { const r = await navigator.serviceWorker.getRegistration(), s = await r?.pushManager.getSubscription(); if (s) { await api.rpc('push_retirer', { p_endpoint: s.endpoint }).catch(() => {}); await s.unsubscribe(); } } catch { /* rien à retirer */ } }
async function exporter() {
  dire('Préparation de l’export');
  const [tous, pages] = await Promise.all([api.lireTable('documents', 'order=cree_le&limit=2000&select=*'), api.lireTable('pages', 'order=document_id,position&limit=20000&select=document_id,position,chemin,mime')]);
  const propre = (s) => s.normalize('NFC').replace(/[\\/:*?"<>|\x00-\x1f]/g, ' ').trim().slice(0, 60) || 'Document', fichiers = [], enc = new TextEncoder();
  let k = 0; for (const p of pages) { const d = tous.find((x) => x.id === p.document_id); dire(`Export, page ${++k} sur ${pages.length}`); fichiers.push({ nom: `documents/${propre(d.titre || 'Document')} ${d.id.slice(0, 8)}/page ${p.position}.${p.mime === 'application/pdf' ? 'pdf' : 'jpg'}`, octets: new Uint8Array(await (await api.telecharger(p.chemin)).arrayBuffer()) }); }
  fichiers.push({ nom: 'donnees.json', octets: enc.encode(JSON.stringify({ exporte_le: new Date().toISOString(), documents: tous.map(({ recherche, user_id, ...d }) => d) }, null, 2)) });
  const f = new File([o.archive(fichiers)], `papiers-${o.aujourdhui()}.zip`, { type: 'application/zip' });
  $('#message').innerHTML = '';
  feuille('Export prêt', h`<p>${tous.length} document${tous.length > 1 && 's'}, ${pages.length} page${pages.length > 1 && 's'}.</p><button class="noir" data-a="ok">Enregistrer le fichier</button>`, { ok: async () => { await partager(f); fermerFeuille(); } });
}
async function miseAJour() {
  let v; try { v = (await (await fetch('version.json', { cache: 'no-store' })).json()).version; } catch { throw new api.Erreur('reseau'); }
  if (v === VERSION) return dire('L’app est à jour');
  await (await navigator.serviceWorker.getRegistration())?.update(); for (const c of await caches.keys()) await caches.delete(c); location.reload();
}

// ---------- démarrage ----------
async function demarrer() {
  if (!api.moi()) return porte();
  rendre(h`<div class="defile"><div class="tete"><h1>À faire</h1></div></div>`);
  try { await charger(); } catch (e) {
    if (!api.moi()) return;
    return rendre(h`<div class="attente arret"><h1>Impossible de charger</h1><p>${phrase(e)}</p><button class="noir" data-a="re">Réessayer</button></div>`, { re: demarrer });
  }
  if (pushPossible() && Notification.permission === 'granted') abonner().catch(() => {});
  const vise = new URLSearchParams(location.hash.slice(1)).get('d'); if (location.hash) history.replaceState(null, '', './');
  if (!profil.consentement_ia && !localStorage.getItem(cleChoix())) return explication(accueil);
  vise && docs.some((d) => d.id === vise) ? detail(vise) : accueil();
}
api.quandDeconnecte(() => { vider(); porte(false, 'Il faut se reconnecter.'); });
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
  navigator.serviceWorker.addEventListener('message', async (e) => { if (e.data?.ouvrir && api.moi()) { await charger().catch(() => {}); detail(e.data.ouvrir); } });
}
// Les panneaux restent au-dessus du clavier de l'iPhone
const vv = window.visualViewport;
const clavier = () => document.documentElement.style.setProperty('--clavier', Math.max(0, Math.round(innerHeight - vv.height - vv.offsetTop)) + 'px');
vv?.addEventListener('resize', clavier); vv?.addEventListener('scroll', clavier);
let jour = o.aujourdhui();
document.addEventListener('visibilitychange', async () => { // nouveau jour ou retour dans l'app
  if (document.hidden || !api.moi() || $('#dessus').innerHTML || !$('.nav')) return;
  try { await charger(); } catch { if (jour === o.aujourdhui()) return; }
  jour = o.aujourdhui(); if ($('.nav') && !$('#dessus').innerHTML) dernierEcran === 'documents' ? ecranDocuments() : accueil();
});
demarrer();
