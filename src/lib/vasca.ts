/**
 * Orari della piscina della Leone XIII per la stagione 2026/27, dal sito (pagine Piscina e Nuoto
 * sincronizzato), più i giorni di chiusura. Servono alla pagina Oggi in atrio (chi è in vasca, quando
 * apre il tornello, quando entrano i piccoli) e al modulo delle richieste dei genitori.
 * L'utente può correggere, togliere o aggiungere corsi: le modifiche stanno in `OrariVasca`.
 */

/** Dove si svolge un corso. La palestra (sincro a secco) passa comunque dal tornello per cambiarsi. */
export type Vasca = 'grande' | 'piccola' | 'palestra';

export interface Corso {
  id: string;
  /** 1 = lunedì … 7 = domenica */
  giorno: number;
  /** minuti dalla mezzanotte */
  inizio: number;
  fine: number;
  nome: string;
  vasca: Vasca;
  /** Entra dal tornello, 10 minuti prima dell'inizio */
  tornello: boolean;
  /** Si cambia nello spogliatoio dei piccoli */
  piccoli?: boolean;
  /** Corso per adulti: utile alle richieste, non serve sorvegliarne ingresso e uscita */
  adulti?: boolean;
}

/** Le correzioni dell'utente agli orari della stagione */
export interface OrariVasca {
  modificati: Record<string, Partial<Omit<Corso, 'id'>> & { tolto?: boolean }>;
  aggiunti: Corso[];
}

export const ORARI_VASCA_VUOTI: OrariVasca = { modificati: {}, aggiunti: [] };

/** Il tornello apre 10 minuti prima di ogni corso */
export const ANTICIPO_TORNELLO = 10;

export const STAGIONE = { nome: '2026/27', da: '2026-09-14', a: '2027-05-30' };

export const NOMI_GIORNI = ['Lunedì', 'Martedì', 'Mercoledì', 'Giovedì', 'Venerdì', 'Sabato', 'Domenica'];

/** Orari del turno in atrio per giorno (1 = lunedì): quando non c'è un turno importato per oggi */
export const ORARI_ATRIO: Record<number, [number, number]> = {
  1: [m('15:45'), m('19:15')],
  2: [m('15:00'), m('19:15')],
  3: [m('15:00'), m('19:15')],
  4: [m('15:45'), m('19:15')],
  5: [m('15:00'), m('19:15')],
  6: [m('9:30'), m('13:30')],
};

/** Giorni di chiusura della stagione 2026/27 (estremi compresi) */
export const CHIUSURE: { da: string; a: string; motivo: string }[] = [
  { da: '2026-11-01', a: '2026-11-01', motivo: 'Ognissanti' },
  { da: '2026-12-07', a: '2026-12-07', motivo: 'Sant’Ambrogio' },
  { da: '2026-12-08', a: '2026-12-08', motivo: 'Immacolata' },
  { da: '2026-12-24', a: '2027-01-06', motivo: 'Vacanze di Natale' },
  { da: '2027-02-13', a: '2027-02-14', motivo: 'Carnevale' },
  { da: '2027-03-25', a: '2027-03-30', motivo: 'Vacanze di Pasqua' },
  { da: '2027-04-25', a: '2027-04-25', motivo: 'Festa della Liberazione' },
  { da: '2027-05-01', a: '2027-05-02', motivo: 'Festa del lavoro' },
  { da: '2027-06-02', a: '2027-06-02', motivo: 'Festa della Repubblica' },
];

function m(t: string): number {
  const [h, mm] = t.split(':').map(Number);
  return h * 60 + mm;
}

const slug = (s: string) => s.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** Un corso in più giorni e orari; l'id è stabile (giorno, ora, nome), così le correzioni dell'utente restano agganciate */
function corsi(giorni: number[], inizi: string[], durata: number, nome: string, vasca: Vasca, extra: Partial<Corso> = {}): Corso[] {
  return giorni.flatMap((g) => inizi.map((i) => ({ id: `${g}-${m(i)}-${slug(nome)}`, giorno: g, inizio: m(i), fine: m(i) + durata, nome, vasca, tornello: vasca !== 'piccola', ...extra })));
}

// Scuola nuoto: i livelli che entrano alla stessa ora diventano un corso solo (al tornello entrano insieme)
const LIVELLI: { nome: string; orari: Record<number, string[]> }[] = [
  { nome: 'Stella Marina', orari: { 1: ['17:00', '17:50'], 2: ['17:00', '17:50'], 3: ['15:20'], 4: ['17:00', '17:50'], 5: ['15:20', '16:10', '17:00', '17:50'], 6: ['9:45', '10:35', '11:25', '12:15'] } },
  { nome: 'Delfini', orari: { 1: ['17:00', '17:50'], 2: ['17:00', '17:50'], 3: ['15:20', '17:50'], 4: ['17:00', '17:50'], 5: ['15:20', '16:10', '17:00', '17:50'], 6: ['9:45', '10:35', '11:25', '12:15'] } },
  { nome: 'Delfino Nero', orari: { 1: ['17:50', '18:40'], 2: ['17:50'], 3: ['17:00'], 4: ['17:50', '18:40'], 5: ['16:10', '17:50'], 6: ['10:35', '12:15'] } },
  { nome: 'Squalo', orari: { 1: ['18:40'], 2: ['18:40'], 3: ['14:30', '18:40'], 4: ['18:40'], 5: ['14:30', '18:40'], 6: ['13:00'] } },
  { nome: 'Master Junior', orari: { 1: ['18:40'], 2: ['18:40'], 4: ['18:40'], 5: ['14:30', '18:40'], 6: ['14:00'] } },
];

function scuolaNuoto(): Corso[] {
  // La Stella Marina si cambia nello spogliatoio dei piccoli e non passa dal tornello: corso a sé
  const stella = LIVELLI.find((l) => l.nome === 'Stella Marina')!;
  const piccoli = Object.entries(stella.orari).flatMap(([g, inizi]) => corsi([Number(g)], inizi, 45, 'Scuola nuoto (Stella Marina)', 'grande', { piccoli: true, tornello: false }));
  const perOra = new Map<string, string[]>();
  for (const l of LIVELLI) {
    if (l === stella) continue;
    for (const [g, inizi] of Object.entries(l.orari)) {
      for (const i of inizi) {
        const k = `${g}|${i}`;
        perOra.set(k, [...(perOra.get(k) ?? []), l.nome]);
      }
    }
  }
  return [...piccoli, ...[...perOra.entries()].flatMap(([k, livelli]) => {
    const [g, i] = k.split('|');
    return corsi([Number(g)], [i], 45, `Scuola nuoto (${livelli.join(', ')})`, 'grande');
  })];
}

const adulti = { tornello: false, adulti: true };
/** L'ambientamento in vasca alta è per bambini che non vanno ancora a scuola: spogliatoio dei piccoli, niente tornello */
const AMB_ALTA = { piccoli: true, tornello: false };

/** Tutti i corsi della stagione come sono sul sito */
export const CORSI_STAGIONE: Corso[] = [
  // Acquababy: vasca piccola, 30 minuti; l'anno è quello di nascita
  ...corsi([1], ['8:50'], 30, 'Acquababy (nati 2024)', 'piccola'), ...corsi([1], ['9:20'], 30, 'Acquababy (nati 2025)', 'piccola'), ...corsi([1], ['9:50'], 30, 'Acquababy (nati 2026)', 'piccola'),
  ...corsi([2], ['8:50'], 30, 'Acquababy (nati 2025)', 'piccola'), ...corsi([2], ['9:20'], 30, 'Acquababy (nati 2024)', 'piccola'), ...corsi([2], ['9:50'], 30, 'Acquababy (nati 2026)', 'piccola'),
  ...corsi([4], ['8:20'], 30, 'Acquababy (nati 2024)', 'piccola'), ...corsi([4], ['8:50', '9:50'], 30, 'Acquababy (nati 2026)', 'piccola'), ...corsi([4], ['9:20'], 30, 'Acquababy (nati 2025)', 'piccola'),
  ...corsi([6], ['8:00', '9:00', '18:30'], 30, 'Acquababy (nati 2026)', 'piccola'), ...corsi([6], ['8:30', '9:30', '17:00', '18:00'], 30, 'Acquababy (nati 2024)', 'piccola'), ...corsi([6], ['10:00', '17:30'], 30, 'Acquababy (nati 2025)', 'piccola'),
  ...corsi([7], ['9:00', '10:30'], 30, 'Acquababy (nati 2024)', 'piccola'), ...corsi([7], ['9:30', '10:00'], 30, 'Acquababy (nati 2026)', 'piccola'), ...corsi([7], ['11:00'], 30, 'Acquababy (nati 2025)', 'piccola'),
  // Ambientamento in vasca piccola: 40 minuti
  ...[[1, '16:55'], [2, '16:10'], [3, '17:40'], [4, '16:55'], [5, '15:25'], [6, '11:50']].flatMap(([g, i]) => corsi([g as number], [i as string], 40, 'Ambientamento vasca piccola (nati 2022)', 'piccola', { piccoli: true })),
  ...[[1, '17:40'], [2, '16:55'], [2, '17:40'], [3, '15:25'], [3, '16:55'], [4, '16:10'], [4, '17:40'], [5, '16:55'], [5, '17:40'], [6, '10:30'], [6, '11:10'], [7, '11:30']]
    .flatMap(([g, i]) => corsi([g as number], [i as string], 40, 'Ambientamento vasca piccola (nati 2023)', 'piccola', { piccoli: true })),
  // Ambientamento in vasca alta: 45 minuti
  ...corsi([1, 2], ['8:10', '17:00'], 45, 'Ambientamento vasca alta', 'grande', AMB_ALTA),
  ...corsi([3], ['14:30', '17:00'], 45, 'Ambientamento vasca alta', 'grande', AMB_ALTA),
  ...corsi([4], ['17:00'], 45, 'Ambientamento vasca alta', 'grande', AMB_ALTA),
  ...corsi([5], ['15:20', '17:00'], 45, 'Ambientamento vasca alta', 'grande', AMB_ALTA),
  ...corsi([6], ['9:00', '9:45', '11:30'], 45, 'Ambientamento vasca alta', 'grande', AMB_ALTA),
  ...scuolaNuoto(),
  ...corsi([5], ['13:45'], 90, 'Acquagol', 'grande'),
  ...corsi([3], ['14:30'], 90, 'Propaganda FIN (nati 2013–2004)', 'grande'),
  ...corsi([3], ['17:00'], 90, 'Propaganda FIN (nati 2018–2014)', 'grande'),
  ...corsi([1, 3, 4, 5], ['16:10'], 45, 'Nuoto Leoniani infanzia', 'grande'),
  ...corsi([1, 2, 3, 4], ['16:10'], 45, 'Nuoto Leoniani primaria', 'grande'),
  ...corsi([5], ['13:40'], 45, 'Nuoto Leoniani secondaria', 'grande'),
  // Nuoto sincronizzato: entra a orari suoi; alcune sedute sono in palestra
  ...corsi([1], ['19:00'], 90, 'Sincro Junior', 'palestra'),
  ...corsi([3], ['17:00'], 60, 'Sincro Scuola Sincro', 'grande'), ...corsi([3], ['18:00'], 90, 'Sincro Junior', 'grande'),
  ...corsi([3], ['18:30'], 60, 'Sincro Esordienti A', 'grande'), ...corsi([3], ['19:00'], 60, 'Sincro Ragazze', 'palestra'),
  ...corsi([4], ['18:35'], 60, 'Sincro Scuola Sincro', 'grande'),
  ...corsi([5], ['18:00'], 90, 'Sincro Esordienti A', 'palestra'), ...corsi([5], ['18:35'], 60, 'Sincro Ragazze', 'grande'),
  ...corsi([6], ['13:00'], 60, 'Sincro Scuola Sincro', 'grande'), ...corsi([6], ['13:30'], 150, 'Sincro Ragazze', 'grande'),
  ...corsi([6], ['14:00'], 90, 'Sincro Esordienti A', 'grande'), ...corsi([6], ['15:30'], 150, 'Sincro Junior', 'grande'),
  // Adulti. Nuoto libero: dove il sito dà due orari si prende la fascia più ampia
  ...corsi([1, 2, 4], ['7:00', '8:00'], 60, 'Nuoto libero', 'grande', adulti), ...corsi([1, 2, 4], ['9:00'], 80, 'Nuoto libero', 'grande', adulti),
  ...corsi([1, 2, 4], ['12:20'], 65, 'Nuoto libero', 'grande', adulti), ...corsi([1, 2, 4], ['13:25'], 60, 'Nuoto libero', 'grande', adulti),
  ...corsi([3], ['7:00', '13:25'], 60, 'Nuoto libero', 'grande', adulti), ...corsi([5], ['7:00'], 60, 'Nuoto libero', 'grande', adulti), ...corsi([5], ['12:00'], 80, 'Nuoto libero', 'grande', adulti),
  ...corsi([1, 2, 3, 4, 5], ['19:30'], 50, 'Nuoto libero', 'grande', adulti), ...corsi([1, 2, 3, 4, 5], ['20:20'], 55, 'Nuoto libero', 'grande', adulti),
  ...corsi([6], ['8:00'], 100, 'Nuoto libero', 'grande', adulti), ...corsi([6], ['18:05'], 85, 'Nuoto libero', 'grande', adulti), ...corsi([6], ['19:30'], 90, 'Nuoto libero', 'grande', adulti),
  ...corsi([7], ['8:00'], 270, 'Nuoto libero', 'grande', adulti),
  ...corsi([1, 4], ['7:00', '8:00', '8:50', '20:20'], 45, 'Easy Master', 'grande', adulti), ...corsi([2], ['7:00', '8:00', '8:50'], 45, 'Easy Master', 'grande', adulti), ...corsi([3, 5], ['7:00'], 45, 'Easy Master', 'grande', adulti),
  ...corsi([1, 4], ['8:00', '8:50', '9:35'], 45, 'Nuoto adulti intermedio', 'grande', adulti), ...corsi([2], ['8:00', '8:50', '20:20'], 45, 'Nuoto adulti intermedio', 'grande', adulti), ...corsi([6], ['8:00'], 45, 'Nuoto adulti intermedio', 'grande', adulti),
  ...corsi([1, 4], ['7:00', '8:00', '8:50'], 45, 'Nuoto adulti avanzato', 'grande', adulti), ...corsi([2], ['7:00', '8:00', '8:50', '9:35'], 45, 'Nuoto adulti avanzato', 'grande', adulti), ...corsi([6], ['8:00'], 45, 'Nuoto adulti avanzato', 'grande', adulti),
  ...corsi([2, 4], ['9:35'], 45, 'Nuoto adulti base', 'grande', adulti),
  ...corsi([1], ['13:25', '19:30'], 45, 'AquaFitness', 'grande', adulti), ...corsi([2], ['12:35', '13:25'], 45, 'AquaFitness', 'grande', adulti), ...corsi([3], ['20:20'], 45, 'AquaFitness', 'grande', adulti),
  ...corsi([4], ['13:25'], 45, 'AquaFitness', 'grande', adulti), ...corsi([5], ['12:35', '19:30'], 45, 'AquaFitness', 'grande', adulti), ...corsi([6], ['9:00'], 45, 'AquaFitness', 'grande', adulti),
].sort((a, b) => a.giorno - b.giorno || a.inizio - b.inizio || a.nome.localeCompare(b.nome));

/** I corsi della stagione con le correzioni dell'utente */
export function corsiConModifiche(o: OrariVasca = ORARI_VASCA_VUOTI): Corso[] {
  return [
    ...CORSI_STAGIONE.filter((c) => !o.modificati[c.id]?.tolto).map((c) => {
      const { tolto: _t, ...mod } = o.modificati[c.id] ?? {};
      return { ...c, ...mod };
    }),
    ...o.aggiunti,
  ].sort((a, b) => a.giorno - b.giorno || a.inizio - b.inizio || a.nome.localeCompare(b.nome));
}

/** 1 = lunedì … 7 = domenica, da una data YYYY-MM-DD */
export function giornoSettimana(iso: string): number {
  const d = new Date(`${iso}T12:00:00`);
  return ((d.getDay() + 6) % 7) + 1;
}

/** Il motivo della chiusura della piscina in quella data, se è chiusa */
export function chiusura(iso: string): string | undefined {
  return CHIUSURE.find((c) => iso >= c.da && iso <= c.a)?.motivo;
}

/** I corsi di una data: niente fuori stagione o nei giorni di chiusura */
export function corsiDelGiorno(iso: string, tutti: Corso[]): Corso[] {
  if (iso < STAGIONE.da || iso > STAGIONE.a || chiusura(iso)) return [];
  const g = giornoSettimana(iso);
  return tutti.filter((c) => c.giorno === g);
}

export const hm = (x: number) => `${Math.floor(x / 60)}:${String(x % 60).padStart(2, '0')}`;

export interface QuadroVasca {
  /** Chi è in vasca grande adesso: dall'inizio del primo alla fine dell'ultimo corso in acqua */
  inVasca?: { inizio: number; fine: number };
  /** Prossima apertura del tornello e per quali corsi */
  tornello?: { ora: number; corsi: string[] };
  /** L'apertura dopo, se c'è */
  poi?: number;
  /** I prossimi ingressi nello spogliatoio dei piccoli (quelli sfalsati di pochi minuti insieme) */
  piccoli: number[];
}

/**
 * Cosa succede in vasca all'ora `ora` (minuti), considerando i corsi di oggi che toccano la finestra
 * del turno in atrio (in vasca dopo l'inizio, o tornello prima della fine). Gli adulti non contano.
 */
export function quadroVasca(oggi: Corso[], ora: number, finestra?: [number, number]): QuadroVasca {
  const utili = corsiDelTurno(oggi, finestra);
  const grande = utili.filter((c) => c.vasca === 'grande' && c.inizio <= ora && ora < c.fine);
  const aperture = [...new Set(utili.filter((c) => c.tornello).map((c) => c.inizio - ANTICIPO_TORNELLO))].sort((a, b) => a - b);
  // Il tornello resta «aperto» finché non inizia il corso
  const prossima = aperture.find((t) => t + ANTICIPO_TORNELLO > ora);
  const poi = prossima === undefined ? undefined : aperture.find((t) => t > prossima);
  const piccoli = utili.filter((c) => c.piccoli && c.inizio > ora);
  const primo = piccoli.length ? Math.min(...piccoli.map((c) => c.inizio)) : undefined;
  return {
    inVasca: grande.length ? { inizio: Math.min(...grande.map((c) => c.inizio)), fine: Math.max(...grande.map((c) => c.fine)) } : undefined,
    tornello: prossima === undefined ? undefined : {
      ora: prossima,
      corsi: [...new Set(utili.filter((c) => c.tornello && c.inizio - ANTICIPO_TORNELLO === prossima).map((c) => c.nome.replace(/ \(.*\)$/, '')))],
    },
    poi,
    piccoli: primo === undefined ? [] : [...new Set(piccoli.filter((c) => c.inizio <= primo + 10).map((c) => c.inizio))].sort((a, b) => a - b),
  };
}

/** I corsi per bambini che toccano il turno in atrio */
export function corsiDelTurno(oggi: Corso[], finestra?: [number, number]): Corso[] {
  return oggi.filter((c) => !c.adulti && (!finestra || (c.fine > finestra[0] && c.inizio - ANTICIPO_TORNELLO < finestra[1])));
}
