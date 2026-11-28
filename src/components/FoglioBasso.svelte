<script lang="ts">
  import type { Snippet } from 'svelte';

  /**
   * Pannello che sale dal basso, con velo. Si chiude toccando fuori, con Esc, o trascinando verso
   * il basso la maniglia (o l'intestazione).
   */
  let { titolo, sotto, chiudi, children }: { titolo: string; sotto?: string; chiudi: () => void; children: Snippet } = $props();
  const id = `fb-${Math.random().toString(36).slice(2, 8)}`;

  let dy = $state(0);
  let trascino = $state(false);
  let inizioY = 0;
  let inizioT = 0;

  function giu(e: PointerEvent) {
    trascino = true;
    inizioY = e.clientY;
    inizioT = e.timeStamp;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  }
  function muovi(e: PointerEvent) {
    if (trascino) dy = Math.max(0, e.clientY - inizioY);
  }
  function su(e: PointerEvent) {
    if (!trascino) return;
    trascino = false;
    // Chiude se trascinato abbastanza, o con un colpo veloce verso il basso
    const veloce = dy > 40 && dy / Math.max(1, e.timeStamp - inizioT) > 0.5;
    if (dy > 110 || veloce) chiudi();
    else dy = 0;
  }
</script>

<svelte:window onkeydown={(e) => e.key === 'Escape' && chiudi()} />

<div class="velo" role="presentation" onclick={chiudi} style:opacity={Math.max(0.2, 1 - dy / 400)}></div>
<div class="foglio-basso" class:trascino role="dialog" aria-modal="true" aria-labelledby={id} style:transform={dy ? `translateY(${dy}px)` : undefined}>
  <div class="presa" onpointerdown={giu} onpointermove={muovi} onpointerup={su} onpointercancel={su} role="presentation">
    <div class="maniglia" aria-hidden="true"></div>
    <div class="testa">
      <h2 {id}>{titolo}</h2>
      {#if sotto}<span class="muted small">{sotto}</span>{/if}
    </div>
  </div>
  <button class="sr" onclick={chiudi}>Chiudi</button>
  {@render children()}
</div>

<style>
  .velo { position: fixed; inset: 0; z-index: 40; background: rgb(0 0 0 / 0.35); }
  .foglio-basso { position: fixed; left: 0; right: 0; bottom: 0; z-index: 41; max-width: 480px; margin: 0 auto; max-height: 92dvh; overflow-y: auto; overscroll-behavior: contain; box-sizing: border-box;
    display: flex; flex-direction: column; gap: var(--space-14); padding: 0 var(--space-20) calc(var(--safe-bottom, 0px) + var(--space-20));
    border-radius: var(--radius-xl) var(--radius-xl) 0 0; background: var(--carta); transition: transform 0.2s ease-out; }
  .foglio-basso.trascino { transition: none; }
  .presa { display: flex; flex-direction: column; gap: var(--space-10); padding-top: var(--space-10); touch-action: none; cursor: grab; user-select: none; }
  .maniglia { align-self: center; flex-shrink: 0; width: 40px; height: 5px; border-radius: 3px; background: var(--line-strong); }
  .testa { display: flex; flex-direction: column; gap: var(--space-2); }
  .testa h2 { margin: 0; font-family: var(--font-display); font-size: 22px; font-weight: 800; }
  .foglio-basso > :global(*) { flex-shrink: 0; }
  .sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; padding: 0; border: 0; }
  .sr:focus-visible { position: static; width: auto; height: auto; clip-path: none; align-self: flex-end; }
</style>
