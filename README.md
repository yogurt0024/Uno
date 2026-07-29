# Taboo Online per 2 giocatori

Gioco sincronizzato in tempo reale per PC e telefono. Entrambi i giocatori entrano nella stessa stanza tramite codice o link.

## Funzioni

- Stanza privata con codice di 5 caratteri
- Massimo 2 giocatori
- Timer, punteggi, carte e turni sincronizzati
- La carta è visibile solo a chi descrive
- Pulsanti Indovinata, Taboo e Passa utilizzabili da entrambi
- Riconnessione automatica dopo una breve perdita di connessione
- Interfaccia adattata a PC, Android e iPhone
- Oltre 150 carte in italiano
- Nessuna dipendenza esterna: usa soltanto Node.js

## Avvio sul PC

1. Installa Node.js 20 o superiore.
2. Apri il terminale nella cartella del progetto.
3. Esegui:

```bash
npm start
```

4. Apri `http://localhost:3000`.

Per giocare da due reti o dispositivi diversi devi pubblicarlo online.

## Pubblicazione su GitHub

Carica nella repository questi elementi:

- `server.js`
- `package.json`
- cartella `public`
- `.gitignore`

## Pubblicazione su Render

1. Crea una nuova repository GitHub e carica tutti i file.
2. Su Render scegli **New → Web Service**.
3. Collega la repository.
4. Imposta:
   - Runtime: `Node`
   - Build Command: `npm install`
   - Start Command: `npm start`
5. Crea il servizio.
6. Apri il link `onrender.com` fornito da Render.
7. Crea una stanza e manda alla tua amica il link copiato dal pulsante **Copia**.

Il server ascolta automaticamente sulla variabile `PORT` richiesta dagli hosting.

## Come si gioca

1. Il primo giocatore crea la stanza.
2. Invia il codice o il link all'altro giocatore.
3. Quando entrambi sono online, l'host avvia la partita.
4. Chi descrive vede la parola e le cinque parole vietate.
5. L'altro giocatore vede soltanto la schermata per indovinare.
6. Entrambi possono segnare una risposta corretta, un Taboo o passare la carta.
7. Alla fine del tempo il turno passa automaticamente.
8. Vince chi raggiunge per primo il punteggio scelto.

## Nota tecnica

Le stanze sono conservate nella memoria del server. Se il servizio viene riavviato, le partite aperte vengono cancellate. Non sono necessari database, token o chiavi segrete.
