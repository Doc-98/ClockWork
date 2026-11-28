import { describe, it, expect } from 'vitest';
import { CORSI_STAGIONE, chiusura, corsiConModifiche, corsiDelGiorno, giornoSettimana, quadroVasca, hm, ORARI_ATRIO } from './vasca';
import { dividi, pulisci } from './atrio';

const m = (t: string) => { const [h, x] = t.split(':').map(Number); return h * 60 + x; };

describe('orari della vasca', () => {
  it('giorni della settimana e chiusure', () => {
    expect(giornoSettimana('2026-12-01')).toBe(2);
    expect(giornoSettimana('2026-12-06')).toBe(7);
    expect(chiusura('2026-12-08')).toBe('Immacolata');
    expect(chiusura('2027-01-06')).toBe('Vacanze di Natale');
    expect(chiusura('2027-01-07')).toBeUndefined();
    expect(corsiDelGiorno('2026-12-08', CORSI_STAGIONE)).toEqual([]);
    expect(corsiDelGiorno('2027-07-06', CORSI_STAGIONE)).toEqual([]);
  });

  it('id unici e stabili', () => {
    expect(new Set(CORSI_STAGIONE.map((c) => c.id)).size).toBe(CORSI_STAGIONE.length);
  });

  it('martedì: in vasca, tornello e prossimi ingressi dei piccoli', () => {
    const oggi = corsiDelGiorno('2026-12-01', CORSI_STAGIONE);
    const q = quadroVasca(oggi, m('16:47'), ORARI_ATRIO[2]);
    // In vasca grande i Leoniani 16:10–16:55
    expect(q.inVasca && [hm(q.inVasca.inizio), hm(q.inVasca.fine)]).toEqual(['16:10', '16:55']);
    // Tornello delle 16:50 per le 17:00; la vasca piccola non passa dal tornello
    expect(hm(q.tornello!.ora)).toBe('16:50');
    // L'ambientamento in vasca alta va nello spogliatoio dei piccoli e non passa dal tornello
    expect(q.tornello!.corsi).not.toContain('Ambientamento vasca alta');
    expect(q.tornello!.corsi).toContain('Scuola nuoto');
    expect(hm(q.poi!)).toBe('17:40');
    // Spogliatoio piccoli: vasca piccola 16:55, ambientamento in vasca alta e Stella Marina alle 17:00
    expect(q.piccoli.map(hm)).toEqual(['16:55', '17:00']);
  });

  it('il tornello resta aperto fino all’inizio del corso; dopo l’ultimo ingresso non c’è più niente', () => {
    const oggi = corsiDelGiorno('2026-12-01', CORSI_STAGIONE);
    expect(hm(quadroVasca(oggi, m('16:55'), ORARI_ATRIO[2]).tornello!.ora)).toBe('16:50');
    const tardi = quadroVasca(oggi, m('19:00'), ORARI_ATRIO[2]);
    expect(tardi.tornello).toBeUndefined();
    // Il nuoto libero delle 19:30 è per adulti e fuori dal turno
    expect(tardi.piccoli).toEqual([]);
  });

  it('il sincro entra a orari suoi, anche dalla palestra', () => {
    const merc = corsiDelGiorno('2026-12-02', CORSI_STAGIONE);
    const q = quadroVasca(merc, m('18:45'), ORARI_ATRIO[3]);
    expect(hm(q.tornello!.ora)).toBe('18:50');
    expect(q.tornello!.corsi).toContain('Sincro Ragazze');
  });

  it('correzioni dell’utente: modifica, togli, aggiungi', () => {
    const c = CORSI_STAGIONE.find((x) => x.giorno === 3 && x.nome === 'Sincro Ragazze')!;
    const tolto = CORSI_STAGIONE.find((x) => x.giorno === 2 && x.inizio === m('18:40'))!;
    const tutti = corsiConModifiche({
      modificati: { [c.id]: { tornello: false }, [tolto.id]: { tolto: true } },
      aggiunti: [{ id: 'u-1', giorno: 2, inizio: m('18:30'), fine: m('19:15'), nome: 'Recupero', vasca: 'piccola', tornello: false, piccoli: true }],
    });
    expect(tutti.find((x) => x.id === c.id)?.tornello).toBe(false);
    expect(tutti.some((x) => x.id === tolto.id)).toBe(false);
    const q = quadroVasca(corsiDelGiorno('2026-12-01', tutti), m('18:00'), ORARI_ATRIO[2]);
    expect(q.piccoli.map(hm)).toEqual(['18:30']);
    expect(q.tornello).toBeUndefined();
  });
});

describe('quaderno dell’atrio', () => {
  const v = (id: string, data: string, fatta?: string) => ({ id, data, fatta });
  it('aperte (anche dei giorni passati), in programma e fatte di recente', () => {
    const d = dividi([v('a', '2026-11-30'), v('b', '2026-12-01'), v('c', '2026-12-08'), v('d', '2026-11-20', '2026-11-28'), v('e', '2026-11-01', '2026-11-02')], '2026-12-01');
    expect(d.aperte.map((x) => x.id)).toEqual(['a', 'b']);
    expect(d.future.map((x) => x.id)).toEqual(['c']);
    expect(d.fatte.map((x) => x.id)).toEqual(['d']);
    expect(pulisci([v('e', '2026-09-01', '2026-09-02'), v('f', '2026-09-01')], '2026-12-01').map((x) => x.id)).toEqual(['f']);
  });
});
