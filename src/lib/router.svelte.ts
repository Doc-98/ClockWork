/**
 * Navigazione minima basata sull'hash (#/mese, #/turno/abc…):
 * funziona su GitHub Pages senza configurazione e il tasto "indietro" di Android fa la cosa giusta.
 */

export type Rotta =
  | { nome: 'oggi' }
  | { nome: 'mese'; ym?: string; giorno?: string }
  | { nome: 'foglio-turni' }
  | { nome: 'rivedi'; mese?: string }
  | { nome: 'foglio'; ym?: string }
  | { nome: 'storico' }
  | { nome: 'turno'; id?: string; data?: string; tipo?: 'sost' }
  | { nome: 'impostazioni' }
  | { nome: 'personalizza' }
  | { nome: 'orari-vasca'; giorno?: number }
  | { nome: 'corso'; id?: string; giorno?: number };

function leggi(): Rotta {
  const h = location.hash.replace(/^#\/?/, '');
  const [path, query = ''] = h.split('?');
  const q = new URLSearchParams(query);
  const [a, b] = path.split('/');
  switch (a) {
    case 'mese':
      return { nome: 'mese', ym: b, giorno: q.get('g') ?? undefined };
    case 'foglio-turni':
    // «Importa» non c'è più: i vecchi link portano alle impostazioni del foglio turni
    case 'importa':
      return q.get('mese') ? { nome: 'rivedi', mese: q.get('mese')! } : { nome: 'foglio-turni' };
    case 'rivedi':
      return { nome: 'rivedi', mese: q.get('mese') ?? undefined };
    case 'foglio':
      return { nome: 'foglio', ym: b };
    case 'storico':
      return { nome: 'storico' };
    case 'turno':
      return { nome: 'turno', id: b && b !== 'nuovo' ? b : undefined, data: q.get('data') ?? undefined, tipo: q.get('tipo') === 'sost' ? 'sost' : undefined };
    case 'impostazioni':
      return { nome: 'impostazioni' };
    case 'personalizza':
      return { nome: 'personalizza' };
    case 'orari-vasca':
      return { nome: 'orari-vasca', giorno: Number(q.get('g')) || undefined };
    case 'corso':
      return { nome: 'corso', id: b && b !== 'nuovo' ? decodeURIComponent(b) : undefined, giorno: Number(q.get('g')) || undefined };
    default:
      return { nome: 'oggi' };
  }
}

class Router {
  rotta = $state<Rotta>(leggi());
  constructor() {
    window.addEventListener('hashchange', () => {
      this.rotta = leggi();
      window.scrollTo(0, 0);
    });
  }
  vai(hash: string, sostituisci = false) {
    const h = hash.startsWith('#') ? hash : `#${hash}`;
    if (sostituisci) history.replaceState(null, '', h);
    else history.pushState(null, '', h);
    this.rotta = leggi();
    window.scrollTo(0, 0);
  }
  indietro(fallback = '#/') {
    if (history.length > 1) history.back();
    else this.vai(fallback, true);
  }
}

export const router = new Router();
