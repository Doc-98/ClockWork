<script lang="ts">
  import { untrack } from 'svelte';
  import { dati } from '../lib/dati.svelte';
  import { router, type Rotta } from '../lib/router.svelte';
  import { isoDa } from '../lib/model';
  import { ANTICIPO_TORNELLO, CORSI_STAGIONE, NOMI_GIORNI, ORARI_VASCA_VUOTI, STAGIONE, giornoSettimana, hm } from '../lib/vasca';
  import Icona from '../components/Icona.svelte';

  /** Gli orari della piscina un giorno alla volta, con le tue correzioni */
  let { rotta }: { rotta: Extract<Rotta, { nome: 'orari-vasca' }> } = $props();

  let giorno = $state(untrack(() => rotta.giorno) ?? giornoSettimana(isoDa(new Date())));
  const delGiorno = $derived(dati.corsi.filter((c) => c.giorno === giorno));
  const base = new Set(CORSI_STAGIONE.map((c) => c.id));
  const tag = (id: string) => (!base.has(id) ? 'aggiunto' : dati.orariVasca.modificati[id] ? 'modificato' : '');
  const VASCA = { grande: 'Vasca grande', piccola: 'Vasca piccola', palestra: 'Palestra' } as const;
  const nModifiche = $derived(Object.keys(dati.orariVasca.modificati).length + dati.orariVasca.aggiunti.length);

  let conferma = $state(false);
  function ripristina() {
    if (!conferma) return (conferma = true);
    dati.setOrariVasca({ ...ORARI_VASCA_VUOTI });
    conferma = false;
  }
  function scegli(g: number) {
    giorno = g;
    router.vai(`#/orari-vasca?g=${g}`, true);
  }
</script>

<section class="page">
  <header class="bar">
    <button class="link" onclick={() => router.indietro('#/impostazioni')}><Icona nome="sx" /> Indietro</button>
    <h1>Orari della vasca</h1>
    <span></span>
  </header>

  <p class="muted small nomargin">Orari della stagione {STAGIONE.nome}, già inclusi nell'app. Se qualcosa cambia, tocca un corso per correggerlo.</p>

  <div class="giorni" role="group" aria-label="Giorno">
    {#each NOMI_GIORNI as n, i (n)}
      <button class="scelta" aria-pressed={giorno === i + 1} aria-label={n} onclick={() => scegli(i + 1)}>{n[0]}</button>
    {/each}
  </div>

  {#if delGiorno.length}
    <div class="card elenco">
      {#each delGiorno as c (c.id)}
        <a class="riga" href={`#/corso/${encodeURIComponent(c.id)}?g=${giorno}`}>
          <span class="m ora">{hm(c.inizio)}–{hm(c.fine)}</span>
          <span class="txt">
            <span class="nome">{c.nome}</span>
            <span class="small muted">{VASCA[c.vasca]}{c.adulti ? ' · adulti' : !c.tornello ? ' · no tornello' : ''}</span>
          </span>
          {#if tag(c.id)}<span class="tag" class:t-warn={tag(c.id) === 'modificato'} class:t-soft={tag(c.id) === 'aggiunto'}>{tag(c.id)}</span>{/if}
        </a>
      {/each}
    </div>
  {:else}
    <p class="card muted small vuoto">Nessun corso di {NOMI_GIORNI[giorno - 1].toLowerCase()}.</p>
  {/if}

  <a class="btn btn-secondary aggiungi" href={`#/corso/nuovo?g=${giorno}`}><Icona nome="piu" /> Aggiungi un corso di {NOMI_GIORNI[giorno - 1].toLowerCase()}</a>

  <p class="muted small nomargin">Il tornello apre {ANTICIPO_TORNELLO} minuti prima di ogni corso che ci passa.</p>
  {#if nModifiche}
    <button class="link ripristina" onclick={ripristina}>{conferma ? `Tocca di nuovo: tolgo ${nModifiche === 1 ? 'la tua modifica' : `le tue ${nModifiche} modifiche`}` : 'Ripristina gli orari originali'}</button>
  {/if}
</section>

<style>
  .giorni { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: var(--space-4); }
  .scelta { min-height: 44px; border-radius: var(--radius-md); border: 1px solid var(--line-strong); background: var(--surface); font: inherit; font-size: var(--text-sm); font-weight: 600; color: var(--ink); cursor: pointer; }
  .scelta[aria-pressed='true'] { border: 2px solid var(--cloro); background: var(--cloro-soft); color: var(--cloro-ink); }
  .elenco { padding: 0; overflow: hidden; }
  .riga { display: grid; grid-template-columns: 96px minmax(0, 1fr) auto; gap: var(--space-10); align-items: center; min-height: 52px; padding: var(--space-6) var(--space-14); color: var(--ink); text-decoration: none; }
  .riga + .riga { border-top: 1px solid var(--line-soft); }
  .ora { font-size: var(--text-md); white-space: nowrap; }
  .txt { display: flex; flex-direction: column; min-width: 0; }
  .txt > span { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .nome { font-size: var(--text-md); font-weight: 600; }
  .vuoto { margin: 0; padding: var(--space-16); }
  .aggiungi { border-style: dashed; text-decoration: none; }
  .aggiungi :global(.ic) { width: 20px; height: 20px; }
  .ripristina { align-self: flex-start; }
</style>
