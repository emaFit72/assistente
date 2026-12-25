// Filtro di pseudonimizzazione: riconosce, maschera, ripristina, controlla. Nessuna rete.
const Filtro = (() => {
  const I = '(?<![\\p{L}\\p{N}_])', F = '(?![\\p{L}\\p{N}_])';
  const re = (s, f = 'giu') => new RegExp(s, f);
  const SEGNA = /\[\s*(\p{L}+(?:_\p{L}+)*)_(\d+)((?:_[A-Z])*)\s*\]/giu;
  const set = s => new Set(s.trim().split(/\s+/));

  const DONNE = set(`ada adele adriana agata agnese alba alessandra alessia alice allegra amalia ambra anastasia angela angelica anita anna annalisa annamaria antonella antonia arianna asia aurora azzurra barbara beatrice benedetta bianca bruna camilla carla carlotta carmela carmen carola carolina caterina cecilia celeste chiara cinzia clara claudia concetta costanza cristina daniela daria debora deborah denise diana diletta donatella doriana edda elena eleonora elettra elisa elisabetta eloisa emanuela emilia emma enrica erica erika ester eugenia eva evelina fabiana fabiola federica fernanda fiorella flavia flora francesca franca gabriella gaia gemma ghita giada gilda ginevra gioia giorgia giovanna giulia giuliana giuseppina gloria grazia graziella greta ida ilaria ilenia immacolata ines irene iris irma isabella ivana jessica jolanda katia lara laura lavinia lea letizia lia licia lidia liliana linda lisa livia loredana lorena lorella lorenza luana lucia luciana lucrezia ludovica luisa maddalena manuela mara marcella margherita maria marianna mariella marika marilena marina marisa marta martina matilde maura melissa michela milena mirella miriam monica morena nadia natalia nicole nicoletta nina noemi norma olga olimpia ombretta ornella pamela paola patrizia piera pina raffaella rebecca regina renata rita roberta romina rosa rosalia rosanna rosaria rossana rossella sabina sabrina samantha sandra sara serena silvana silvia simona sofia sonia stefania stella susanna tamara tania tatiana tecla teresa tiziana valentina valeria vanessa vera veronica viola virginia vittoria viviana aleksandra fatima svetlana`);
  const UOMINI = set(`achille adamo adriano agostino alberto aldo alessandro alessio alex alfio alfonso alfredo amedeo andrea angelo antonino antonio armando arnaldo arturo attilio augusto aurelio bartolomeo battista benedetto bernardo biagio bruno carlo carmelo carmine cesare christian ciro claudio corrado cosimo cristian cristiano damiano daniele danilo dante dario davide diego dino domenico donato edoardo elia elio emanuele emiliano emilio enea ennio enrico enzo ermanno ernesto ettore eugenio ezio fabio fabrizio fausto federico felice ferdinando fernando filippo flavio francesco franco fulvio gabriele gaetano gaspare gennaro gerardo germano giacomo giampaolo giampiero giancarlo gianfranco gianluca gianluigi gianmarco gianni gianpaolo gino giordano giorgio giovanni girolamo giuliano giulio giuseppe graziano guglielmo guido ignazio igor ilario ivan ivano ivo jacopo kevin lapo leandro leo leonardo leone livio lorenzo loris luca luciano lucio ludovico luigi manuel manuele marcello marco mariano mario martino marzio massimiliano massimo matteo mattia maurizio mauro michele mirco mirko nando natale nazario nello nicola nicolas nicolò nino omar oreste orlando oscar osvaldo ottavio paolo pasquale patrizio piero pierluigi pietro pino raffaele raimondo raul remo renato renzo riccardo rinaldo roberto rocco rodolfo romano romeo romolo ruggero salvatore samuel samuele sandro santo saverio sebastiano sergio settimio silvano silvio simone stefano tancredi teodoro thomas tiziano tobia tommaso tullio ubaldo ugo umberto valentino valerio vasco vincenzo virgilio vito vittorio walter william yuri zeno mohamed ahmed`);
  // Nomi che sono anche parole comuni: in minuscolo si segnalano soltanto.
  const AMBIGUI = set(`alba allegra ambra angelo aurora azzurra bianca bruna bruno celeste chiara clara costanza dante diana donato felice fausto flora franca franco gemma germano gioia giordano gloria grazia iris italia leone letizia marina margherita massimo natale norma pina pino regina rosa romano santo serena stella vera vittoria viola augusto benedetto benedetta barbara cesare christian santo sandro romeo martino`);
  const CITTA = set(`agrigento alessandria ancona aosta arezzo ascoli asti avellino bari barletta belluno benevento bergamo biella bologna bolzano brescia brindisi cagliari caltanissetta campobasso caserta catania catanzaro chieti como cosenza cremona crotone cuneo enna fermo ferrara firenze foggia forlì frosinone genova gorizia grosseto imperia isernia lecce lecco livorno lodi lucca macerata mantova matera messina milano modena monza napoli novara nuoro oristano padova palermo parma pavia perugia pesaro pescara piacenza pisa pistoia pordenone potenza prato ragusa ravenna rieti rimini roma rovigo salerno sassari savona siena siracusa sondrio taranto teramo terni torino trapani trento treviso trieste udine varese venezia verbania vercelli verona vicenza viterbo`);
  const CITTA_AMBIGUE = set('como fermo prato potenza lecco enna asti');
  const COMUNI = set(`il lo la i gli le un uno una e o ma se che chi cosa come quando quanto quanti quanta quante dove perché quale quali non mi ti ci vi si ho hai ha abbiamo hanno sono sei è siamo era vorrei puoi puoi devo deve dobbiamo voglio vuole grazie ciao buongiorno buonasera salve gentile caro cara spett domani oggi ieri stasera stamattina adesso ora poi quindi inoltre però anche infine lunedì martedì mercoledì giovedì venerdì sabato domenica gennaio febbraio marzo aprile maggio giugno luglio agosto settembre ottobre novembre dicembre natale pasqua ferragosto capodanno italia italiano italiana inglese francese tedesco spagnolo europa internet google gmail drive gemini claude windows android linux ollama proxmox docker python excel word whatsapp raid http https html iban cf iva pdf usb wifi gps sms ai ia ok tv pc cpu gpu ram ssd signor signora signorina sig dott dottor dottoressa avv avvocato ing ingegner prof professor professoressa geometra mia mio tua tuo sua suo chiama chiamo chiamami scrivi scrivo manda mandami rispondi telefona prepara ricordami ricorda chiedi dimmi aiutami fammi traduci riassumi spiegami consigliami controlla passa ordina quella quello questa questo lavora arriva viene vuole dice parte abita sta era aveva sarà può pensa fa va per con del della dello dei delle dal dalla nel nella sul sulla alla allo alle agli che anni mentre dopo prima sempre mai richiami lunga corta`);
  const VERBI = 'ha|è|e|mi|ti|ci|vi|si|non|vuole|chiede|dice|deve|può|arriva|viene|parte|sta|era|aveva|sarà|lavora|abita|pensa|scrive|chiama|compie';

  const MESE = '(?:gen(?:naio)?|feb(?:braio)?|mar(?:zo)?|apr(?:ile)?|mag(?:gio)?|giu(?:gno)?|lug(?:lio)?|ago(?:sto)?|set(?:t(?:embre)?)?|ott(?:obre)?|nov(?:embre)?|dic(?:embre)?)';
  const DATA = `(?:\\d{1,2}\\s?[./-]\\s?\\d{1,2}\\s?[./-]\\s?(?:\\d{4}|\\d{2})|\\d{4}-\\d{2}-\\d{2}|\\d{1,2}[°º]?\\s+${MESE}\\.?(?:\\s+(?:del\\s+)?'?(?:\\d{4}|\\d{2}))?|(?:19|20)\\d{2}|'\\d{2})`;
  const D = '[0-9LMNPQRSTUV]', NODATA = '(?!\\d{2}[./-]\\d{2}[./-]\\d{4}(?!\\d))';
  const REGOLE = [
    ['EMAIL', `[\\p{L}\\p{N}_.+-]+\\s?@\\s?[\\p{L}\\p{N}-]+(?:\\.[\\p{L}\\p{N}-]+)+`],
    ['URL', `${I}(?:https?://|www\\.)\\S+[^\\s.,;:!?)]`],
    ['CODICE_FISCALE', `${I}[A-Z]{6}${D}{2}[ABCDEHLMPRST]${D}{2}[A-Z]${D}{3}[A-Z]${F}`],
    ['IBAN', `${I}IT\\s?\\d{2}\\s?[A-Z](?:\\s?[0-9A-Z]){22}${F}`],
    ['IBAN', `${I}(?!IT)[A-Z]{2}\\d{2}(?:\\s?[0-9A-Z]{4}){3,7}(?:\\s?[0-9A-Z]{1,3})?${F}`],
    ['DATA_NASCITA', `${I}(?:nat[oaie]|nascita|nacque|classe|compleanno|compi(?:e|o|rà|rò|uto))${F}[^\\n;]{0,60}?(?<![\\p{L}\\p{N}/])(?<dato>${DATA})(?![\\p{L}\\p{N}/])`],
    ['CARTA', `${I}(?:\\d[ -]?){12,18}\\d${F}`],
    ['PARTITA_IVA', `${I}(?:IT)?\\d{11}${F}`],
    ['TELEFONO', `(?<![\\p{L}\\p{N}])(?:\\+|00)39[\\s./-]?\\d(?:[\\s./-]?\\d){7,10}${F}`],
    ['TELEFONO', `(?<![\\p{L}\\p{N}])${NODATA}3[\\s./-]?\\d[\\s./-]?\\d(?:[\\s./-]?\\d){6,7}${F}`],
    ['TELEFONO', `(?<![\\p{L}\\p{N}])${NODATA}0\\d{1,3}(?:[\\s./-]?\\d){6,8}${F}`],
    ['TARGA', `${I}[A-HJ-NPR-TV-Z]{2}\\s?\\d{3}\\s?[A-HJ-NPR-TV-Z]{2}${F}`],
    ['INDIRIZZO', `${I}(?:via|viale|v\\.le|piazza|p\\.?zza|piazzale|corso|c\\.so|largo|vicolo|strada|lungomare|contrada)\\s+(?:[\\p{L}\\p{N}'.]+\\s+){0,4}?[\\p{L}\\p{N}'.]+,?\\s*(?:n\\.?\\s*|civico\\s+)?\\d+(?:\\s?/?\\s?[a-z]${F})?(?:,?\\s*\\d{5}${F})?`],
    ['LUOGO', `${I}(?:nat[oaie]|abit[oai]|viv[oei]|resident[ei]|domiciliat[oa])\\s+(?:a|ad|in)\\s+(?<dato>\\p{L}[\\p{L}'-]{2,})`],
  ].map(([t, s]) => [t, re(s, 'giud')]);
  const PARTICELLA = "(?:de|di|da|del|della|dello|lo|la|li|el|al|van|von|d'|dell')";
  const COGNOME = re(`^\\s+(?:${PARTICELLA}\\s*)?\\p{Lu}[\\p{L}'’-]+(?:\\s+\\p{Lu}[\\p{L}'’-]+)?`.replace('(?:de', '(?:[Dd]e').replace('|di|da|', '|[Dd]i|[Dd]a|').replace('|del|della|dello|lo|la|li|el|al|', '|[Dd]el|[Dd]ella|[Dd]ello|[Ll]o|[Ll]a|[Ll]i|[Ee]l|[Aa]l|').replace("|d'|", "|[Dd]['’]|"), 'u');
  const TITOLO = re(`${I}(?:signor[ea]?|sig\\.?(?:ra)?|dott?\\.?(?:or|oressa|ssa)?|avv\\.?(?:ocato|ocata)?|ing\\.?(?:egner)?|prof\\.?(?:essor|essoressa|ssa)?|geometra|si chiama|mi chiamo|mi)\\s+(?<dato>\\p{L}[\\p{L}'’-]+)`, 'giud');

  const luhn = s => [...s.replace(/\D/g, '')].reverse().reduce((a, c, i) => a + (i % 2 ? (c * 2 > 9 ? c * 2 - 9 : c * 2) : +c), 0) % 10 === 0;
  const esc = s => s.replace(/[\\^$.*+?()[\]{}|/]/g, '\\$&');
  const forma = s => re(I + s.trim().split(/\s+/).map(esc).join('\\s+') + F);
  const piatto = s => s.toLowerCase().normalize('NFKD').replace(/\p{M}/gu, '');
  function vicine(a, b) { // al massimo un refuso (lettera cambiata, tolta, aggiunta o scambiata)
    if (a === b) return true;
    if (Math.abs(a.length - b.length) > 1) return false;
    let i = 0; while (i < a.length && a[i] === b[i]) i++;
    const x = a.slice(i), y = b.slice(i);
    return x.slice(1) === y.slice(1) || x.slice(1) === y || x === y.slice(1) ||
      (x[0] === y[1] && x[1] === y[0] && x.slice(2) === y.slice(2));
  }

  /** diz: [{id,tipo,nome,varianti,genere}] · noti: [[valore,tipo]] già mascherati in questa chat · lasciate: Set di parole */
  function trova(testo, diz = [], noti = [], lasciate = new Set()) {
    const scelti = [];
    const metti = (a, b, tipo, voce) => {
      let pezzi = [[a, b]];
      for (const s of scelti) pezzi = pezzi.flatMap(([x, y]) => [[x, Math.min(y, s.a)], [Math.max(x, s.b), y]].filter(p => p[0] < p[1]));
      for (let [x, y] of pezzi) {
        while (x < y && !/[\p{L}\p{N}+]/u.test(testo[x])) x++;
        while (y > x && !/[\p{L}\p{N}]/u.test(testo[y - 1])) y--;
        if (y - x >= 2) scelti.push({ a: x, b: y, tipo, voce });
      }
    };
    const regole = tipi => { for (const [t, r] of REGOLE) if (tipi.includes(t)) for (const m of testo.matchAll(r)) {
      if (t === 'CARTA' && !luhn(m[0])) continue;
      let [a, b] = m.indices.groups?.dato || m.indices[0];
      if (t === 'LUOGO') { if (COMUNI.has(testo.slice(a, b).toLowerCase())) continue; b += testo.slice(b).match(/^(?:\s+\p{Lu}[\p{L}'’-]+)*/u)[0].length; }
      metti(a, b, t);
    } };
    regole(['EMAIL', 'URL']);
    const forme = diz.flatMap(v => [v.nome, ...(v.varianti || [])].filter(Boolean).map(f => [f, v])).sort((p, q) => q[0].length - p[0].length);
    for (const [f, v] of forme) for (const m of testo.matchAll(forma(f))) metti(m.index, m.index + m[0].length, v.tipo, v);
    const lunghe = forme.flatMap(([f, v]) => f.split(/\s+/).filter(p => p.length >= 7).map(p => [piatto(p), v]));
    for (const m of testo.matchAll(/\p{L}{6,}/gu)) { const e = lunghe.find(([p]) => vicine(p, piatto(m[0]))); if (e) metti(m.index, m.index + m[0].length, e[1].tipo, e[1]); }
    for (const [v, t] of [...noti].sort((p, q) => q[0].length - p[0].length)) for (const m of testo.matchAll(forma(v))) metti(m.index, m.index + m[0].length, t);
    regole(['CODICE_FISCALE', 'IBAN', 'DATA_NASCITA', 'CARTA', 'PARTITA_IVA', 'TELEFONO', 'TARGA', 'INDIRIZZO', 'LUOGO']);

    const dubbi = [], coperto = (a, b) => scelti.some(s => a < s.b && b > s.a);
    const dubbio = (a, b) => { if (!coperto(a, b) && !lasciate.has(testo.slice(a, b).toLowerCase()) && !dubbi.some(d => a < d.b && b > d.a)) dubbi.push({ a, b }); };
    for (const m of testo.matchAll(/\p{L}[\p{L}'’]*/gu)) {
      const w = m[0].toLowerCase(), a = m.index, b = a + w.length, maiusc = /^\p{Lu}/u.test(m[0]);
      if (coperto(a, b) || lasciate.has(w)) continue;
      if (DONNE.has(w) || UOMINI.has(w)) {
        const poi = testo.slice(b).match(/^\s+(\p{L}{4,})/u);
        const cognome = poi && !COMUNI.has(poi[1].toLowerCase()) ? poi[0].length : 0;
        if (!maiusc && AMBIGUI.has(w)) { dubbio(a, b + cognome); continue; }
        const c = maiusc && testo.slice(b).match(COGNOME);
        const urlato = m[0].length > 2 && m[0] === m[0].toUpperCase() && testo.slice(0, a).match(/\p{Lu}{3,}\s+$/u); // "ROSSI MARIO"
        metti(a - (urlato && !COMUNI.has(urlato[0].trim().toLowerCase()) ? urlato[0].length : 0), b + (c ? c[0].length : 0), 'PERSONA');
        if (!c && !maiusc && cognome) dubbio(b + poi[0].length - poi[1].length, b + poi[0].length); // "marta bellandi"
      } else if (CITTA.has(w) && (maiusc || !CITTA_AMBIGUE.has(w))) metti(a, b, 'LUOGO');
    }
    for (const m of testo.matchAll(TITOLO)) {
      const [a, b] = m.indices.groups.dato, w = testo.slice(a, b);
      if (/^\p{Lu}/u.test(w) && !COMUNI.has(w.toLowerCase())) dubbio(a, b);
      else if (!/^mi\s/i.test(m[0]) && !COMUNI.has(w.toLowerCase())) dubbio(a, b);
    }
    for (const m of testo.matchAll(/\p{Lu}[\p{L}'’]+/gu)) { // maiuscole che il filtro non sa spiegare
      const a = m.index, b = a + m[0].length, prima = testo.slice(0, a), inizio = /(^|[.!?:\n]["«“]?)\s*$/.test(prima);
      if (/[\p{L}\p{N}]$/u.test(prima) || COMUNI.has(m[0].toLowerCase())) continue;
      if (!inizio || re(`^\\s+(?:${VERBI}|\\p{Lu}\\p{Ll}+)${F}`, 'u').test(testo.slice(b))) dubbio(a, b);
    }
    const tutto = scelti.filter(s => !lasciate.has(testo.slice(s.a, s.b).toLowerCase()) || !['PERSONA', 'LUOGO'].includes(s.tipo) || s.voce);
    return { dati: tutto.sort((p, q) => p.a - q.a), dubbi: dubbi.filter(d => !tutto.some(s => d.a < s.b && d.b > s.a)).sort((p, q) => p.a - q.a) };
  }

  const genere = (v, voce) => { if (voce) return voce.genere || ''; const n = v.split(/\s/)[0].toLowerCase(); return DONNE.has(n) ? 'F' : UOMINI.has(n) ? 'M' : ''; };

  /** Aggiunge alla mappa i nuovi segnaposto e restituisce il testo a pezzi. */
  function maschera(testo, dati, mappa) {
    if (testo.search(SEGNA) >= 0) throw new Error('il testo contiene già qualcosa che somiglia a un segnaposto');
    const pezzi = []; let pos = 0;
    for (const s of dati) {
      const v = testo.slice(s.a, s.b);
      let nome = Object.keys(mappa).find(k => mappa[k] === v);
      if (!nome) {
        // Stessa entità scritta in un altro modo: stesso numero, lettera finale diversa.
        const nomi = s.voce ? [s.voce.nome, ...(s.voce.varianti || [])].map(piatto) : [piatto(v)];
        const parente = Object.keys(mappa).find(k => k.startsWith(`[${s.tipo}_`) && nomi.includes(piatto(mappa[k])));
        const numeri = Object.keys(mappa).filter(k => k.replace(/_\d+.*$/, '') === `[${s.tipo}`).map(k => +k.match(/_(\d+)/)[1]);
        if (parente) {
          const base = parente.match(/^\[(.+_\d+(?:_[MF](?![A-Z]))?)/)[1];
          const lettera = [...'BCDEGHIJKLNOPQRSTUVWXYZ'].find(l => !mappa[`[${base}_${l}]`]);
          if (!lettera) throw new Error('troppe varianti dello stesso nome');
          nome = `[${base}_${lettera}]`;
        } else {
          const g = s.tipo === 'PERSONA' ? genere(v, s.voce) : '';
          nome = `[${s.tipo}_${Math.max(0, ...numeri) + 1}${g ? '_' + g : ''}]`;
        }
        mappa[nome] = v;
      }
      pezzi.push({ t: testo.slice(pos, s.a) }, { t: nome, v, a: s.a, b: s.b, voce: !!s.voce }); pos = s.b;
    }
    pezzi.push({ t: testo.slice(pos) });
    return { pulito: pezzi.map(p => p.t).join(''), pezzi: pezzi.filter(p => p.t) };
  }

  function ripristina(testo, mappa) {
    const ignoti = [];
    return { testo: testo.replace(SEGNA, (m, t, n, x) => { const k = `[${t}_${n}${x}]`.toUpperCase(); if (k in mappa) return mappa[k]; ignoti.push(m); return m; }), ignoti };
  }

  const SANITARI = /\b(cartella clinica|referto|anamnesi|diagnosi|paziente|ricover\w+|terapia|prognosi|patologi\w+|tessera sanitaria|dimission\w+ ospedalier\w+)\b/;
  const CH = '\\b(?:password|passwd|pwd|passphrase|pin|puk|otp|cvv|cvc|api[ _-]?key|chiave api|token|secret|codice di sicurezza)\\b';
  const CREDENZIALI = new RegExp(`${CH}[^\\n.;?]{0,40}?(?:\\sè\\s|\\se'\\s|[:=])\\s*\\S+|${CH}\\s+(?=\\S*\\d)\\S{4,}|\\b(?:sk-|ghp_|aiza|aq\\.)[\\w-]{16,}|-----begin [a-z ]*private key`, 'i');

  /** Secondo controllo, indipendente. Restituisce i motivi del blocco (vuoto = pulito). */
  function controlla(testo, diz, mappa) {
    const nudo = piatto(testo.replace(SEGNA, ' ¤ ')), motivi = [];
    const contiene = v => { const p = piatto(v).match(/[\p{L}\p{N}]+/gu); return p && re(I + p.join('[^\\p{L}\\p{N}]*') + F, 'u').test(nudo); };
    if (CREDENZIALI.test(testo)) motivi.push('password, PIN o chiave di accesso');
    if (SANITARI.test(nudo)) motivi.push('contenuto sanitario: resta sui tuoi dispositivi');
    if (diz.some(v => [v.nome, ...(v.varianti || [])].filter(Boolean).some(contiene))) motivi.push('voce del dizionario');
    if (Object.values(mappa).some(contiene)) motivi.push('un dato mascherato in un altro punto');
    if (/\b(nat[oaie]|nascita)\b[^\n;]{0,60}?\d{1,4}\s?[./-]\s?\d{1,2}\s?[./-]\s?\d{2}/.test(nudo)) motivi.push('possibile data di nascita');
    if (nudo.includes('@')) motivi.push('possibile email');
    if (/\d(?:[ ./-]?\d){8,}/.test(nudo)) motivi.push('sequenza lunga di cifre');
    if (/\b(?=\w*\d)[a-z]{6}\w{10}\b/.test(nudo)) motivi.push('possibile codice fiscale');
    if (/\b[a-z]{2}\d{2} ?[a-z0-9]{4} ?[a-z0-9]{4}/.test(nudo)) motivi.push('possibile IBAN');
    return motivi;
  }
  return { trova, maschera, ripristina, controlla, piatto };
})();
if (typeof module !== 'undefined') module.exports = Filtro;
