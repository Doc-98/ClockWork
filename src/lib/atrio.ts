/**
 * Quaderno dell'atrio: richieste dei genitori e cose da ricordare. Restano finché non le spunti,
 * così se una cosa viene dimenticata ne resta traccia. Ognuna ha un giorno «per quando»: prima di
 * quel giorno sta in «In programma», da quel giorno in poi tra le cose di oggi.
 */

export type TipoRichiesta = 'smarrito' | 'istruttore' | 'altro';

export const TIPI_RICHIESTA: { id: TipoRichiesta; breve: string; nome: string }[] = [
  { id: 'smarrito', breve: 'Smarrito', nome: 'Oggetto smarrito' },
  { id: 'istruttore', breve: 'Istruttore', nome: 'Per l’istruttore' },
  { id: 'altro', breve: 'Altro', nome: 'Da ricordare' },
];

export interface Richiesta {
  id: string;
  tipo: TipoRichiesta;
  /** Bambino o bambina */
  nome: string;
  eta?: string;
  /** Il corso, scelto dall'elenco («Lunedì 17:00 · Scuola nuoto») o scritto a mano */
  corso?: string;
  testo: string;
  /** Per quando (YYYY-MM-DD) */
  data: string;
  /** Quando l'hai segnata */
  creata: string;
  /** Quando l'hai spuntata */
  fatta?: string;
}

export interface DaRicordare {
  id: string;
  testo: string;
  /** Ora facoltativa, es. "17:40" */
  ora?: string;
  data: string;
  creata: string;
  fatta?: string;
}

/** Le cose spuntate restano visibili (in fondo) per una settimana, poi spariscono dall'app */
export const GIORNI_FATTE_VISIBILI = 7;
export const GIORNI_FATTE_TENUTE = 60;

const meno = (iso: string, giorni: number) => {
  const d = new Date(`${iso}T12:00:00`);
  d.setDate(d.getDate() - giorni);
  return d.toISOString().slice(0, 10);
};

export const piuGiorni = (iso: string, giorni: number) => meno(iso, -giorni);

interface Spuntabile { data: string; fatta?: string }

/** Divide in: da fare oggi (anche quelle dei giorni passati), in programma, fatte di recente */
export function dividi<T extends Spuntabile>(voci: T[], oggi: string): { aperte: T[]; future: T[]; fatte: T[] } {
  const ord = (a: T, b: T) => a.data.localeCompare(b.data);
  return {
    aperte: voci.filter((v) => !v.fatta && v.data <= oggi).sort(ord),
    future: voci.filter((v) => !v.fatta && v.data > oggi).sort(ord),
    fatte: voci.filter((v) => v.fatta && v.fatta >= meno(oggi, GIORNI_FATTE_VISIBILI)).sort((a, b) => (b.fatta ?? '').localeCompare(a.fatta ?? '')),
  };
}

/** Toglie le cose spuntate da tanto tempo */
export function pulisci<T extends Spuntabile>(voci: T[], oggi: string): T[] {
  return voci.filter((v) => !v.fatta || v.fatta >= meno(oggi, GIORNI_FATTE_TENUTE));
}
