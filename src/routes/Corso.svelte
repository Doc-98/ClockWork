<script lang="ts">
  import { untrack } from 'svelte';
  import { dati } from '../lib/dati.svelte';
  import { router, type Rotta } from '../lib/router.svelte';
  import { nuovoId } from '../lib/model';
  import { ANTICIPO_TORNELLO, CORSI_STAGIONE, NOMI_GIORNI, STAGIONE, hm, type Corso, type Vasca } from '../lib/vasca';

  /** Correggi, togli o aggiungi un corso degli orari della vasca */
  let { rotta }: { rotta: Extract<Rotta, { nome: 'corso' }> } = $props();
  // La schermata viene ricreata a ogni cambio di rotta (vedi {#key} in App): basta il valore iniziale
  const r = untrack(() => rotta);

  const originale = CORSI_STAGIONE.find((c) => c.id === r.id);
  const esistente = dati.corsi.find((c) => c.id === r.id);
  const aggiunto = !!esistente && !originale;

  const aMinuti = (s: string) => {
    const [h, m] = s.split(':').map(Number);
    return h * 60 + m;
  };
  const aOra = (x: number) => hm(x).padStart(5, '0');

  let nome = $state(esistente?.nome ?? '');
  let giorno = $state(esistente?.giorno ?? r.giorno ?? 1);
  let inizio = $state(esistente ? aOra(esistente.inizio) : '');
  let fine = $state(esistente ? aOra(esistente.fine) : '');
  let vasca = $state<Vasca>(esistente?.vasca ?? 'grande');
  let tornello = $state(esistente?.tornello ?? true);
  let piccoli = $state(!!esistente?.piccoli);

  const VASCHE: { id: Vasca; nome: string }[] = [
    { id: 'grande', nome: 'Vasca grande' },
    { id: 'piccola', nome: 'Vasca piccola' },
    { id: 'palestra', nome: 'Palestra' },
  ];
  // La vasca piccola di solito non passa dal tornello: lo propongo cambiando «Dove»
  function scegliVasca(v: Vasca) {
    if (v === vasca) return;
    vasca = v;
    tornello = v !== 'piccola';
  }

  const corso = $derived<Corso | undefined>(
    nome.trim() && inizio && fine && aMinuti(fine) > aMinuti(inizio)
      ? { id: esistente?.id ?? `u-${nuovoId()}`, giorno, inizio: aMinuti(inizio), fine: aMinuti(fine), nome: nome.trim(), vasca, tornello, ...(piccoli ? { piccoli: true } : {}), ...(esistente?.adulti ? { adulti: true } : {}) }
      : undefined,
  );
  const errore = $derived(inizio && fine && aMinuti(fine) <= aMinuti(inizio) ? 'La fine deve venire dopo l’inizio.' : '');
  const firma = (c?: Partial<Corso>) => JSON.stringify(c ? [c.nome, c.giorno, c.inizio, c.fine, c.vasca, c.tornello, !!c.piccoli] : null);
  const cambiato = $derived(!esistente || firma(corso) !== firma(esistente));

  const indietro = () => router.indietro(`#/orari-vasca?g=${giorno}`);

  function salva() {
    if (!corso || !cambiato) return;
    const o = $state.snapshot(dati.orariVasca);
    if (originale) {
      // Ricordo solo i campi diversi dal sito: se torna uguale all'originale la modifica sparisce
      const diff: Partial<Corso> = {};
      for (const k of ['nome', 'giorno', 'inizio', 'fine', 'vasca', 'tornello', 'piccoli'] as const) {
        if ((corso[k] ?? false) !== (originale[k] ?? false)) (diff as Record<string, unknown>)[k] = corso[k] ?? false;
      }
      const modificati = { ...o.modificati };
      if (Object.keys(diff).length) modificati[originale.id] = diff;
      else delete modificati[originale.id];
      dati.setOrariVasca({ ...o, modificati });
    } else if (aggiunto) {
      dati.setOrariVasca({ ...o, aggiunti: o.aggiunti.map((c) => (c.id === corso.id ? corso : c)) });
    } else {
      dati.setOrariVasca({ ...o, aggiunti: [...o.aggiunti, corso] });
    }
    indietro();
  }

  function togli() {
    const o = $state.snapshot(dati.orariVasca);
    if (originale) dati.setOrariVasca({ ...o, modificati: { ...o.modificati, [originale.id]: { tolto: true } } });
    else if (aggiunto) dati.setOrariVasca({ ...o, aggiunti: o.aggiunti.filter((c) => c.id !== esistente!.id) });
    indietro();
  }

  function rimettiOriginale() {
    if (!originale) return;
    const o = $state.snapshot(dati.orariVasca);
    const { [originale.id]: _, ...modificati } = o.modificati;
    dati.setOrariVasca({ ...o, modificati });
    indietro();
  }
</script>

<section class="page">
  <header class="bar">
    <button class="link" onclick={indietro}>Annulla</button>
    <h1>{esistente ? 'Corso' : 'Nuovo corso'}</h1>
    <button class="link" disabled={!corso || !cambiato} onclick={salva}>Salva</button>
  </header>

  {#if r.id && !esistente}
    <p class="msg err">Questo corso non c'è più negli orari.</p>
  {/if}

  <label class="field"><span class="lbl">Nome</span><input class="inp" bind:value={nome} placeholder="es. Lezione di recupero" /></label>

  <div class="field">
    <span class="lbl">Giorno e orario</span>
    <div class="orario">
      <select class="inp" bind:value={giorno} aria-label="Giorno">
        {#each NOMI_GIORNI as n, i (n)}<option value={i + 1}>{n}</option>{/each}
      </select>
      <input class="inp m" type="time" bind:value={inizio} aria-label="Inizio" />
      <input class="inp m" type="time" bind:value={fine} aria-label="Fine" />
    </div>
    {#if errore}<p class="msg err nomargin">{errore}</p>{/if}
  </div>

  <div class="field">
    <span class="lbl" id="lbl-dove">Dove</span>
    <div class="seg" style="grid-template-columns: repeat(3, minmax(0, 1fr))" role="group" aria-labelledby="lbl-dove">
      {#each VASCHE as v (v.id)}<button aria-pressed={vasca === v.id} onclick={() => scegliVasca(v.id)}>{v.nome}</button>{/each}
    </div>
  </div>

  <div class="card voci">
    <label class="voce">
      <span class="voce-txt">
        <span class="voce-nome">Passa dal tornello</span>
        <span class="voce-val"><span>{tornello && inizio ? `Tornello alle ${hm(aMinuti(inizio) - ANTICIPO_TORNELLO)}, ${ANTICIPO_TORNELLO} minuti prima` : 'Non compare in «Tornello»'}</span></span>
      </span>
      <button class="switch" role="switch" aria-checked={tornello} aria-label="Passa dal tornello" onclick={() => (tornello = !tornello)}><span></span></button>
    </label>
    <label class="voce">
      <span class="voce-txt">
        <span class="voce-nome">Spogliatoio dei piccoli</span>
        <span class="voce-val"><span>Compare in «Piccoli» tra i prossimi ingressi</span></span>
      </span>
      <button class="switch" role="switch" aria-checked={piccoli} aria-label="Spogliatoio dei piccoli" onclick={() => (piccoli = !piccoli)}><span></span></button>
    </label>
  </div>
  <p class="muted small nomargin">Spento «Passa dal tornello», il corso resta nell'elenco delle richieste ma non compare in «Tornello».</p>

  {#if esistente}
    <div class="piede">
      <span class="muted small">{originale ? `Dal sito della Leone XIII · stagione ${STAGIONE.nome}` : 'Aggiunto da te'}</span>
      {#if originale && dati.orariVasca.modificati[originale.id]}
        <button class="btn btn-secondary" onclick={rimettiOriginale}>Rimetti com'era sul sito</button>
      {/if}
      <button class="btn btn-secondary togli" onclick={togli}>Togli questo corso</button>
    </div>
  {/if}
</section>

<style>
  .orario { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--space-8); }
  .orario select { grid-column: 1 / -1; }
  .orario .inp { min-width: 0; }
  .voce .voce-val > span { white-space: normal; }
  .piede { display: flex; flex-direction: column; gap: var(--space-10); margin-top: var(--space-8); }
  .togli { color: var(--danger); }
</style>
