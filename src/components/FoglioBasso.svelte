<script lang="ts">
  import type { Snippet } from 'svelte';

  /** Pannello che sale dal basso, con velo: si chiude toccando fuori o con Esc */
  let { titolo, sotto, chiudi, children }: { titolo: string; sotto?: string; chiudi: () => void; children: Snippet } = $props();
  const id = `fb-${Math.random().toString(36).slice(2, 8)}`;
</script>

<svelte:window onkeydown={(e) => e.key === 'Escape' && chiudi()} />

<div class="velo" role="presentation" onclick={chiudi}></div>
<div class="foglio-basso" role="dialog" aria-modal="true" aria-labelledby={id}>
  <div class="maniglia" aria-hidden="true"></div>
  <div class="testa">
    <h2 {id}>{titolo}</h2>
    {#if sotto}<span class="muted small">{sotto}</span>{/if}
  </div>
  {@render children()}
</div>

<style>
  .velo { position: fixed; inset: 0; z-index: 40; background: rgb(0 0 0 / 0.35); }
  .foglio-basso { position: fixed; left: 0; right: 0; bottom: 0; z-index: 41; max-width: 480px; margin: 0 auto; max-height: 92dvh; overflow-y: auto; box-sizing: border-box;
    display: flex; flex-direction: column; gap: var(--space-14); padding: var(--space-10) var(--space-20) calc(var(--safe-bottom, 0px) + var(--space-20));
    border-radius: var(--radius-xl) var(--radius-xl) 0 0; background: var(--carta); }
  .maniglia { align-self: center; flex-shrink: 0; width: 40px; height: 5px; border-radius: 3px; background: var(--line-strong); }
  .testa { display: flex; flex-direction: column; gap: var(--space-2); }
  .testa h2 { margin: 0; font-family: var(--font-display); font-size: 22px; font-weight: 800; }
  .foglio-basso > :global(*) { flex-shrink: 0; }
</style>
