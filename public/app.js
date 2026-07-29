'use strict';

const $ = (id) => document.getElementById(id);
const homeScreen = $('homeScreen');
const roomScreen = $('roomScreen');
const nameInput = $('nameInput');
const roomInput = $('roomInput');
const homeError = $('homeError');
const connectionBadge = $('connectionBadge');
const roomCode = $('roomCode');
const playersContainer = $('players');
const lobbyPanel = $('lobbyPanel');
const gamePanel = $('gamePanel');
const durationSelect = $('durationSelect');
const targetSelect = $('targetSelect');
const startMatchBtn = $('startMatchBtn');
const waitingBadge = $('waitingBadge');
const lobbyHint = $('lobbyHint');
const timerText = $('timerText');
const timerRing = $('timerRing');
const roleBadge = $('roleBadge');
const turnTitle = $('turnTitle');
const turnSubtitle = $('turnSubtitle');
const cardPanel = $('cardPanel');
const listenerPanel = $('listenerPanel');
const betweenPanel = $('betweenPanel');
const finishedPanel = $('finishedPanel');
const actionPanel = $('actionPanel');
const endTurnBtn = $('endTurnBtn');
const startTurnBtn = $('startTurnBtn');
const restartBtn = $('restartBtn');
const secretWord = $('secretWord');
const forbiddenWords = $('forbiddenWords');
const betweenTitle = $('betweenTitle');
const betweenText = $('betweenText');
const winnerTitle = $('winnerTitle');
const winnerText = $('winnerText');
const roomMessage = $('roomMessage');
const toast = $('toast');

let gameState = null;
let session = null;
let events = null;
let toastTimer = null;

const savedName = localStorage.getItem('taboo:name');
if (savedName) nameInput.value = savedName;
const roomFromUrl = new URLSearchParams(location.search).get('room');
if (roomFromUrl) roomInput.value = roomFromUrl.toUpperCase();

function showToast(message) {
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 2400);
}

function setError(message = '') {
  homeError.textContent = message;
}

function setConnection(online) {
  connectionBadge.textContent = online ? 'Online' : 'Offline';
  connectionBadge.className = `connection ${online ? 'online' : 'offline'}`;
}

function showScreen(screen) {
  homeScreen.classList.toggle('active', screen === 'home');
  roomScreen.classList.toggle('active', screen === 'room');
}

function saveSession(value) {
  session = value;
  localStorage.setItem('taboo:session', JSON.stringify(value));
  localStorage.setItem('taboo:name', value.name);
}

function clearSession() {
  session = null;
  localStorage.removeItem('taboo:session');
  history.replaceState({}, '', location.pathname);
  if (events) {
    events.close();
    events = null;
  }
}

async function api(path, data = {}) {
  try {
    const response = await fetch(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    const payload = await response.json();
    return payload;
  } catch {
    return { ok: false, error: 'Connessione al server non disponibile.' };
  }
}

async function sendAction(action, extra = {}) {
  if (!session) return { ok: false, error: 'Sessione mancante.' };
  return api('/api/action', { ...session, action, ...extra });
}

function connectEvents() {
  if (!session) return;
  if (events) events.close();
  const params = new URLSearchParams({ code: session.code, playerId: session.playerId });
  events = new EventSource(`/api/events?${params}`);
  events.addEventListener('open', () => setConnection(true));
  events.addEventListener('state', (event) => {
    gameState = JSON.parse(event.data);
    render();
  });
  events.addEventListener('error', () => setConnection(false));
}

function currentViewer() {
  return gameState?.players.find((player) => player.id === gameState.viewerId) || null;
}

function renderPlayers() {
  playersContainer.innerHTML = '';
  for (const player of gameState.players) {
    const card = document.createElement('article');
    card.className = `player-card ${player.id === gameState.turnPlayerId && gameState.state !== 'lobby' ? 'current' : ''}`;

    const avatar = document.createElement('div');
    avatar.className = 'avatar';
    avatar.textContent = player.name.charAt(0).toUpperCase();

    const info = document.createElement('div');
    const name = document.createElement('div');
    name.className = 'player-name';
    name.textContent = player.name + (player.id === gameState.viewerId ? ' (tu)' : '');
    const meta = document.createElement('div');
    meta.className = 'player-meta';
    meta.innerHTML = `<span class="dot ${player.connected ? 'online' : ''}"></span>${player.connected ? 'Online' : 'Disconnessa'}${player.id === gameState.hostId ? ' · Host' : ''}`;
    info.append(name, meta);

    const score = document.createElement('div');
    score.className = 'score';
    score.textContent = player.score;

    card.append(avatar, info, score);
    playersContainer.append(card);
  }
}

function hideGameSections() {
  cardPanel.classList.add('hidden');
  listenerPanel.classList.add('hidden');
  betweenPanel.classList.add('hidden');
  finishedPanel.classList.add('hidden');
  actionPanel.classList.add('hidden');
  endTurnBtn.classList.add('hidden');
}

function renderLobby() {
  lobbyPanel.classList.remove('hidden');
  gamePanel.classList.add('hidden');
  const viewer = currentViewer();
  const onlineCount = gameState.players.filter((player) => player.connected).length;
  waitingBadge.textContent = `${onlineCount}/2 online`;
  durationSelect.value = String(gameState.duration);
  targetSelect.value = String(gameState.targetScore);
  const isHost = viewer?.id === gameState.hostId;
  durationSelect.disabled = !isHost;
  targetSelect.disabled = !isHost;
  startMatchBtn.classList.toggle('hidden', !isHost);
  startMatchBtn.disabled = gameState.players.length !== 2 || onlineCount !== 2;
  lobbyHint.textContent = gameState.players.length < 2
    ? 'In attesa della seconda giocatrice…'
    : isHost
      ? 'Siete entrambe online: puoi iniziare.'
      : 'Aspetta che chi ha creato la stanza inizi la partita.';
}

function renderPlaying() {
  lobbyPanel.classList.add('hidden');
  gamePanel.classList.remove('hidden');
  hideGameSections();

  const progress = Math.max(0, Math.min(100, (gameState.timeLeft / gameState.duration) * 100));
  timerText.textContent = gameState.timeLeft;
  timerRing.style.setProperty('--progress', `${progress}%`);
  roleBadge.textContent = gameState.isDescriber ? 'DESCRIVI' : 'INDOVINA';
  turnTitle.textContent = gameState.isDescriber ? 'Fai indovinare la parola' : `${gameState.turnPlayerName} sta descrivendo`;
  turnSubtitle.textContent = gameState.isDescriber
    ? 'Non pronunciare le cinque parole vietate.'
    : 'Ascolta su Discord e prova a indovinare.';

  actionPanel.classList.remove('hidden');
  if (gameState.isDescriber && gameState.card) {
    cardPanel.classList.remove('hidden');
    endTurnBtn.classList.remove('hidden');
    secretWord.textContent = gameState.card.word;
    forbiddenWords.innerHTML = '';
    for (const word of gameState.card.forbidden) {
      const item = document.createElement('span');
      item.textContent = word;
      forbiddenWords.append(item);
    }
  } else {
    listenerPanel.classList.remove('hidden');
  }
}

function renderBetween() {
  lobbyPanel.classList.add('hidden');
  gamePanel.classList.remove('hidden');
  hideGameSections();

  timerText.textContent = gameState.duration;
  timerRing.style.setProperty('--progress', '100%');
  roleBadge.textContent = 'PROSSIMO TURNO';
  turnTitle.textContent = `Tocca a ${gameState.turnPlayerName}`;
  turnSubtitle.textContent = `Turno numero ${gameState.turnNumber}`;
  betweenPanel.classList.remove('hidden');
  betweenTitle.textContent = gameState.isDescriber ? 'Sei tu a descrivere' : 'Preparati a indovinare';
  betweenText.textContent = gameState.isDescriber
    ? 'Quando siete pronte su Discord, avvia il timer e riceverai la prima carta.'
    : `Aspetta che ${gameState.turnPlayerName} avvii il turno.`;
  startTurnBtn.classList.toggle('hidden', !gameState.isDescriber);
}

function renderFinished() {
  lobbyPanel.classList.add('hidden');
  gamePanel.classList.remove('hidden');
  hideGameSections();
  timerText.textContent = '0';
  timerRing.style.setProperty('--progress', '0%');
  roleBadge.textContent = 'FINE';
  turnTitle.textContent = 'Partita terminata';
  turnSubtitle.textContent = 'Controllate il punteggio finale.';
  finishedPanel.classList.remove('hidden');
  const winner = [...gameState.players].sort((a, b) => b.score - a.score)[0];
  winnerTitle.textContent = `${winner?.name || 'Qualcuno'} vince!`;
  winnerText.textContent = gameState.message;
  restartBtn.classList.toggle('hidden', gameState.viewerId !== gameState.hostId);
}

function render() {
  if (!gameState) return;
  showScreen('room');
  roomCode.textContent = gameState.code;
  history.replaceState({}, '', `${location.pathname}?room=${gameState.code}`);
  renderPlayers();
  roomMessage.textContent = gameState.message || '';

  if (gameState.state === 'lobby') renderLobby();
  else if (gameState.state === 'playing') renderPlaying();
  else if (gameState.state === 'between') renderBetween();
  else if (gameState.state === 'finished') renderFinished();
}

async function createRoom() {
  const name = nameInput.value.trim();
  if (!name) return setError('Inserisci il tuo nome.');
  setError();
  const response = await api('/api/create', { name });
  if (!response.ok) return setError(response.error);
  saveSession({ code: response.code, playerId: response.playerId, name: response.name });
  connectEvents();
}

async function joinRoom() {
  const name = nameInput.value.trim();
  const code = roomInput.value.trim().toUpperCase();
  if (!name) return setError('Inserisci il tuo nome.');
  if (code.length < 5) return setError('Inserisci un codice stanza valido.');
  setError();
  const response = await api('/api/join', { name, code });
  if (!response.ok) return setError(response.error);
  saveSession({ code: response.code, playerId: response.playerId, name: response.name });
  connectEvents();
}

async function tryResume() {
  const raw = localStorage.getItem('taboo:session');
  if (!raw) return;
  try {
    const stored = JSON.parse(raw);
    const response = await api('/api/resume', stored);
    if (!response.ok) {
      clearSession();
      return;
    }
    saveSession({ code: response.code, playerId: response.playerId, name: response.name });
    connectEvents();
  } catch {
    clearSession();
  }
}

$('createBtn').addEventListener('click', createRoom);
$('joinBtn').addEventListener('click', joinRoom);
nameInput.addEventListener('keydown', (event) => {
  if (event.key === 'Enter') createRoom();
});
roomInput.addEventListener('input', () => {
  roomInput.value = roomInput.value.toUpperCase().replace(/[^A-Z0-9]/g, '');
});
roomInput.addEventListener('keydown', (event) => {
  if (event.key === 'Enter') joinRoom();
});

$('copyBtn').addEventListener('click', async () => {
  const invite = `${location.origin}${location.pathname}?room=${gameState.code}`;
  try {
    await navigator.clipboard.writeText(invite);
    showToast('Link della stanza copiato!');
  } catch {
    window.prompt('Copia questo link:', invite);
  }
});

$('leaveBtn').addEventListener('click', async () => {
  await sendAction('leaveRoom');
  gameState = null;
  clearSession();
  showScreen('home');
});

async function updateSettings() {
  const response = await sendAction('updateSettings', {
    duration: Number(durationSelect.value),
    targetScore: Number(targetSelect.value)
  });
  if (!response.ok) showToast(response.error);
}
durationSelect.addEventListener('change', updateSettings);
targetSelect.addEventListener('change', updateSettings);

startMatchBtn.addEventListener('click', async () => {
  const response = await sendAction('startMatch');
  if (!response.ok) showToast(response.error);
});

startTurnBtn.addEventListener('click', async () => {
  const response = await sendAction('startTurn');
  if (!response.ok) showToast(response.error);
});

for (const button of document.querySelectorAll('[data-action]')) {
  button.addEventListener('click', async () => {
    const response = await sendAction('cardAction', { cardAction: button.dataset.action });
    if (!response.ok) showToast(response.error);
  });
}

endTurnBtn.addEventListener('click', async () => {
  const response = await sendAction('endTurn');
  if (!response.ok) showToast(response.error);
});

restartBtn.addEventListener('click', async () => {
  const response = await sendAction('restartMatch');
  if (!response.ok) showToast(response.error);
});

window.addEventListener('online', () => setConnection(true));
window.addEventListener('offline', () => setConnection(false));
setConnection(navigator.onLine);
tryResume();
