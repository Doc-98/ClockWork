import type { Area as AreaFoglio } from './turni/parse';

/** Aree del foglio turni più "altro" (gare, eventi, qualsiasi turno fuori dal foglio). */
export type Area = AreaFoglio | 'altro';

export const AREE: { id: Area; nome: string; breve: string }[] = [
  { id: 'maschile', nome: 'Spogliatoio maschile', breve: 'Spogl. M' },
  { id: 'femminile', nome: 'Spogliatoio femminile', breve: 'Spogl. F' },
  { id: 'piccoli', nome: 'Spogliatoio piccoli', breve: 'Piccoli' },
  { id: 'atrio', nome: 'Atrio', breve: 'Atrio' },
  { id: 'altro', nome: 'Altro', breve: 'Altro' },
];

/** Nome dell'area: quello scelto in Personalizza, altrimenti quello standard. */
export function nomeArea(a: Area, imp?: Pick<Impostazioni, 'aree'>): string {
  return imp?.aree?.[a]?.nome?.trim() || AREE.find((x) => x.id === a)?.nome || a;
}
export function breveArea(a: Area, imp?: Pick<Impostazioni, 'aree'>): string {
  return imp?.aree?.[a]?.breve?.trim() || AREE.find((x) => x.id === a)?.breve || a;
}

/** Un promemoria di Google Calendar: notifica sul telefono o email, N minuti prima dell'inizio. */
export interface Promemoria {
  metodo: 'popup' | 'email';
  minuti: number;
}
/** Google accetta al massimo 5 promemoria per evento, fino a 4 settimane prima. */
export const MAX_PROMEMORIA = 5;
export const MAX_MINUTI_PROMEMORIA = 40320;

/** Personalizzazione di un'area. Ogni campo vuoto vuol dire «come predefinito». */
export interface PersonalizzazioneArea {
  /** Nome nell'app (es. «Spogliatoio grande») */
  nome?: string;
  breve?: string;
  /** Titolo dell'evento sul calendario (es. «Leone 🔽»); può contenere segnaposto */
  titolo?: string;
  luogo?: string;
  /** colorId degli eventi di Google ('1'…'11') */
  colore?: string;
  /** Se presente sostituisce i promemoria predefiniti (anche vuoto: nessun promemoria) */
  promemoria?: Promemoria[];
}

export interface ImpostazioniCalendario {
  /** 'area': un titolo per area (se vuoto si usano i modelli); 'modello': lo stesso modello per tutte */
  modoTitolo: 'area' | 'modello';
  modelloTurno: string;
  modelloSost: string;
  luogo: string;
  /** colorId degli eventi; assente = colore del calendario */
  colore?: string;
  promemoria: Promemoria[];
}

export const CALENDARIO_DEFAULT: ImpostazioniCalendario = {
  modoTitolo: 'area',
  modelloTurno: 'Leone · {area} {postazione}',
  modelloSost: 'Leone · Sost. {collega} ({area})',
  luogo: 'Leone XIII Sport',
  promemoria: [{ metodo: 'popup', minuti: 60 }],
};

/**
 * Le mansioni sono le colonne del foglio ore della Leone (riga 11, da C a T): le ore di un turno
 * finiscono nella colonna della sua mansione. Il nome è come scritto nel modello, rimesso in ordine.
 */
export const COLONNE_FOGLIO: { col: string; nome: string }[] = [
  { col: 'C', nome: 'Assistente bagnanti' },
  { col: 'D', nome: 'Assistente spogliatoio' },
  { col: 'E', nome: 'Istruttore acquababy' },
  { col: 'F', nome: 'Istruttore acquababy domenica' },
  { col: 'G', nome: 'Istruttore ambientamento' },
  { col: 'H', nome: 'Istruttore scuola nuoto' },
  { col: 'I', nome: 'Istruttore nuoto adulti' },
  { col: 'J', nome: 'Istruttore propaganda' },
  { col: 'K', nome: 'Istruttore Progetto Nemo' },
  { col: 'L', nome: 'Lezioni private individuali' },
  { col: 'M', nome: 'Lezioni private coppie' },
  { col: 'N', nome: 'Lezioni private da 3/4' },
  { col: 'O', nome: 'Acquagym o gestanti' },
  { col: 'P', nome: 'Assistente bagnanti nuoto curricolare' },
  { col: 'Q', nome: 'Assistente spogliatoio nuoto curricolare' },
  { col: 'R', nome: 'Nuoto curricolare (asilo, primaria, licei)' },
  { col: 'S', nome: 'Ore gara propaganda' },
  { col: 'T', nome: 'Ore feste compleanno' },
];
/** La mansione degli assistenti spogliatoio: quella dei turni del foglio turni e dei turni salvati prima delle mansioni */
export const MANSIONE_ASSISTENTE = 'Q';

/** Come è pagata una mansione: a ore (€/h) o a turno (€ per turno, es. lezioni da 45 minuti) */
export type Paga = 'ore' | 'turno';

/** Come era pagata una mansione fino a un certo mese, prima di un cambio di tipo di paga */
export interface PagaPrecedente {
  /** Ultimo mese (YYYY-MM) in cui valeva */
  fino: string;
  paga: Paga;
  tariffa: number;
}

/** Una mansione che svolgi: la colonna del foglio ore, un nome tuo (facoltativo) e la tariffa */
export interface Mansione {
  col: string;
  nome?: string;
  /** €/h, oppure € a turno se `paga` è 'turno' */
  tariffa: number;
  /** Assente = a ore */
  paga?: Paga;
  /** Come era pagata nei mesi prima dell'ultimo cambio di tipo: i mesi consegnati restano com'erano */
  prima?: PagaPrecedente[];
}

export type Profilo = 'assistente' | 'istruttore';

export interface Turno {
  id: string;
  /** YYYY-MM-DD */
  data: string;
  area: Area;
  postazione?: number;
  /** minuti dalla mezzanotte */
  inizio: number;
  fine: number;
  /** 'import' = dal foglio turni; 'manuale' = aggiunto da te (sostituzioni, cambi, gare…) */
  origine: 'import' | 'manuale';
  /** Turno importato che poi hai modificato: le importazioni successive non lo toccano. */
  modificato?: boolean;
  /** Se è una sostituzione: chi hai sostituito */
  sostituisce?: string;
  /** Nota per il foglio ore (colonna R) */
  nota?: string;
  presa?: boolean;
  annullato?: boolean;
  /** Nome scelto per questo turno: vale nell'app e come titolo dell'evento */
  nome?: string;
  /** Promemoria solo per questo turno (vince su area e predefiniti) */
  promemoria?: Promemoria[];
  /** Evento su Google Calendar (in futuro) */
  calendarEventId?: string;
  /** Colonna del foglio ore (C–T); assente = assistente spogliatoio (Q) */
  mansione?: string;
  /** Turni creati insieme con «ogni settimana fino al»: stesso id di serie */
  serie?: string;
  /** Mansioni pagate a turno: quanti turni (lezioni) fai in questo orario; è il numero che va nel foglio ore */
  turni?: number;
}

export interface Impostazioni {
  /** Nome e cognome, scritto in testa al foglio ore (E5) */
  nome: string;
  /** Come compari nel foglio turni, es. ["Mario"] */
  alias: string[];
  /** Le schede Mese e Foglio ore mostrano lo stesso mese */
  meseLegato: boolean;
  /** Assistente: turni dal foglio turni; istruttore: turni inseriti a mano, niente aree né foglio turni */
  profilo: Profilo;
  /** Le mansioni che svolgi, con la tariffa di ognuna (solo per te) */
  mansioni: Mansione[];
  /** Mese dello stipendio (1–12) da cui la società toglie i 5 € del casellario; 0 = nessuno */
  casellario: number;
  aree: Partial<Record<Area, PersonalizzazioneArea>>;
  calendario: ImpostazioniCalendario;
  /** Pagina Oggi: quella per l'atrio (corsi, tornello, richieste dei genitori), quella standard, o in automatico nei giorni in atrio */
  layoutOggi: LayoutOggi;
}

export type LayoutOggi = 'auto' | 'standard' | 'atrio';

export const IMPOSTAZIONI_DEFAULT: Impostazioni = { nome: '', alias: [], meseLegato: true, profilo: 'assistente', mansioni: [{ col: MANSIONE_ASSISTENTE, tariffa: 9 }], casellario: 10, aree: {}, calendario: CALENDARIO_DEFAULT, layoutOggi: 'auto' };

/** Completa impostazioni salvate da versioni precedenti (o da un backup) con i valori predefiniti. */
export function completaImpostazioni(imp?: Partial<Impostazioni> & { tariffa?: number }): Impostazioni {
  const { tariffa, ...resto } = imp ?? {};
  // Fino alla 0.10 c'era una sola tariffa, quella degli assistenti: diventa la mansione Q
  const mansioni = Array.isArray(imp?.mansioni)
    ? imp.mansioni.filter((m) => COLONNE_FOGLIO.some((c) => c.col === m?.col)).map((m) => ({ ...m, tariffa: Number(m.tariffa) || 0, ...(m.paga === 'turno' ? { paga: 'turno' as const } : { paga: undefined }) }))
    : [{ col: MANSIONE_ASSISTENTE, tariffa: typeof tariffa === 'number' ? tariffa : 9 }];
  return {
    ...IMPOSTAZIONI_DEFAULT,
    ...resto,
    profilo: imp?.profilo === 'istruttore' ? 'istruttore' : 'assistente',
    mansioni,
    aree: { ...imp?.aree },
    calendario: { ...CALENDARIO_DEFAULT, ...imp?.calendario },
    layoutOggi: imp?.layoutOggi === 'standard' || imp?.layoutOggi === 'atrio' ? imp.layoutOggi : 'auto',
  };
}

/** Colonna del foglio ore di un turno */
export const mansioneDi = (t: Pick<Turno, 'mansione'>): string => t.mansione ?? MANSIONE_ASSISTENTE;

/** Nome di una mansione: quello che le hai dato, altrimenti quello del foglio ore */
export function nomeMansione(col: string, imp?: Partial<Pick<Impostazioni, 'mansioni'>>): string {
  return imp?.mansioni?.find((m) => m.col === col)?.nome?.trim() || COLONNE_FOGLIO.find((c) => c.col === col)?.nome || col;
}

/**
 * Come è pagata una mansione in un mese (YYYY-MM; assente = adesso): tipo di paga e tariffa.
 * Una mansione che non hai più (o mai avuta) vale a ore, alla tariffa della prima delle tue pagate a ore.
 */
export function pagaDi(col: string, imp: Pick<Impostazioni, 'mansioni'>, ym?: string): { paga: Paga; tariffa: number } {
  const m = imp.mansioni.find((x) => x.col === col);
  if (!m) return { paga: 'ore', tariffa: (imp.mansioni.find((x) => (x.paga ?? 'ore') === 'ore') ?? imp.mansioni[0])?.tariffa ?? 0 };
  const vecchia = ym ? [...(m.prima ?? [])].sort((a, b) => a.fino.localeCompare(b.fino)).find((p) => ym <= p.fino) : undefined;
  return vecchia ? { paga: vecchia.paga, tariffa: vecchia.tariffa } : { paga: m.paga ?? 'ore', tariffa: m.tariffa };
}

/** Tariffa di una mansione (€/h o € a turno, vedi `pagaDi`) */
export function tariffaDi(col: string, imp: Pick<Impostazioni, 'mansioni'>, ym?: string): number {
  return pagaDi(col, imp, ym).tariffa;
}

export const aTurno = (col: string, imp: Pick<Impostazioni, 'mansioni'>, ym?: string) => pagaDi(col, imp, ym).paga === 'turno';

/** Numero di turni di un turno pagato a turno (almeno 1 se non l'hai indicato) */
export const turniDi = (t: Pick<Turno, 'turni'>) => (t.turni && t.turni > 0 ? t.turni : 1);

/** Cosa va nel foglio ore per questo turno: le ore, o il numero di turni se la mansione è pagata a turno */
export function quantitaDi(t: Turno, imp: Pick<Impostazioni, 'mansioni'>): { valore: number; aTurno: boolean } {
  return aTurno(mansioneDi(t), imp, t.data.slice(0, 7)) ? { valore: turniDi(t), aTurno: true } : { valore: oreDi(t), aTurno: false };
}

/** Compenso di un elenco di turni (gli annullati non contano), ognuno come è pagata la sua mansione in quel mese */
export function compensoTurni(turni: Turno[], imp: Pick<Impostazioni, 'mansioni'>): number {
  return Math.round(turni.filter((t) => !t.annullato).reduce((s, t) => s + quantitaDi(t, imp).valore * tariffaDi(mansioneDi(t), imp, t.data.slice(0, 7)), 0) * 100) / 100;
}

/** Ore e turni di un elenco di turni (gli annullati non contano): le ore solo delle mansioni a ore */
export function totaliTurni(turni: Turno[], imp: Pick<Impostazioni, 'mansioni'>): { ore: number; turni: number } {
  let ore = 0;
  let n = 0;
  for (const t of turni) {
    if (t.annullato) continue;
    const q = quantitaDi(t, imp);
    if (q.aTurno) n += q.valore;
    else ore += q.valore;
  }
  return { ore: Math.round(ore * 100) / 100, turni: n };
}

/**
 * Numero di turni da proporre per un nuovo turno pagato a turno: quello dell'ultima volta con la
 * stessa mansione e lo stesso orario, altrimenti dell'ultima volta con la stessa mansione, altrimenti 1.
 */
export function turniProposti(turni: Turno[], col: string, inizio?: number | null, fine?: number | null): number {
  const suoi = turni.filter((t) => mansioneDi(t) === col && t.turni).sort(ordinaTurni);
  const stessoOrario = suoi.filter((t) => t.inizio === inizio && t.fine === fine).at(-1);
  return (stessoOrario ?? suoi.at(-1))?.turni ?? 1;
}

// ---------------------------------------------------------------------------
// Cambio del tipo di paga di una mansione

const ymDi = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
const ymPrima = (ym: string) => {
  const [y, m] = ym.split('-').map(Number);
  return m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, '0')}`;
};

/** Nei primi giorni del mese il foglio del mese prima può non essere ancora consegnato */
export const GIORNI_PER_MESE_PRIMA = 3;

/** Da che mese parte un cambio di paga fatto oggi: il mese corrente, o il precedente se lo chiedi nei primi giorni */
export function inizioCambio(oggi: Date, ancheMesePrima: boolean): string {
  const ym = ymDi(oggi);
  return ancheMesePrima && oggi.getDate() <= GIORNI_PER_MESE_PRIMA ? ymPrima(ym) : ym;
}

/** I turni toccati da un cambio di paga: quelli della mansione dal mese `da` in poi */
export function turniDaCambiare(turni: Turno[], col: string, da: string): Turno[] {
  return turni.filter((t) => mansioneDi(t) === col && t.data >= `${da}-01`);
}

/**
 * Cambia tipo di paga (e tariffa) di una mansione dal mese `da` in poi. I mesi prima restano come
 * erano: la vecchia paga si ricorda fino al mese prima di `da`. I turni da `da` in poi passano alla
 * nuova paga: a turno prendono `turniCiascuno` turni, a ore perdono il numero di turni.
 */
export function cambiaPaga(
  mansioni: Mansione[], turni: Turno[], col: string,
  nuova: { paga: Paga; tariffa: number }, da: string, turniCiascuno = 1,
): { mansioni: Mansione[]; turni: Turno[] } {
  const fino = ymPrima(da);
  const out = mansioni.map((m) => {
    if (m.col !== col) return m;
    // Le paghe precedenti che arrivavano oltre `fino` sono superate da questo cambio
    const prima = [...(m.prima ?? []).filter((p) => p.fino < fino), { fino, paga: m.paga ?? 'ore', tariffa: m.tariffa }];
    const { paga: _p, ...resto } = m;
    return { ...resto, tariffa: nuova.tariffa, prima, ...(nuova.paga === 'turno' ? { paga: 'turno' as const } : {}) };
  });
  const toccati = new Set(turniDaCambiare(turni, col, da).map((t) => t.id));
  const n = Math.max(1, Math.round(turniCiascuno));
  return {
    mansioni: out,
    turni: turni.map((t) => {
      if (!toccati.has(t.id)) return t;
      if (nuova.paga === 'turno') return { ...t, turni: t.turni ?? n };
      const { turni: _t, ...resto } = t;
      return resto;
    }),
  };
}

/** Le aree (spogliatoi, atrio) hanno senso solo per i turni da assistente spogliatoio */
export const conAree = (t: Pick<Turno, 'mansione'>) => mansioneDi(t) === MANSIONE_ASSISTENTE;

/** Etichetta breve di un turno: l'area per gli assistenti, la mansione per gli altri */
export function etichettaTurno(t: Pick<Turno, 'area' | 'mansione'>, imp?: Pick<Impostazioni, 'aree'> & Partial<Pick<Impostazioni, 'mansioni'>>): string {
  return conAree(t) ? breveArea(t.area, imp) : nomeMansione(mansioneDi(t), imp);
}

export function oreDi(t: Pick<Turno, 'inizio' | 'fine'>): number {
  return Math.round(((t.fine - t.inizio) / 60) * 100) / 100;
}

export function nuovoId(): string {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

/** "YYYY-MM-DD" → Date locale */
export function dataDa(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function isoDa(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function hhmm(min: number): string {
  return `${Math.floor(min / 60)}:${String(min % 60).padStart(2, '0')}`;
}

export function daHHMM(s: string): number | null {
  const m = /^(\d{1,2}):(\d{2})$/.exec(s.trim());
  if (!m) return null;
  const h = Number(m[1]);
  const mm = Number(m[2]);
  return h < 24 && mm < 60 ? h * 60 + mm : null;
}

/** Nota automatica nello stile dell'archivio: "sost greta spogl piccoli" */
export function notaSostituzione(nome: string, area: Area): string {
  const dove: Record<Area, string> = {
    maschile: 'spogl maschi',
    femminile: 'spogl femmine',
    piccoli: 'spogl piccoli',
    atrio: 'atrio',
    altro: '',
  };
  return ['sost', nome.trim().toLowerCase(), dove[area]].filter(Boolean).join(' ');
}

/**
 * Un turno del foglio che hai cambiato (orario, giorno, area, annullato):
 * segnarlo come sostituzione non conta, perché il foglio può continuare ad aggiornarne l'orario.
 * da qui in poi gli aggiornamenti dal foglio lo lasciano com'è.
 */
export function segnaModifica(prima: Turno, dopo: Turno): Turno {
  if (prima.origine !== 'import') return dopo;
  const cambiato =
    dopo.data !== prima.data || dopo.area !== prima.area || dopo.inizio !== prima.inizio || dopo.fine !== prima.fine ||
    !!dopo.annullato !== !!prima.annullato;
  return cambiato ? { ...dopo, modificato: true } : dopo;
}

export function ordinaTurni(a: Turno, b: Turno): number {
  return a.data.localeCompare(b.data) || a.inizio - b.inizio;
}

// ---------------------------------------------------------------------------
// Serie di turni («ogni settimana fino al»)

/** Quali turni della serie tocca una modifica: solo questo, questo e i successivi, tutti */
export type AmbitoSerie = 'solo' | 'successivi' | 'tutti';

/** I turni della stessa serie, in ordine di data */
export function turniDellaSerie(turni: Turno[], t: Pick<Turno, 'serie'>): Turno[] {
  return t.serie ? turni.filter((x) => x.serie === t.serie).sort(ordinaTurni) : [];
}

const nellAmbito = (x: Turno, originale: Turno, ambito: AmbitoSerie) =>
  x.serie === originale.serie && (ambito === 'tutti' || (ambito === 'successivi' && x.data >= originale.data) || x.id === originale.id);

/** I campi che una modifica porta sugli altri turni della serie (la data si sposta dello stesso numero di giorni) */
const CAMPI_SERIE = ['area', 'postazione', 'inizio', 'fine', 'mansione', 'sostituisce', 'nota', 'nome', 'promemoria', 'annullato', 'turni'] as const;

/**
 * Applica a una serie la modifica fatta su uno dei suoi turni: solo i campi cambiati, così ciò che
 * hai ritoccato a mano sugli altri turni (per esempio una nota) resta, se non lo stai cambiando adesso.
 * Se hai cambiato giorno, gli altri si spostano dello stesso numero di giorni.
 */
export function modificaSerie(turni: Turno[], originale: Turno, modificato: Turno, ambito: AmbitoSerie): Turno[] {
  if (ambito === 'solo' || !originale.serie) return turni.map((x) => (x.id === originale.id ? modificato : x));
  const cambiati = CAMPI_SERIE.filter((k) => JSON.stringify(originale[k]) !== JSON.stringify(modificato[k]));
  const giorni = Math.round((dataDa(modificato.data).getTime() - dataDa(originale.data).getTime()) / 86400000);
  return turni.map((x) => {
    if (x.id === originale.id) return modificato;
    if (!nellAmbito(x, originale, ambito)) return x;
    const y: Turno = { ...x };
    for (const k of cambiati) (y as unknown as Record<string, unknown>)[k] = modificato[k];
    if (giorni) {
      const d = dataDa(x.data);
      y.data = isoDa(new Date(d.getFullYear(), d.getMonth(), d.getDate() + giorni));
    }
    return y;
  });
}

/** Elimina un turno della serie, quelli dopo o tutta la serie */
export function eliminaSerie(turni: Turno[], originale: Turno, ambito: AmbitoSerie): Turno[] {
  return turni.filter((x) => !nellAmbito(x, originale, ambito));
}
