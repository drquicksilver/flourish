// The pieces kept in this browser. Each has an id, when it was last saved, the piece itself (see piece.js) and a small
// picture of how it looked then. Nothing here touches the page, and the storage is handed in.
const KEY = 'flourish-pieces-1';

export function shelf(storage) {
  const read = () => {
    try {
      const all = JSON.parse(storage.getItem(KEY));
      return Array.isArray(all) ? all.filter((o) => o && typeof o.id === 'string' && o.piece) : [];
    } catch {
      return []; // storage may be switched off, or hold something else
    }
  };
  const write = (all) => {
    try {
      storage.setItem(KEY, JSON.stringify(all));
    } catch {
      throw new Error('This browser has no room left for more pieces, or isn’t allowed to keep any.');
    }
  };
  return {
    // newest first
    all: () => read().sort((a, b) => String(b.saved).localeCompare(String(a.saved))),
    get: (id) => read().find((o) => o.id === id),
    // keeps a piece, in place of the one with this id if there is one, and gives back its id
    keep(piece, { id, picture, saved = new Date().toISOString() } = {}) {
      const all = read(),
        i = all.findIndex((o) => o.id === id),
        entry = { id: i < 0 && !id ? newId(all) : id, saved, piece, picture };
      if (i < 0) all.push(entry);
      else all[i] = entry;
      write(all);
      return entry.id;
    },
    remove: (id) => write(read().filter((o) => o.id !== id)),
  };
}
function newId(all) {
  let id;
  do id = Math.random().toString(36).slice(2, 10);
  while (all.some((o) => o.id === id));
  return id;
}
