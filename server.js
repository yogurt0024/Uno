'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { URL } = require('url');

const PORT = Number(process.env.PORT) || 3000;
const PUBLIC_DIR = path.join(__dirname, 'public');
const rooms = new Map();
const ROOM_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const ROOM_TTL_MS = 30 * 60 * 1000;

const cards = [
  ['PIZZA', ['mozzarella', 'pomodoro', 'forno', 'margherita', 'mangiare']],
  ['TELEFONO', ['chiamare', 'messaggio', 'cellulare', 'numero', 'schermo']],
  ['SCUOLA', ['professore', 'classe', 'studiare', 'lezione', 'studenti']],
  ['MARE', ['spiaggia', 'acqua', 'onde', 'estate', 'nuotare']],
  ['GATTO', ['miao', 'felino', 'baffi', 'cane', 'animale']],
  ['COMPLEANNO', ['torta', 'candeline', 'regalo', 'anni', 'festa']],
  ['CALCIO', ['pallone', 'gol', 'porta', 'squadra', 'partita']],
  ['NETFLIX', ['serie', 'film', 'streaming', 'televisione', 'abbonamento']],
  ['VACANZA', ['viaggio', 'estate', 'hotel', 'partire', 'relax']],
  ['GELATO', ['freddo', 'cono', 'gusto', 'estate', 'crema']],
  ['SPECCHIO', ['riflesso', 'vetro', 'immagine', 'guardare', 'bagno']],
  ['OMBRELLO', ['pioggia', 'aprire', 'bagnarsi', 'acqua', 'temporale']],
  ['DENTISTA', ['denti', 'carie', 'dolore', 'trapano', 'studio']],
  ['AEREO', ['volare', 'pilota', 'aeroporto', 'ali', 'viaggio']],
  ['FANTASMA', ['paura', 'spirito', 'morto', 'invisibile', 'casa']],
  ['CIOCCOLATO', ['cacao', 'dolce', 'tavoletta', 'latte', 'fondente']],
  ['DISCOTECA', ['ballare', 'musica', 'notte', 'DJ', 'locale']],
  ['MATRIMONIO', ['sposa', 'sposo', 'anello', 'cerimonia', 'amore']],
  ['OSPEDALE', ['medico', 'malato', 'infermiere', 'cura', 'ambulanza']],
  ['TIKTOK', ['video', 'social', 'telefono', 'balletto', 'app']],
  ['FOTOGRAFIA', ['macchina', 'immagine', 'scattare', 'foto', 'obiettivo']],
  ['TRUCCO', ['viso', 'rossetto', 'mascara', 'make-up', 'cosmetici']],
  ['PALESTRA', ['allenamento', 'pesi', 'muscoli', 'esercizio', 'fitness']],
  ['NATALE', ['regali', 'albero', 'dicembre', 'Babbo Natale', 'festa']],
  ['PRINCIPESSA', ['castello', 'corona', 'regina', 'fiaba', 're']],
  ['ZANZARA', ['insetto', 'puntura', 'sangue', 'estate', 'prurito']],
  ['CAFFÈ', ['bere', 'tazzina', 'espresso', 'mattina', 'bar']],
  ['CHAT', ['messaggio', 'scrivere', 'online', 'conversazione', 'telefono']],
  ['CINEMA', ['film', 'schermo', 'popcorn', 'sala', 'biglietto']],
  ['UNICORNO', ['cavallo', 'corno', 'magico', 'arcobaleno', 'fantasia']],
  ['POLIZIA', ['agente', 'arrestare', 'sirena', 'divisa', 'legge']],
  ['CUORE', ['amore', 'organo', 'battito', 'rosso', 'sangue']],
  ['LUNA', ['notte', 'cielo', 'satellite', 'spazio', 'piena']],
  ['BACIO', ['labbra', 'amore', 'bocca', 'romantico', 'dare']],
  ['SEGRETO', ['dire', 'nascondere', 'confidare', 'sapere', 'rivelare']],
  ['SVEGLIA', ['mattina', 'suonare', 'orologio', 'dormire', 'alzarsi']],
  ['MONTAGNE RUSSE', ['lunapark', 'veloce', 'paura', 'giostra', 'binari']],
  ['INSTAGRAM', ['foto', 'social', 'storia', 'post', 'follower']],
  ['HAMBURGER', ['panino', 'carne', 'fast food', 'patatine', 'mangiare']],
  ['VAMPIRO', ['sangue', 'denti', 'notte', 'Dracula', 'mordere']],
  ['TATUAGGIO', ['pelle', 'inchiostro', 'ago', 'disegno', 'permanente']],
  ['TEMPORALE', ['pioggia', 'fulmine', 'tuono', 'nuvole', 'vento']],
  ['ASCENSORE', ['salire', 'piano', 'porta', 'palazzo', 'pulsante']],
  ['PARIGI', ['Francia', 'Torre Eiffel', 'capitale', 'città', 'Senna']],
  ['YOUTUBE', ['video', 'canale', 'iscritti', 'internet', 'creator']],
  ['SOGNO', ['dormire', 'notte', 'immaginare', 'incubo', 'sveglia']],
  ['REGALO', ['compleanno', 'pacchetto', 'sorpresa', 'dare', 'ricevere']],
  ['DRAGO', ['fuoco', 'ali', 'fantasia', 'mostro', 'volare']],
  ['WHATSAPP', ['messaggio', 'chat', 'telefono', 'verde', 'gruppo']],
  ['PATATINE', ['fritte', 'sale', 'mangiare', 'patata', 'croccanti']],
  ['PISCINA', ['acqua', 'nuotare', 'costume', 'tuffo', 'cloro']],
  ['CANE', ['abbaiare', 'animale', 'gatto', 'guinzaglio', 'cucciolo']],
  ['COMPUTER', ['tastiera', 'mouse', 'schermo', 'internet', 'portatile']],
  ['CUCINA', ['forno', 'mangiare', 'pentola', 'cibo', 'cucinare']],
  ['NEVE', ['freddo', 'bianco', 'inverno', 'sci', 'fiocco']],
  ['SOLE', ['caldo', 'estate', 'cielo', 'luce', 'giorno']],
  ['PIOGGIA', ['acqua', 'ombrello', 'nuvole', 'bagnato', 'temporale']],
  ['LIBRO', ['leggere', 'pagine', 'scrittore', 'storia', 'copertina']],
  ['MUSICA', ['canzone', 'ascoltare', 'cantante', 'suono', 'cuffie']],
  ['CHITARRA', ['corde', 'suonare', 'musica', 'strumento', 'plettro']],
  ['DOTTORE', ['medico', 'malato', 'ospedale', 'cura', 'visita']],
  ['TRENO', ['binari', 'stazione', 'viaggio', 'vagone', 'biglietto']],
  ['AUTOMOBILE', ['guidare', 'ruote', 'motore', 'strada', 'patente']],
  ['MOTO', ['due ruote', 'casco', 'motore', 'veloce', 'guidare']],
  ['BICICLETTA', ['pedali', 'ruote', 'casco', 'andare', 'catena']],
  ['FORMAGGIO', ['latte', 'mangiare', 'parmigiano', 'fetta', 'odore']],
  ['PANINO', ['pane', 'ripieno', 'mangiare', 'prosciutto', 'bar']],
  ['FRIGORIFERO', ['freddo', 'cucina', 'cibo', 'elettrodomestico', 'ghiaccio']],
  ['LAVATRICE', ['vestiti', 'lavare', 'detersivo', 'cestello', 'acqua']],
  ['DIVANO', ['sedersi', 'salotto', 'televisione', 'cuscino', 'casa']],
  ['LETTO', ['dormire', 'camera', 'cuscino', 'materasso', 'notte']],
  ['PORTA', ['aprire', 'chiudere', 'maniglia', 'casa', 'chiave']],
  ['FINESTRA', ['vetro', 'aprire', 'casa', 'luce', 'tenda']],
  ['OROLOGIO', ['tempo', 'ore', 'minuti', 'polso', 'lancette']],
  ['BORSA', ['portare', 'donna', 'oggetti', 'tracolla', 'zaino']],
  ['SCARPE', ['piedi', 'camminare', 'indossare', 'lacci', 'suola']],
  ['GIACCA', ['indossare', 'freddo', 'maniche', 'vestito', 'cappotto']],
  ['CAPPELLO', ['testa', 'indossare', 'sole', 'berretto', 'visiera']],
  ['ANELLO', ['dito', 'gioiello', 'matrimonio', 'oro', 'indossare']],
  ['COLLANA', ['collo', 'gioiello', 'indossare', 'oro', 'pendente']],
  ['PROFUMO', ['odore', 'spruzzare', 'bottiglia', 'fragranza', 'pelle']],
  ['CANDELA', ['fuoco', 'luce', 'cera', 'accendere', 'profumo']],
  ['TORTA', ['dolce', 'compleanno', 'candeline', 'forno', 'fetta']],
  ['BISCOTTO', ['dolce', 'mangiare', 'forno', 'cioccolato', 'croccante']],
  ['PALLONCINO', ['aria', 'festa', 'gonfiare', 'volare', 'scoppiare']],
  ['ARCOBALENO', ['colori', 'cielo', 'pioggia', 'sole', 'sette']],
  ['FIORE', ['petali', 'profumo', 'pianta', 'rosa', 'giardino']],
  ['ALBERO', ['foglie', 'tronco', 'rami', 'bosco', 'pianta']],
  ['MONTAGNA', ['alta', 'neve', 'scalare', 'vetta', 'roccia']],
  ['DESERTO', ['sabbia', 'caldo', 'cammello', 'dune', 'acqua']],
  ['ISOLA', ['mare', 'spiaggia', 'terra', 'oceano', 'vacanza']],
  ['CASTELLO', ['re', 'regina', 'torre', 'medioevo', 'principessa']],
  ['PIRATA', ['nave', 'tesoro', 'mare', 'benda', 'capitano']],
  ['ROBOT', ['macchina', 'metallo', 'tecnologia', 'umano', 'automatico']],
  ['ALIENO', ['spazio', 'pianeta', 'UFO', 'extraterrestre', 'marziano']],
  ['ASTRONAUTA', ['spazio', 'tuta', 'razzo', 'luna', 'NASA']],
  ['RAZZO', ['spazio', 'lanciare', 'astronauta', 'veloce', 'motore']],
  ['MAGIA', ['mago', 'incantesimo', 'bacchetta', 'fantasia', 'trucco']],
  ['STREGA', ['scopa', 'magia', 'incantesimo', 'cappello', 'pozione']],
  ['SUPEREROE', ['poteri', 'salvare', 'cattivo', 'mantello', 'Marvel']],
  ['ZOMBIE', ['morto', 'cervello', 'mostro', 'camminare', 'horror']],
  ['DINOSAURO', ['preistoria', 'rettile', 'fossile', 'gigante', 'estinto']],
  ['CANGURO', ['Australia', 'salta', 'marsupio', 'animale', 'cucciolo']],
  ['PINGUINO', ['ghiaccio', 'freddo', 'uccello', 'bianco', 'nero']],
  ['DELFINO', ['mare', 'nuotare', 'animale', 'intelligente', 'salto']],
  ['LEONE', ['re', 'savana', 'ruggire', 'criniera', 'animale']],
  ['ELEFANTE', ['proboscide', 'grande', 'Africa', 'zanne', 'animale']],
  ['SCIMMIA', ['banana', 'albero', 'animale', 'giungla', 'saltare']],
  ['SERPENTE', ['strisciare', 'veleno', 'rettile', 'morso', 'lungo']],
  ['RAGNO', ['otto', 'zampe', 'ragnatela', 'insetto', 'paura']],
  ['FARFALLA', ['ali', 'colorata', 'bruco', 'volare', 'insetto']],
  ['APE', ['miele', 'pungere', 'alveare', 'insetto', 'regina']],
  ['CAMMELLO', ['gobba', 'deserto', 'sabbia', 'animale', 'acqua']],
  ['SQUALO', ['mare', 'denti', 'pesce', 'pinna', 'pericoloso']],
  ['POLPO', ['tentacoli', 'mare', 'otto', 'inchiostro', 'animale']],
  ['TARTARUGA', ['guscio', 'lenta', 'animale', 'mare', 'rettile']],
  ['PAPERA', ['quack', 'acqua', 'uccello', 'becco', 'gialla']],
  ['GALLINA', ['uova', 'pollo', 'fattoria', 'becco', 'uccello']],
  ['MUCCA', ['latte', 'fattoria', 'muggire', 'corna', 'animale']],
  ['CAVALLO', ['cavalcare', 'criniera', 'stalla', 'galoppo', 'animale']],
  ['PECORA', ['lana', 'gregge', 'fattoria', 'bianca', 'animale']],
  ['MAIALE', ['rosa', 'fattoria', 'fango', 'animale', 'prosciutto']],
  ['CONIGLIO', ['carota', 'orecchie', 'saltare', 'animale', 'Pasqua']],
  ['LAMPADINA', ['luce', 'accendere', 'elettricità', 'vetro', 'lampada']],
  ['TELECOMANDO', ['televisione', 'canale', 'pulsante', 'batterie', 'divano']],
  ['CUFFIE', ['musica', 'orecchie', 'ascoltare', 'audio', 'filo']],
  ['MICROFONO', ['voce', 'cantare', 'parlare', 'audio', 'registrare']],
  ['TASTIERA', ['computer', 'tasti', 'scrivere', 'lettere', 'mouse']],
  ['STAMPANTE', ['carta', 'inchiostro', 'foglio', 'computer', 'stampare']],
  ['FOTOCAMERA', ['foto', 'obiettivo', 'scattare', 'immagine', 'flash']],
  ['BATTERIA', ['carica', 'energia', 'telefono', 'pila', 'elettricità']],
  ['INTERNET', ['rete', 'online', 'Wi-Fi', 'sito', 'connessione']],
  ['PASSWORD', ['accesso', 'segreta', 'account', 'login', 'codice']],
  ['VIDEOGIOCO', ['console', 'giocare', 'controller', 'PC', 'livello']],
  ['MINECRAFT', ['blocchi', 'creeper', 'costruire', 'Steve', 'piccone']],
  ['DISCORD', ['server', 'voce', 'chat', 'canale', 'amici']],
  ['EMOJI', ['faccina', 'messaggio', 'simbolo', 'telefono', 'espressione']],
  ['MEME', ['divertente', 'internet', 'immagine', 'virale', 'battuta']],
  ['SELFIE', ['foto', 'telefono', 'viso', 'scattare', 'camera']],
  ['INFLUENCER', ['social', 'follower', 'video', 'pubblicità', 'creator']],
  ['STREAMER', ['diretta', 'Twitch', 'videogioco', 'chat', 'live']],
  ['COMPITI', ['scuola', 'casa', 'studiare', 'professore', 'esercizi']],
  ['INTERROGAZIONE', ['professore', 'domande', 'scuola', 'voto', 'studiare']],
  ['ESAME', ['prova', 'studiare', 'voto', 'domande', 'superare']],
  ['VACANZE', ['estate', 'viaggio', 'scuola', 'relax', 'partire']],
  ['AUTOBUS', ['fermata', 'biglietto', 'trasporto', 'autista', 'passeggeri']],
  ['AEROPORTO', ['aereo', 'volo', 'bagaglio', 'partenza', 'terminal']],
  ['VALIGIA', ['viaggio', 'vestiti', 'bagaglio', 'partire', 'ruote']],
  ['HOTEL', ['camera', 'vacanza', 'reception', 'dormire', 'prenotazione']],
  ['RISTORANTE', ['mangiare', 'cameriere', 'menu', 'tavolo', 'conto']],
  ['CAMERIERE', ['ristorante', 'servire', 'tavolo', 'ordinazione', 'vassoio']],
  ['CUOCO', ['cucinare', 'ristorante', 'cibo', 'chef', 'forno']],
  ['POMPIERE', ['fuoco', 'incendio', 'caserma', 'acqua', 'soccorso']],
  ['AVVOCATO', ['legge', 'tribunale', 'cliente', 'processo', 'difendere']],
  ['GIUDICE', ['tribunale', 'legge', 'sentenza', 'processo', 'martello']],
  ['LADRO', ['rubare', 'polizia', 'furto', 'maschera', 'scappare']],
  ['DETECTIVE', ['indagine', 'mistero', 'polizia', 'prove', 'scoprire']],
  ['BARBIERE', ['capelli', 'tagliare', 'forbici', 'salone', 'rasoio']],
  ['PARRUCCHIERE', ['capelli', 'tagliare', 'salone', 'pettine', 'tinta']],
  ['INFERMIERE', ['ospedale', 'medico', 'paziente', 'cura', 'puntura']],
  ['FARMACIA', ['medicine', 'farmacista', 'ricetta', 'salute', 'comprare']],
  ['AMBULANZA', ['sirena', 'ospedale', 'emergenza', 'soccorso', 'medico']],
  ['FEBBRE', ['temperatura', 'malato', 'termometro', 'caldo', 'influenza']],
  ['STARNUTO', ['naso', 'raffreddore', 'allergia', 'fazzeletto', 'salute']],
  ['DORMIRE', ['letto', 'notte', 'sonno', 'occhi', 'sogno']],
  ['RIDERE', ['felice', 'battuta', 'divertente', 'sorriso', 'voce']],
  ['PIANGERE', ['lacrime', 'triste', 'occhi', 'emozione', 'singhiozzo']],
  ['CORRERE', ['veloce', 'gambe', 'sport', 'gara', 'fiato']],
  ['BALLARE', ['musica', 'movimento', 'discoteca', 'ritmo', 'corpo']],
  ['CANTARE', ['voce', 'musica', 'canzone', 'microfono', 'nota']],
  ['VIOLINO', ['corde', 'archetto', 'musica', 'strumento', 'suonare']],
  ['PIANOFORTE', ['tasti', 'musica', 'suonare', 'strumento', 'note']],
  ['TAMBURO', ['battere', 'musica', 'bacchette', 'ritmo', 'strumento']],
  ['CONCERTO', ['musica', 'cantante', 'palco', 'pubblico', 'biglietto']],
  ['TEATRO', ['spettacolo', 'attore', 'palco', 'pubblico', 'sipario']],
  ['ATTORE', ['film', 'recitare', 'cinema', 'personaggio', 'famoso']],
  ['REGISTA', ['film', 'cinema', 'dirigere', 'attori', 'scena']],
  ['OSCAR', ['premio', 'cinema', 'film', 'statuetta', 'attore']],
  ['GIORNALE', ['notizie', 'leggere', 'articolo', 'quotidiano', 'carta']],
  ['TELEGIORNALE', ['notizie', 'televisione', 'giornalista', 'sera', 'cronaca']],
  ['METEO', ['tempo', 'pioggia', 'sole', 'previsioni', 'temperatura']],
  ['ESTATE', ['caldo', 'mare', 'vacanza', 'sole', 'stagione']],
  ['INVERNO', ['freddo', 'neve', 'Natale', 'stagione', 'cappotto']],
  ['PRIMAVERA', ['fiori', 'stagione', 'caldo', 'marzo', 'allergia']],
  ['AUTUNNO', ['foglie', 'stagione', 'pioggia', 'ottobre', 'alberi']]
];

function sanitizeName(value) {
  return String(value || '')
    .replace(/[<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 20) || 'Giocatore';
}

function normalizeCode(value) {
  return String(value || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
}

function generateCode() {
  let code;
  do {
    code = '';
    for (let i = 0; i < 5; i += 1) {
      code += ROOM_ALPHABET[Math.floor(Math.random() * ROOM_ALPHABET.length)];
    }
  } while (rooms.has(code));
  return code;
}

function shuffle(values) {
  const result = [...values];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function freshDeck() {
  return shuffle(cards.map((_, index) => index));
}

function currentPlayer(room) {
  return room.players[room.turnIndex] || null;
}

function timeLeft(room) {
  if (room.state !== 'playing' || !room.deadline) return room.duration;
  return Math.max(0, Math.ceil((room.deadline - Date.now()) / 1000));
}

function publicState(room, viewerId) {
  const turnPlayer = currentPlayer(room);
  const viewer = room.players.find((player) => player.id === viewerId);
  const isDescriber = Boolean(turnPlayer && turnPlayer.id === viewerId);
  const currentCard = room.currentCardIndex === null ? null : cards[room.currentCardIndex];

  return {
    code: room.code,
    state: room.state,
    players: room.players.map(({ id, name, score, connected }) => ({ id, name, score, connected })),
    hostId: room.hostId,
    viewerId,
    viewerName: viewer?.name || '',
    turnPlayerId: turnPlayer?.id || null,
    turnPlayerName: turnPlayer?.name || '',
    isDescriber,
    duration: room.duration,
    targetScore: room.targetScore,
    timeLeft: timeLeft(room),
    turnNumber: room.turnNumber,
    message: room.message,
    card: room.state === 'playing' && isDescriber && currentCard
      ? { word: currentCard[0], forbidden: currentCard[1] }
      : null
  };
}

function writeSse(res, event, data) {
  res.write(`event: ${event}\n`);
  res.write(`data: ${JSON.stringify(data)}\n\n`);
}

function broadcast(room) {
  room.lastActivity = Date.now();
  for (const player of room.players) {
    if (!player.streams || player.streams.size === 0) continue;
    const state = publicState(room, player.id);
    for (const stream of player.streams) {
      try { writeSse(stream, 'state', state); } catch { /* connection cleanup happens on close */ }
    }
  }
}

function nextCard(room) {
  if (room.deckPosition >= room.deck.length) {
    room.deck = freshDeck();
    room.deckPosition = 0;
  }
  room.currentCardIndex = room.deck[room.deckPosition];
  room.deckPosition += 1;
}

function finishTurn(room, reason = 'Tempo terminato') {
  if (room.state !== 'playing') return;
  room.state = 'between';
  room.deadline = null;
  room.currentCardIndex = null;
  room.turnIndex = (room.turnIndex + 1) % room.players.length;
  room.turnNumber += 1;
  room.message = `${reason}. Ora tocca a ${currentPlayer(room)?.name || 'un giocatore'}.`;
  broadcast(room);
}

function finishMatch(room, winner) {
  room.state = 'finished';
  room.deadline = null;
  room.currentCardIndex = null;
  room.message = `${winner.name} ha vinto raggiungendo ${room.targetScore} punti!`;
  broadcast(room);
}

function json(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    'Cache-Control': 'no-store'
  });
  res.end(body);
}

function readJson(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 100_000) {
        reject(new Error('Richiesta troppo grande'));
        req.destroy();
      }
    });
    req.on('end', () => {
      try { resolve(raw ? JSON.parse(raw) : {}); }
      catch { reject(new Error('JSON non valido')); }
    });
    req.on('error', reject);
  });
}

function getMembership(body) {
  const code = normalizeCode(body?.code);
  const room = rooms.get(code);
  const player = room?.players.find((item) => item.id === body?.playerId);
  return { room, player };
}

function createRoom(nameValue) {
  const code = generateCode();
  const player = {
    id: crypto.randomUUID(),
    name: sanitizeName(nameValue),
    score: 0,
    connected: false,
    streams: new Set()
  };
  const room = {
    code,
    hostId: player.id,
    players: [player],
    state: 'lobby',
    turnIndex: 0,
    turnNumber: 1,
    duration: 60,
    targetScore: 10,
    deadline: null,
    currentCardIndex: null,
    deck: freshDeck(),
    deckPosition: 0,
    message: 'Stanza creata. Manda il codice alla tua amica.',
    lastActivity: Date.now()
  };
  rooms.set(code, room);
  return { room, player };
}

async function handleApi(req, res, pathname, url) {
  if (req.method === 'GET' && pathname === '/api/health') {
    return json(res, 200, { ok: true, rooms: rooms.size });
  }

  if (req.method === 'GET' && pathname === '/api/events') {
    const code = normalizeCode(url.searchParams.get('code'));
    const playerId = url.searchParams.get('playerId');
    const room = rooms.get(code);
    const player = room?.players.find((item) => item.id === playerId);
    if (!room || !player) return json(res, 404, { ok: false, error: 'Sessione non trovata.' });

    res.writeHead(200, {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      'Connection': 'keep-alive',
      'X-Accel-Buffering': 'no'
    });
    res.write(': connected\n\n');

    player.streams.add(res);
    player.connected = true;
    room.message = `${player.name} è online.`;
    writeSse(res, 'state', publicState(room, player.id));
    broadcast(room);

    const keepAlive = setInterval(() => {
      try { res.write(': keep-alive\n\n'); } catch { /* closed */ }
    }, 15_000);

    req.on('close', () => {
      clearInterval(keepAlive);
      player.streams.delete(res);
      player.connected = player.streams.size > 0;
      if (!player.connected) room.message = `${player.name} si è disconnessa.`;
      broadcast(room);
    });
    return;
  }

  if (req.method !== 'POST') return json(res, 405, { ok: false, error: 'Metodo non consentito.' });

  let body;
  try { body = await readJson(req); }
  catch (error) { return json(res, 400, { ok: false, error: error.message }); }

  if (pathname === '/api/create') {
    const { room, player } = createRoom(body.name);
    return json(res, 200, { ok: true, code: room.code, playerId: player.id, name: player.name });
  }

  if (pathname === '/api/join') {
    const code = normalizeCode(body.code);
    const room = rooms.get(code);
    if (!room) return json(res, 404, { ok: false, error: 'Stanza non trovata. Controlla il codice.' });
    if (room.players.length >= 2) return json(res, 409, { ok: false, error: 'Questa stanza è già piena.' });

    const player = {
      id: crypto.randomUUID(),
      name: sanitizeName(body.name),
      score: 0,
      connected: false,
      streams: new Set()
    };
    room.players.push(player);
    room.message = `${player.name} è entrata nella stanza.`;
    broadcast(room);
    return json(res, 200, { ok: true, code, playerId: player.id, name: player.name });
  }

  if (pathname === '/api/resume') {
    const { room, player } = getMembership(body);
    if (!room || !player) return json(res, 404, { ok: false, error: 'La sessione precedente non è più disponibile.' });
    player.name = sanitizeName(body.name || player.name);
    return json(res, 200, { ok: true, code: room.code, playerId: player.id, name: player.name });
  }

  if (pathname !== '/api/action') return json(res, 404, { ok: false, error: 'Endpoint non trovato.' });

  const { room, player } = getMembership(body);
  if (!room || !player) return json(res, 404, { ok: false, error: 'Non sei in una stanza.' });

  const action = body.action;

  if (action === 'updateSettings') {
    if (player.id !== room.hostId) return json(res, 403, { ok: false, error: 'Solo chi ha creato la stanza può cambiare le impostazioni.' });
    if (!['lobby', 'between'].includes(room.state)) return json(res, 409, { ok: false, error: 'Non puoi cambiare le impostazioni durante un turno.' });
    const duration = Number(body.duration);
    const targetScore = Number(body.targetScore);
    if ([30, 45, 60, 90].includes(duration)) room.duration = duration;
    if ([5, 10, 15, 20].includes(targetScore)) room.targetScore = targetScore;
    room.message = 'Impostazioni aggiornate.';
    broadcast(room);
    return json(res, 200, { ok: true });
  }

  if (action === 'startMatch') {
    if (player.id !== room.hostId) return json(res, 403, { ok: false, error: 'Solo chi ha creato la stanza può iniziare la partita.' });
    if (room.players.length !== 2 || room.players.some((item) => !item.connected)) {
      return json(res, 409, { ok: false, error: 'Servono due giocatori collegati.' });
    }
    for (const item of room.players) item.score = 0;
    room.state = 'between';
    room.turnIndex = Math.floor(Math.random() * room.players.length);
    room.turnNumber = 1;
    room.deck = freshDeck();
    room.deckPosition = 0;
    room.currentCardIndex = null;
    room.message = `Partita pronta. Inizia ${currentPlayer(room).name}.`;
    broadcast(room);
    return json(res, 200, { ok: true });
  }

  if (action === 'startTurn') {
    if (room.state !== 'between') return json(res, 409, { ok: false, error: 'Il turno non può iniziare ora.' });
    if (currentPlayer(room)?.id !== player.id) return json(res, 403, { ok: false, error: 'Deve iniziare il giocatore di turno.' });
    if (room.players.some((item) => !item.connected)) return json(res, 409, { ok: false, error: 'Aspetta che entrambi siano collegati.' });
    room.state = 'playing';
    room.deadline = Date.now() + room.duration * 1000;
    room.message = `${player.name} sta descrivendo.`;
    nextCard(room);
    broadcast(room);
    return json(res, 200, { ok: true });
  }

  if (action === 'cardAction') {
    if (room.state !== 'playing') return json(res, 409, { ok: false, error: 'Il turno non è attivo.' });
    const describer = currentPlayer(room);
    const cardAction = body.cardAction;
    if (!describer) return json(res, 409, { ok: false, error: 'Giocatore di turno non trovato.' });

    if (cardAction === 'correct') {
      describer.score += 1;
      room.message = `Indovinata! +1 punto a ${describer.name}.`;
    } else if (cardAction === 'taboo') {
      describer.score -= 1;
      room.message = `Taboo! −1 punto a ${describer.name}.`;
    } else if (cardAction === 'pass') {
      room.message = 'Carta passata.';
    } else {
      return json(res, 400, { ok: false, error: 'Azione non valida.' });
    }

    if (describer.score >= room.targetScore) {
      finishMatch(room, describer);
      return json(res, 200, { ok: true });
    }

    nextCard(room);
    broadcast(room);
    return json(res, 200, { ok: true });
  }

  if (action === 'endTurn') {
    if (room.state !== 'playing') return json(res, 409, { ok: false, error: 'Il turno non è attivo.' });
    if (currentPlayer(room)?.id !== player.id && player.id !== room.hostId) {
      return json(res, 403, { ok: false, error: 'Solo chi descrive o chi ospita può terminare il turno.' });
    }
    finishTurn(room, 'Turno chiuso');
    return json(res, 200, { ok: true });
  }

  if (action === 'restartMatch') {
    if (player.id !== room.hostId) return json(res, 403, { ok: false, error: 'Solo chi ha creato la stanza può ricominciare.' });
    for (const item of room.players) item.score = 0;
    room.state = 'lobby';
    room.turnIndex = 0;
    room.turnNumber = 1;
    room.deadline = null;
    room.currentCardIndex = null;
    room.deck = freshDeck();
    room.deckPosition = 0;
    room.message = 'Nuova partita pronta.';
    broadcast(room);
    return json(res, 200, { ok: true });
  }

  if (action === 'leaveRoom') {
    room.players = room.players.filter((item) => item.id !== player.id);
    for (const stream of player.streams) {
      try { stream.end(); } catch { /* ignore */ }
    }
    if (room.players.length === 0) {
      rooms.delete(room.code);
    } else {
      if (player.id === room.hostId) room.hostId = room.players[0].id;
      room.state = 'lobby';
      room.deadline = null;
      room.currentCardIndex = null;
      room.turnIndex = 0;
      room.message = 'L’altro giocatore ha lasciato la stanza.';
      broadcast(room);
    }
    return json(res, 200, { ok: true });
  }

  return json(res, 400, { ok: false, error: 'Azione sconosciuta.' });
}

const mimeTypes = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon'
};

function serveStatic(req, res, pathname) {
  const requested = pathname === '/' ? '/index.html' : pathname;
  const safePath = path.normalize(requested).replace(/^([.][.][/\\])+/, '');
  let filePath = path.join(PUBLIC_DIR, safePath);
  if (!filePath.startsWith(PUBLIC_DIR)) return json(res, 403, { ok: false, error: 'Percorso non valido.' });

  fs.stat(filePath, (error, stats) => {
    if (!error && stats.isFile()) {
      res.writeHead(200, {
        'Content-Type': mimeTypes[path.extname(filePath).toLowerCase()] || 'application/octet-stream',
        'Cache-Control': path.extname(filePath) === '.html' ? 'no-cache' : 'public, max-age=3600'
      });
      fs.createReadStream(filePath).pipe(res);
      return;
    }

    filePath = path.join(PUBLIC_DIR, 'index.html');
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache' });
    fs.createReadStream(filePath).pipe(res);
  });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  try {
    if (url.pathname.startsWith('/api/')) await handleApi(req, res, url.pathname, url);
    else serveStatic(req, res, decodeURIComponent(url.pathname));
  } catch (error) {
    console.error(error);
    if (!res.headersSent) json(res, 500, { ok: false, error: 'Errore interno del server.' });
    else res.end();
  }
});

setInterval(() => {
  const now = Date.now();
  for (const [code, room] of rooms.entries()) {
    if (room.state === 'playing') {
      if (timeLeft(room) <= 0) finishTurn(room);
      else broadcast(room);
    }
    const nobodyConnected = room.players.every((player) => !player.connected);
    if (nobodyConnected && now - room.lastActivity > ROOM_TTL_MS) rooms.delete(code);
  }
}, 500);

server.listen(PORT, '0.0.0.0', () => {
  console.log(`Taboo Online in ascolto sulla porta ${PORT}`);
});
