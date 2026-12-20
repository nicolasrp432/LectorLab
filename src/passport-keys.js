// The site reads its own collections only. No account or app identifiers.
export const worldIds = ['faro','cobre','jade','tinta','polar'];
export const worldKeys = worldIds.map(id=>'lectorlab.sello.'+id+'.v1');
export const libraryKey = 'lectorlab.library.v1';
export const clubPrefix = 'lectorlab.club.v1.';
export const goalKey = 'lectorlab.pasaporte.objetivo.v1';
export const visitKey = id=>'lectorlab.pasaporte.visita.'+id+'.v1';

export function rememberGoal(slug) {
  try {
    if (slug) localStorage.setItem(goalKey,slug);
    else localStorage.removeItem(goalKey);
    return true;
  } catch { return false; }
}

export function markVisited(id) {
  try { localStorage.setItem(visitKey(id), '1'); }
  catch { /* Optional visit history. */ }
}
