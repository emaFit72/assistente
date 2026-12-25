// Archivio = registro di operazioni, cifrato. Ogni dispositivo aggiunge soltanto, quindi non si sovrascrive nulla.
{
const $ = id => document.getElementById(id), CARTELLA = 'Assistente privato (cifrato)', LOCALE = 'assistente-privato-v1', CLIENT = (self.CONFIG?.GOOGLE_CLIENT_ID || '').trim(), REDIRECT = new URL('collega.html', location.href).href;
const ISTRUZIONI = 'Sei un assistente personale e rispondi in italiano, in modo chiaro e concreto. Nei messaggi alcuni dati sono sostituiti da segnaposto tra parentesi quadre, come [PERSONA_1_F] (F o M indica il genere; una lettera finale in più indica la stessa entità scritta in altro modo). Usa i segnaposto esattamente come sono scritti, senza modificarli, inventarne di nuovi o chiedere cosa nascondono.';
let ops = new Map(), daInviare = new Set(), visti = new Set(), cartelle = [], disp = '', sale = null, base = null, chiavi = {}, chat = null, revisione = null, occupato = false, sincro = null, token = null, scade = 0, imp = {}, esiste = false, nuovoArchivio = false, timer, nascosto = 0;
const caso = n => [...crypto.getRandomValues(new Uint8Array(n))].map(x => x.toString(16).padStart(2, '0')).join('');
const b64 = u => { let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s); };
const un64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const leggi = () => { try { return JSON.parse(localStorage.getItem(LOCALE)); } catch { return null; } };

// ---- cifratura: PBKDF2-SHA256 (600.000 giri) + AES-GCM 256
async function chiave(s) {
  return chiavi[s] ??= await crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: un64(s), iterations: 600000 }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
const AAD = new TextEncoder().encode('assistente-privato-1');
async function cifra(dati) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: AAD }, await chiave(sale), new TextEncoder().encode(JSON.stringify(dati)));
  return { app: 'assistente-privato', v: 1, sale, iv: b64(iv), ct: b64(new Uint8Array(ct)) };
}
async function decifra(b) {
  const p = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: un64(b.iv), additionalData: AAD }, await chiave(b.sale), un64(b.ct));
  return JSON.parse(new TextDecoder().decode(p));
}
let codaSalva = Promise.resolve();
const salva = () => codaSalva = codaSalva.then(async () => {
  if (!base) return;
  try { localStorage.setItem(LOCALE, JSON.stringify(await cifra({ ops: [...ops.values()], daInviare: [...daInviare], visti: [...visti], disp, bozza: $('testo').value, imp }))); }
  catch { stato('Questo browser non conserva i dati: vale solo la copia su Drive.'); }
});

// ---- Google Drive
// Accesso: si apre una finestra di Google che torna su collega.html, la quale passa il permesso a questa pagina.
function collega() {
  if (!CLIENT) return Promise.reject({ chiaro: 'Manca l\'ID client Google in config.js: per ora i dati restano solo qui.' });
  if (collegato()) return Promise.resolve();
  const stato = caso(16), q = new URLSearchParams({ client_id: CLIENT, redirect_uri: REDIRECT, response_type: 'token', scope: 'https://www.googleapis.com/auth/drive.file', state: stato, include_granted_scopes: 'false' });
  const canale = new BroadcastChannel('assistente-collega');
  const f = window.open('https://accounts.google.com/o/oauth2/v2/auth?' + q, '_blank', 'popup,width=480,height=640');
  return new Promise((si, no) => {
    const fine = setTimeout(() => { canale.close(); no({ chiaro: 'Accesso a Google non completato.' }); }, 180000);
    if (!f) { clearTimeout(fine); canale.close(); return no({ chiaro: 'Il browser ha bloccato la finestra di Google: consenti i popup e riprova.' }); }
    canale.onmessage = ({ data }) => {
      if (data?.state !== stato) return;
      clearTimeout(fine); canale.postMessage({ ricevuto: stato }); setTimeout(() => canale.close(), 300);
      if (!data.access_token) return no({ chiaro: 'Google non ha dato il permesso' + (data.error ? ` (${data.error})` : '') + '.' });
      token = data.access_token; scade = Date.now() + (+data.expires_in || 3600) * 1000 - 60000; si();
    };
  });
}
const collegato = () => !!token && Date.now() < scade;
async function drive(url, opz = {}) {
  const r = await fetch('https://www.googleapis.com/' + url, { ...opz, headers: { ...opz.headers, Authorization: 'Bearer ' + token }, signal: AbortSignal.timeout(60000) });
  if (r.status === 401) { token = null; throw { chiaro: 'Accesso a Drive scaduto: tocca Collega Drive.' }; }
  if (!r.ok) { const e = await r.json().catch(() => null); throw { chiaro: `Drive ha risposto con un errore (${r.status}): ${(e?.error?.message || '').slice(0, 160)}` }; }
  return r;
}
async function elenca(q) {
  const out = []; let pageToken;
  do { const p = await (await drive('drive/v3/files?' + new URLSearchParams({ q: q + ' and trashed = false', fields: 'nextPageToken,files(id,name,createdTime)', pageSize: '1000', orderBy: 'createdTime', ...(pageToken && { pageToken }) }))).json(); out.push(...(p.files || [])); pageToken = p.nextPageToken; } while (pageToken);
  return out;
}
const cercaCartelle = async () => (await elenca(`name = '${CARTELLA}' and mimeType = 'application/vnd.google-apps.folder'`)).map(f => f.id);
async function crea(meta, testo) {
  if (testo === undefined) return (await (await drive('drive/v3/files?fields=id', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(meta) })).json()).id;
  const c = 'ap' + caso(12), corpo = `--${c}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(meta)}\r\n--${c}\r\nContent-Type: application/json\r\n\r\n${testo}\r\n--${c}--`;
  return (await (await drive('upload/drive/v3/files?uploadType=multipart&fields=id', { method: 'POST', headers: { 'Content-Type': 'multipart/related; boundary=' + c }, body: corpo })).json()).id;
}
async function scarica(alPrimo) {
  if (!cartelle.length) cartelle = await cercaCartelle();
  let letti = 0, falliti = 0, trovati = 0;
  for (const c of cartelle) for (const f of await elenca(`'${c}' in parents and name contains 'archivio'`)) {
    trovati++; if (visti.has(f.id)) continue;
    const b = await (await drive(`drive/v3/files/${f.id}?alt=media`)).json().catch(() => null);
    if (b?.app !== 'assistente-privato') { falliti++; continue; }
    try { const d = await decifra(b); if (!sale) sale = b.sale; for (const o of d.ops) if (!ops.has(o.id)) ops.set(o.id, o); visti.add(f.id); letti++; }
    catch { falliti++; if (alPrimo && !letti) throw { password: true }; }
  }
  return { letti, falliti, trovati };
}
async function carica() {
  const ids = [...daInviare]; if (!ids.length) return;
  if (!cartelle.length) cartelle = [await crea({ name: CARTELLA, mimeType: 'application/vnd.google-apps.folder' })];
  for (let i = 0; i < ids.length; i += 100) {
    const pezzo = ids.slice(i, i + 100);
    const id = await crea({ name: `archivio-${Date.now()}-${disp}.json`, parents: [cartelle[0]], mimeType: 'application/json' }, JSON.stringify(await cifra({ ops: pezzo.map(k => ops.get(k)) })));
    pezzo.forEach(k => daInviare.delete(k)); if (id) visti.add(id);
  }
}
const spiega = e => e?.chiaro || (navigator.onLine === false ? 'Sei senza rete: i dati sono salvati qui e partiranno dopo.' : 'Non riesco a raggiungere Google. Riproverò più tardi.');
const stato = t => $('stato').textContent = t;
function sincronizza() {
  if (sincro) return sincro;
  $('collegaSu').hidden = !CLIENT || collegato();
  if (!base) return Promise.resolve();
  if (!collegato()) { stato((CLIENT ? 'Drive non collegato' : 'Drive non configurato') + (daInviare.size ? `: ${daInviare.size} modifiche salvate solo qui` : '')); return Promise.resolve(); }
  stato('Sincronizzo…'); $('sync').disabled = true;
  return sincro = (async () => {
    try {
      const r = await scarica(false);
      if (r.falliti && r.falliti === r.trovati) throw { chiaro: 'Su Drive c\'è un archivio con un\'altra password: non carico nulla.' };
      await carica();
      stato(`Sincronizzato alle ${new Date().toLocaleTimeString('it', { hour: '2-digit', minute: '2-digit' })}` + (r.falliti ? `. ${r.falliti} file illeggibili ignorati` : ''));
      if (r.letti) disegna();
    } catch (e) { stato(spiega(e)); }
    await salva(); $('sync').disabled = false; $('collegaSu').hidden = !CLIENT || collegato(); sincro = null;
  })();
}

// ---- dati
function registra(o) { const op = { id: caso(8), t: Date.now(), dev: disp, ...o }; ops.set(op.id, op); daInviare.add(op.id); salva(); clearTimeout(timer); timer = setTimeout(sincronizza, 2500); return op; }
const inOrdine = k => [...ops.values()].filter(o => o.k === k).sort((a, b) => a.t - b.t || (a.id < b.id ? -1 : 1));
function dizionario() { const m = new Map(); for (const o of inOrdine('diz')) m.set(o.voce, o); return [...m.values()].filter(o => !o.via).map(o => ({ id: o.voce, tipo: o.tipo, nome: o.nome, varianti: o.varianti, genere: o.genere })); }
function conversazioni() {
  const via = new Set(inOrdine('chatvia').map(o => o.chat)), m = new Map();
  for (const o of inOrdine('msg')) if (!via.has(o.chat)) { const c = m.get(o.chat) || { id: o.chat, titolo: o.testo.split('\n')[0].slice(0, 60), msgs: [] }; c.msgs.push(o); c.t = o.t; m.set(o.chat, c); }
  return [...m.values()].sort((a, b) => b.t - a.t);
}
const messaggi = () => conversazioni().find(c => c.id === chat)?.msgs || [];
function contesto() { // unisce le mappe dei messaggi; se due dispositivi hanno numerato in modo diverso, riparte senza storia
  const ms = messaggi(), mappa = {}, noti = []; let conflitto = false;
  for (const o of ms) for (const [k, v] of Object.entries(o.mappa || {})) { noti.push([v, k.slice(1).replace(/_\d+.*/, '')]); if (k in mappa && mappa[k] !== v) conflitto = true; mappa[k] = v; }
  const u = ms.at(-1);
  if (conflitto) return { mappa: {}, noti, storia: [], ultimo: u && { mappa: { ...u.mappa }, storia: [{ role: 'user', content: u.pulito }] } };
  return { mappa, noti, storia: ms.map(o => ({ role: o.ruolo === 'io' ? 'user' : 'assistant', content: o.pulito })) };
}

// ---- disegno (sempre textContent: nulla di ciò che arriva diventa HTML)
const el = (t, p = {}, ...figli) => { const e = Object.assign(document.createElement(t), p); e.append(...figli); return e; };
function bolla(o) { const d = el('div', { className: 'msg ' + o.ruolo }, o.testo); if (o.ruolo === 'ai') d.append(el('small', {}, (o.chi === 'gemini' ? 'Risposta di Gemini' : 'Prova: nessun invio') + (o.nota ? '. ' + o.nota : ''))); return d; }
function disegna() {
  const cs = conversazioni(); if (chat && !cs.some(c => c.id === chat)) chat = null;
  $('lista').replaceChildren(...cs.map(c => { const b = el('button', { onclick: () => { chat = c.id; document.body.classList.remove('aperto'); disegna(); } }, c.titolo); b.setAttribute('aria-current', c.id === chat); return b; }));
  const ms = messaggi(); $('titolo').textContent = cs.find(c => c.id === chat)?.titolo || 'Nuova conversazione'; $('elimina').hidden = !ms.length;
  $('msgs').replaceChildren(...(ms.length ? ms.map(bolla) : [el('p', { className: 'vuoto' }, 'Scrivi normalmente. Prima di inviare vedrai che cosa viene coperto.')])); const u = ms.at(-1); if (u?.ruolo === 'io' && !occupato) $('msgs').append(el('div', { className: 'righe' }, el('button', { onclick: () => rispondi(chat) }, 'Chiedi la risposta'), el('span', { className: 'dim' }, 'In attesa di risposta')));
  $('msgs').scrollTop = 1e9;
}
function disegnaDiz() {
  const v = dizionario();
  $('voci').replaceChildren(...(v.length ? v.map(x => el('div', { className: 'voce' }, el('span', {}, `${x.nome}${x.varianti?.length ? ' (' + x.varianti.join(', ') + ')' : ''}, ${x.tipo.toLowerCase()}`), el('button', { type: 'button', className: 'quiet', onclick: () => { registra({ k: 'diz', voce: x.id, via: true }); disegnaDiz(); } }, 'Togli'))) : [el('p', { className: 'dim' }, 'Ancora vuoto. Aggiungi le persone e i progetti che nomini più spesso.')]));
}

// ---- controllo prima dell'invio
function apriRevisione(testo) { revisione = { testo, lasciate: new Set(), aggiunte: [], ...contesto() }; rivedi(); $('dlg').showModal(); }
function rivedi() {
  const r = revisione, diz = dizionario(); r.nuova = { ...r.mappa }; let motivi = [], dubbi = [], pezzi = [{ t: r.testo }];
  try {
    const x = Filtro.trova(r.testo, diz, [...r.noti, ...r.aggiunte.map(a => [a, 'DATO'])], r.lasciate), m = Filtro.maschera(r.testo, x.dati, r.nuova);
    dubbi = x.dubbi; pezzi = m.pezzi; r.pulito = m.pulito; motivi = Filtro.controlla([...r.storia.map(s => s.content), m.pulito].join('\n'), diz, r.nuova);
  } catch (e) { motivi = [e.message || 'il filtro non ha funzionato']; r.pulito = null; }
  let pos = 0; const box = document.createDocumentFragment();
  const parola = (t, cls, f) => el('button', { type: 'button', className: cls, onclick: f }, t);
  for (const p of pezzi) {
    if (p.v !== undefined) { box.append(parola(p.t, 'bar', () => { const w = p.v.toLowerCase(); if (r.aggiunte.some(a => a.toLowerCase() === w)) r.aggiunte = r.aggiunte.filter(a => a.toLowerCase() !== w); else r.lasciate.add(w); rivedi(); })); pos = p.b; continue; }
    for (const w of p.t.split(/([\p{L}\p{N}'’]+)/u)) { const a = pos, b = pos += w.length; if (!w) continue;
      if (!/[\p{L}\p{N}]/u.test(w)) { box.append(w); continue; }
      box.append(parola(w, dubbi.some(d => a < d.b && b > d.a) ? 'dub' : '', () => { r.lasciate.delete(w.toLowerCase()); r.aggiunte.push(w); rivedi(); })); }
  }
  $('prova').replaceChildren(box); r.dubbi = dubbi.map(d => r.testo.slice(d.a, d.b));
  $('scelte').hidden = !dubbi.length; $('nDub').textContent = dubbi.length === 1 ? 'Una parola potrebbe essere un nome. Che faccio?' : `${dubbi.length} parole potrebbero essere nomi. Che faccio?`;
  $('motivi').textContent = motivi.length ? 'Bloccato: ' + motivi.join(', ') + '.' : '';
  $('invia').disabled = !!(motivi.length || dubbi.length || r.pulito == null); $('invia').textContent = $('chi').value === 'gemini' ? 'Invia a Gemini' : 'Prova senza inviare';
}
const inviatiOggi = () => { const oggi = new Date().toDateString(); return inOrdine('invio').filter(o => new Date(o.t).toDateString() === oggi).length; };
function invia() {
  const r = revisione, chi = $('chi').value; if (occupato || !r) return;
  if (chi === 'gemini' && !imp.chiave) { $('motivi').textContent = 'Manca la chiave di Gemini: aggiungila nelle Impostazioni.'; return; }
  if (Filtro.controlla([...r.storia.map(s => s.content), r.pulito].join('\n'), dizionario(), r.nuova).length) { rivedi(); return; }
  $('dlg').close(); chat ??= caso(6);
  registra({ k: 'msg', chat, ruolo: 'io', testo: r.testo, pulito: r.pulito, mappa: Object.fromEntries(Object.entries(r.nuova).filter(([k]) => !(k in r.mappa))), chi });
  $('testo').value = ''; revisione = null; rispondi(chat);
}
async function gemini(storia, suTesto) {
  let r;
  try {
    r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(imp.modello)}:generateContent`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': imp.chiave }, signal: AbortSignal.timeout(120000),
      body: JSON.stringify({ systemInstruction: { parts: [{ text: ISTRUZIONI }] }, contents: storia.map(m => ({ role: m.role === 'user' ? 'user' : 'model', parts: [{ text: m.content }] })) }) });
  } catch { throw { chiaro: 'Gemini non è raggiungibile. Il messaggio è salvato: riprova quando hai rete.' }; }
  const d = await r.json().catch(() => null);
  if (!r.ok) throw { chiaro: r.status === 429 ? 'Hai raggiunto il limite di Gemini. Riprova più tardi.' : `Gemini ha rifiutato la richiesta (${r.status}): ${(d?.error?.message || '').slice(0, 200)}` };
  const c = d?.candidates?.[0], testo = (c?.content?.parts || []).filter(p => !p.thought).map(p => p.text || '').join('');
  if (!testo) throw { chiaro: 'Gemini non ha dato una risposta' + (d?.promptFeedback?.blockReason || c?.finishReason ? ` (${d.promptFeedback?.blockReason || c.finishReason})` : '') + '.' };
  return { testo, nota: c.finishReason === 'MAX_TOKENS' ? 'Risposta interrotta per lunghezza' : '' };
}
async function rispondi(qui) {
  if (occupato) return;
  const ctx = contesto(), { mappa, storia } = ctx.ultimo || ctx, ultimo = messaggi().at(-1); if (ultimo?.ruolo !== 'io') return;
  const chi = $('chi').value, attesa = el('div', { className: 'msg ai' }, 'Un momento…');
  occupato = true; disegna(); $('msgs').append(attesa); $('msgs').scrollTop = 1e9; let errore = '';
  try {
    let x = { testo: 'Risposta di prova. Ho ricevuto:\n' + ultimo.pulito, nota: '' };
    if (chi === 'gemini') {
      if (!imp.chiave) throw { chiaro: 'Manca la chiave di Gemini: aggiungila nelle Impostazioni.' };
      if (inviatiOggi() >= imp.limite) throw { chiaro: `Hai raggiunto il limite di ${imp.limite} invii per oggi.` };
      const motivi = Filtro.controlla(storia.map(m => m.content).join('\n'), dizionario(), mappa); // ultimo controllo, subito prima della rete
      if (motivi.length) throw { chiaro: 'Bloccato: ' + motivi.join(', ') + '.' };
      registra({ k: 'invio' }); x = await gemini(storia);
    }
    const f = Filtro.ripristina(x.testo, mappa); if (f.ignoti.length) x.nota = 'Segnaposto non riconosciuti: ' + [...new Set(f.ignoti)].join(', ');
    if (base) registra({ k: 'msg', chat: qui, ruolo: 'ai', testo: f.testo, pulito: x.testo, chi, nota: x.nota });
  } catch (e) { errore = e?.chiaro || 'Qualcosa non ha funzionato. Il messaggio è salvato.'; }
  occupato = false; if (!base) return; disegna(); if (errore && chat === qui) { $('msgs').append(el('p', { className: 'err' }, errore)); $('msgs').scrollTop = 1e9; }
}

// ---- ingresso
function modoPorta() {
  $('portaTesto').textContent = esiste ? 'Inserisci la password per aprire l\'archivio su questo dispositivo.' : nuovoArchivio ? 'Scegli una password di almeno 12 caratteri. Se la perdi, l\'archivio non si recupera: salvala nel gestore di password.' : 'Hai già creato l\'archivio su un altro dispositivo? Inserisci la stessa password.';
  $('riga2').hidden = !nuovoArchivio; $('apri').textContent = nuovoArchivio ? 'Crea l\'archivio' : 'Apri'; $('apri').disabled = false;
  $('cambiaModo').hidden = esiste; $('cambiaModo').textContent = nuovoArchivio ? 'Ho già un archivio' : 'È la prima volta: crea l\'archivio';
}
const BASE = { chiave: '', modello: 'gemini-3.8-flash', limite: 40 };
$('porta').onsubmit = async e => {
  e.preventDefault(); const p = $('pass1').value, err = t => { $('portaErr').textContent = t; $('apri').disabled = false; modoPorta(); };
  if (nuovoArchivio && p.length < 12) return err('Servono almeno 12 caratteri.');
  if (nuovoArchivio && p !== $('pass2').value) return err('Le due password non coincidono.');
  $('portaErr').textContent = ''; $('apri').disabled = true; $('apri').textContent = 'Apro…';
  const accesso = !esiste && (CLIENT || !nuovoArchivio) ? collega().then(() => null, x => x) : null; // va aperto subito, sul tocco
  chiavi = {}; ops = new Map(); daInviare = new Set(); visti = new Set(); cartelle = []; sale = null; chat = null;
  base = await crypto.subtle.importKey('raw', new TextEncoder().encode(p), 'PBKDF2', false, ['deriveKey']);
  const fallito = t => { base = null; err(t); };
  if (esiste) {
    try { const l = leggi(), d = await decifra(l); sale = l.sale; disp = d.disp; ops = new Map(d.ops.map(o => [o.id, o])); daInviare = new Set(d.daInviare); visti = new Set(d.visti); $('testo').value = d.bozza || ''; imp = { ...BASE, ...d.imp }; }
    catch { return fallito('Password sbagliata.'); }
  } else {
    disp = caso(3); imp = { ...BASE }; const no = await accesso;
    if (no && !nuovoArchivio) return fallito(no.chiaro);
    try {
      if (nuovoArchivio) {
        if (collegato()) { cartelle = await cercaCartelle(); for (const c of cartelle) if ((await elenca(`'${c}' in parents and name contains 'archivio'`)).length) { nuovoArchivio = false; return fallito('Su Drive c\'è già un archivio: inserisci la sua password.'); } }
        sale = b64(crypto.getRandomValues(new Uint8Array(16))); registra({ k: 'inizio' });
      } else if (!(await scarica(true)).letti) return fallito('Su Drive non ho trovato nessun archivio.');
    } catch (x) { return fallito(x.password ? 'Password sbagliata.' : spiega(x)); }
  }
  $('pass1').value = $('pass2').value = ''; $('lock').hidden = true; $('app').hidden = false; esiste = true; nuovoArchivio = false; await salva(); disegna(); sincronizza();
};
async function blocca() { clearTimeout(timer); await salva(); base = null; chiavi = {}; ops = new Map(); daInviare = new Set(); revisione = null; imp = {}; token = null; for (const d of document.querySelectorAll('dialog[open]')) d.close(); $('msgs').replaceChildren(); $('lista').replaceChildren(); $('titolo').textContent = ''; $('testo').value = ''; $('voci').replaceChildren(); $('prova').replaceChildren(); $('app').hidden = true; $('lock').hidden = false; esiste = !!leggi(); modoPorta(); }
$('cambiaModo').onclick = () => { nuovoArchivio = !nuovoArchivio; $('portaErr').textContent = ''; modoPorta(); };
const collegaESincronizza = () => { const c = collega(); c.then(sincronizza, e => stato(spiega(e))); };
$('chiudi').onclick = blocca; $('sync').onclick = $('collegaSu').onclick = collegaESincronizza;
$('apriImp').onclick = () => { document.body.classList.remove('aperto'); $('gKey').value = ''; $('gKey').placeholder = imp.chiave ? 'Già inserita. Scrivi per cambiarla' : 'Non inserita'; $('gMod').value = imp.modello; $('gLim').value = imp.limite; $('redir').textContent = REDIRECT; $('dImp').showModal(); };
$('chiudiImp').onclick = () => $('dImp').close();
$('fImp').onsubmit = e => { e.preventDefault(); if ($('gKey').value.trim()) imp.chiave = $('gKey').value.trim(); imp.modello = $('gMod').value.trim(); imp.limite = +$('gLim').value; $('gKey').value = ''; salva(); $('dImp').close(); };
$('nuova').onclick = () => { chat = null; document.body.classList.remove('aperto'); disegna(); $('testo').focus(); };
$('menu').onclick = () => document.body.classList.add('aperto'); $('velo').onclick = () => document.body.classList.remove('aperto');
$('scrivi').onsubmit = e => { e.preventDefault(); const t = $('testo').value.trim(); if (t && !occupato) apriRevisione(t); };
$('testo').onkeydown = e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) $('scrivi').requestSubmit(); };
let tBozza; $('testo').oninput = () => { clearTimeout(tBozza); tBozza = setTimeout(salva, 1200); };
$('invia').onclick = invia; $('annulla').onclick = () => $('dlg').close();
$('copriTutte').onclick = () => { revisione.aggiunte.push(...revisione.dubbi); rivedi(); };
$('lasciaTutte').onclick = () => { revisione.dubbi.forEach(d => { revisione.lasciate.add(d.toLowerCase()); d.toLowerCase().split(/\s+/).forEach(w => revisione.lasciate.add(w)); }); rivedi(); };
$('apriDiz').onclick = () => { document.body.classList.remove('aperto'); disegnaDiz(); $('dDiz').showModal(); }; $('chiudiDiz').onclick = () => $('dDiz').close();
$('fDiz').onsubmit = e => { e.preventDefault(); const nome = $('vNome').value.trim(); if (!nome) return; registra({ k: 'diz', voce: caso(6), tipo: $('vTipo').value, genere: $('vGen').value, nome, varianti: $('vVar').value.split(',').map(s => s.trim()).filter(Boolean) }); $('vNome').value = $('vVar').value = ''; disegnaDiz(); };
$('elimina').onclick = () => $('dEli').showModal(); $('eliNo').onclick = () => $('dEli').close(); $('eliSi').onclick = () => { registra({ k: 'chatvia', chat }); chat = null; $('dEli').close(); disegna(); };
document.addEventListener('visibilitychange', () => { if (document.hidden) { nascosto = Date.now(); return; } if (!base) return; if (Date.now() - nascosto > 600000) blocca(); else sincronizza(); });
setInterval(() => { if (base && !document.hidden && !occupato && !$('dlg').open) sincronizza(); }, 90000);
esiste = !!leggi(); modoPorta();
if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
navigator.storage?.persist?.();
}
