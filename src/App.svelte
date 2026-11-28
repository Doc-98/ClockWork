<script lang="ts">
  import { onMount } from 'svelte';
  import { registerSW } from 'virtual:pwa-register';
  import { dati } from './lib/dati.svelte';
  import { gcal } from './lib/gcal/stato.svelte';
  import { fonte } from './lib/turni/fonte.svelte';
  import { router } from './lib/router.svelte';
  import { chiediArchivioPersistente } from './lib/store';
  import { swipe, animaIngresso } from './lib/swipe';
  import { vista } from './lib/vista.svelte';
  import Nav from './components/Nav.svelte';
  import Benvenuto from './routes/Benvenuto.svelte';
  import Oggi from './routes/Oggi.svelte';
  import Mese from './routes/Mese.svelte';
  import FoglioTurni from './routes/FoglioTurni.svelte';
  import Rivedi from './routes/Rivedi.svelte';
  import TurnoView from './routes/Turno.svelte';
  import FoglioOre from './routes/FoglioOre.svelte';
  import Impostazioni from './routes/Impostazioni.svelte';
  import Personalizza from './routes/Personalizza.svelte';
  import Storico from './routes/Storico.svelte';
  import OrariVasca from './routes/OrariVasca.svelte';
  import CorsoView from './routes/Corso.svelte';

  let aggiornamento = $state<(() => Promise<void>) | undefined>();

  onMount(async () => {
    await Promise.all([dati.carica(), gcal.carica(), fonte.carica()]);
    dati.suCambioTurni(() => gcal.segnaModifica());
    // Foglio turni collegato: ricontrollo all'avvio e quando l'app torna in primo piano
    // (fonte decide se è il momento: mese nuovo o qualche ora dall'ultimo controllo)
    fonte.controlla(false);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') fonte.controlla(false);
    });
    chiediArchivioPersistente();
    const update = registerSW({
      onNeedRefresh() {
        aggiornamento = () => update(true);
      },
    });
  });

  // Schede principali, nell'ordine della barra in basso
  const SCHEDE = [
    { nome: 'oggi', href: () => '#/' },
    { nome: 'mese', href: () => vista.href('mese') },
    { nome: 'foglio', href: () => vista.href('foglio') },
  ] as const;
  const indiceScheda = (nome: string) => SCHEDE.findIndex((s) => s.nome === nome);

  let mainEl = $state<HTMLElement>();
  let schedaPrecedente = router.rotta.nome as string;
  $effect(() => {
    const nome = router.rotta.nome;
    const a = indiceScheda(schedaPrecedente);
    const b = indiceScheda(nome);
    if (mainEl && a >= 0 && b >= 0 && a !== b) animaIngresso(mainEl, b > a ? 1 : -1);
    schedaPrecedente = nome;
  });

  function vaiScheda(direzione: -1 | 1): boolean {
    const i = indiceScheda(router.rotta.nome);
    const dest = SCHEDE[i + direzione];
    if (i < 0 || !dest) return false;
    router.vai(dest.href(), true);
    return true;
  }

  // Gli assistenti si cercano nel foglio turni per nome; agli istruttori basta il nome per il foglio ore
  const configurato = $derived(!!dati.impostazioni.nome.trim() && (dati.impostazioni.profilo === 'istruttore' || dati.impostazioni.alias.length > 0));
  // La barra in basso c'è solo nelle tre schede: dalle altre pagine si esce con Indietro, Annulla o Salva
  const conNav = $derived(configurato && indiceScheda(router.rotta.nome) >= 0);
</script>

{#if aggiornamento}
  <div class="banner" role="status">
    <span>È disponibile una nuova versione.</span>
    <button class="btn btn-accent small-btn tap44" onclick={() => aggiornamento?.()}>Aggiorna</button>
  </div>
{/if}

{#if dati.erroreSalvataggio}
  <p class="msg err top-msg" role="alert">{dati.erroreSalvataggio}</p>
{/if}

<main class:con-nav={conNav} bind:this={mainEl} use:swipe={{ vai: vaiScheda, attivo: () => conNav && indiceScheda(router.rotta.nome) >= 0 }}>
  {#if !dati.pronto}
    <p class="lbl center">Caricamento…</p>
  {:else if !configurato}
    <Benvenuto />
  {:else if router.rotta.nome === 'oggi'}
    <Oggi />
  {:else if router.rotta.nome === 'mese'}
    <Mese rotta={router.rotta} />
  {:else if router.rotta.nome === 'foglio-turni'}
    <FoglioTurni />
  {:else if router.rotta.nome === 'rivedi'}
    {#key router.rotta}
      <Rivedi rotta={router.rotta} />
    {/key}
  {:else if router.rotta.nome === 'turno'}
    {#key router.rotta}
      <TurnoView rotta={router.rotta} />
    {/key}
  {:else if router.rotta.nome === 'foglio'}
    <FoglioOre rotta={router.rotta} />
  {:else if router.rotta.nome === 'storico'}
    <Storico />
  {:else if router.rotta.nome === 'impostazioni'}
    <Impostazioni />
  {:else if router.rotta.nome === 'personalizza'}
    <Personalizza />
  {:else if router.rotta.nome === 'orari-vasca'}
    <OrariVasca rotta={router.rotta} />
  {:else if router.rotta.nome === 'corso'}
    {#key router.rotta}
      <CorsoView rotta={router.rotta} />
    {/key}
  {/if}
</main>

{#if conNav}
  <Nav />
{/if}

<style>
  main {
    max-width: 480px;
    margin: 0 auto;
    padding: calc(env(safe-area-inset-top, 0px) + var(--space-20)) var(--space-20) calc(var(--safe-bottom) + 32px);
  }
  main.con-nav { padding-bottom: calc(var(--safe-bottom) + 96px); }
  .center { text-align: center; margin-top: 40vh; }
  .banner {
    position: sticky; top: 0; z-index: 30;
    display: flex; align-items: center; justify-content: space-between; gap: var(--space-12);
    padding: calc(env(safe-area-inset-top, 0px) + var(--space-10)) var(--space-20) var(--space-10);
    background: var(--cloro-soft); color: var(--cloro-ink); font-size: var(--text-md);
  }
  .small-btn { height: 36px; padding: 0 var(--space-14); font-size: var(--text-md); }
  .top-msg { max-width: 440px; margin: var(--space-12) auto 0; }
</style>
