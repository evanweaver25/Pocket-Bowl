/* Only in the installable app: working offline, picking up updates, the version on the title screen, and the saves screen.
   The game does not know about any of this. */
import { G } from '../js/state.js';
import { collect, describe, pack, restore, undo, undoable, unpack } from './saves.js';

const VERSION = '__VERSION__';
const make = (tag, props, ...kids) => {
  const e = Object.assign(document.createElement(tag), props);
  e.append(...kids);
  return e;
};
const button = (id, text, onclick, className = '') =>
  make('button', { type: 'button', id, textContent: text, className, onclick });

/* --- The line under the title menu --- */
const state = make('span', { id: 'appState' }),
  update = button('appUpdate', 'UPDATE NOW', takeUpdate),
  bar = make(
    'div',
    { className: 'appbar' },
    state,
    update,
    button('appSaves', 'SAVES', () => show(true))
  );
bar.setAttribute('data-ui', '');
update.hidden = true;
document.getElementById('title').append(bar);
let sure = false; // asked once already about a game that is set aside
function say(text) {
  state.textContent = 'V' + VERSION + '  ' + text;
}

/* --- Offline and updates ---
   A new version downloads whole in the background and waits. It takes over only when the button is tapped, or the next time
   the game is opened after being fully closed. */
let registration = null,
  switching = false;
function offer() {
  update.hidden = false;
  say('NEW VERSION READY');
}
function takeUpdate() {
  if (G.resume && !sure) {
    sure = true;
    say('THIS ENDS THE GAME YOU LEFT. TAP AGAIN.');
    return;
  }
  if (!registration || !registration.waiting) return location.reload();
  switching = true;
  registration.waiting.postMessage('take over');
}
function follow(worker) {
  if (!worker) return;
  const first = !navigator.serviceWorker.controller;
  if (first) say('SAVING FOR OFFLINE...');
  worker.addEventListener('statechange', () => {
    if (worker.state === 'installed' && !first) offer();
    if (worker.state === 'activated' && first) say('READY OFFLINE');
    if (worker.state === 'redundant' && first) say('OFFLINE COPY FAILED. REOPEN WITH A SIGNAL.');
  });
}
async function offline() {
  if (!navigator.serviceWorker) return say('NO OFFLINE MODE IN THIS BROWSER');
  say(navigator.serviceWorker.controller ? 'READY OFFLINE' : 'SAVING FOR OFFLINE...');
  navigator.serviceWorker.addEventListener('controllerchange', () => switching && location.reload());
  try {
    registration = await navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' });
  } catch (_) {
    if (!navigator.serviceWorker.controller) say('OFFLINE COPY FAILED. REOPEN WITH A SIGNAL.');
    return;
  }
  registration.addEventListener('updatefound', () => follow(registration.installing));
  if (registration.waiting && navigator.serviceWorker.controller) offer();
  else if (registration.installing) follow(registration.installing);
  else if (registration.active) say('READY OFFLINE');
  // an app left open in the background looks again when it comes back
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) registration.update().catch(() => {});
  });
}

/* --- The saves screen --- */
const about = make('p'),
  message = make('p', { id: 'savesMsg' }),
  picker = make('input', { type: 'file', accept: '.json,application/json', hidden: true, id: 'savesFile' }),
  yes = button('savesYes', 'YES, REPLACE', () => chosen && finish(() => restore(chosen)), 'go'),
  no = button('savesNo', 'NO, KEEP MINE', () => ask(null), 'plain'),
  back = button('savesUndo', 'UNDO LAST RESTORE', () => finish(undo), 'plain'),
  save = button('savesBackup', 'BACK UP TO A FILE', backup),
  load = button('savesRestore', 'RESTORE A FILE', () => picker.click()),
  done = button('savesBack', '< BACK', () => show(false), 'plain'),
  panel = make(
    'div',
    { id: 'saves', hidden: true },
    make('h2', { textContent: 'YOUR SAVES' }),
    about,
    message,
    make('div', { className: 'choices' }, yes, no, save, load, back, done),
    picker
  );
panel.setAttribute('data-ui', '');
panel.addEventListener('keydown', e => {
  e.stopPropagation(); // the title screen's keys are not for here
  if (e.code === 'Escape') show(false);
});
document.getElementById('screen').append(panel);
let chosen = null;

/* With a file picked, the only choices are yes and no. */
function ask(saves) {
  chosen = saves;
  yes.hidden = no.hidden = !saves;
  save.hidden = load.hidden = done.hidden = !!saves;
  back.hidden = !!saves || !undoable();
  if (!saves) message.textContent = '';
}
function show(on) {
  panel.hidden = !on;
  if (!on) return;
  about.textContent =
    'ON THIS PHONE: ' + describe(collect()) + '.\nSAVED AFTER EACH FRANCHISE GAME AND EACH ROSTER MOVE.';
  ask(null);
  done.focus({ preventScroll: true });
}
function finish(change) {
  try {
    change();
  } catch (e) {
    ask(null);
    message.textContent = e.message;
    return;
  }
  location.reload(); // the game reads its saves when it starts
}

async function backup() {
  const day = new Date(),
    pad = n => String(n).padStart(2, '0'),
    name = 'pocket-bowl-' + day.getFullYear() + '-' + pad(day.getMonth() + 1) + '-' + pad(day.getDate()) + '.json',
    file = new File([pack(VERSION)], name, { type: 'application/json' });
  // on a phone the share sheet has Save to Files; elsewhere it is a plain download
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare && navigator.canShare({ files: [file] }))
    try {
      await navigator.share({ files: [file] });
      message.textContent = 'BACKUP HANDED OVER. CHECK IT IS WHERE YOU PUT IT.';
      return;
    } catch (e) {
      if (e.name === 'AbortError') return; // closed without choosing
    }
  const url = URL.createObjectURL(file);
  make('a', { href: url, download: name }).click();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
  message.textContent = 'BACKUP SENT TO YOUR DOWNLOADS.';
}

picker.addEventListener('change', async () => {
  const file = picker.files[0];
  picker.value = ''; // so the same file can be picked again
  if (!file) return;
  try {
    const { saves, savedAt } = unpack(await file.text());
    ask(saves);
    message.textContent =
      'BACKUP FROM ' +
      String(savedAt || 'AN UNKNOWN DAY').slice(0, 10) +
      ': ' +
      describe(saves) +
      '.\nREPLACE WHAT IS ON THIS PHONE?';
  } catch (e) {
    ask(null);
    message.textContent = e.message;
  }
});

if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); // ask that saves never be cleared for space
offline();
