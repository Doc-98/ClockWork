<script lang="ts">
  import { onMount } from 'svelte';
  import { dati } from '../lib/dati.svelte';
  import { isoDa, hhmm, nuovoId, nomeArea } from '../lib/model';
  import { MESI } from '../lib/foglio/genera';
  import { ANTICIPO_TORNELLO, NOMI_GIORNI, ORARI_ATRIO, chiusura, corsiDelGiorno, corsiDelTurno, giornoSettimana, hm, quadroVasca } from '../lib/vasca';
  import { TIPI_RICHIESTA, dividi, piuGiorni, type DaRicordare, type Richiesta, type TipoRichiesta } from '../lib/atrio';
  import Icona from '../components/Icona.svelte';
  import FoglioBasso from '../components/FoglioBasso.svelte';
  import BannerCalendario from '../components/BannerCalendario.svelte';
  import BannerTurni from '../components/BannerTurni.svelte';

  /**
   * Pagina Oggi per chi lavora in atrio: chi è in vasca, quando apre il tornello, quando entrano
   * i piccoli, e il quaderno con le cose da ricordare e le richieste dei genitori.
   */

  let ora = $state(new Date());
  onMount(() => {
    const t = setInterval(() => (ora = new Date()), 30_000);
    return () => clearInterval(t);
  });

  const GIORNI_DOM = ['Domenica', 'Lunedì', 'Martedì', 'Mercoledì', 'Giovedì', 'Venerdì', 'Sabato'];
  const oggi = $derived(isoDa(ora));
  const minuti = $derived(ora.getHours() * 60 + ora.getMinutes());
  const g = $derived(giornoSettimana(oggi));
  const chiusa = $derived(chiusura(oggi));

  // Il turno in atrio di oggi; se non c'è, gli orari soliti dell'atrio per quel giorno
  const turnoAtrio = $derived(dati.turni.find((t) => t.data === oggi && !t.annullato && t.area === 'atrio'));
  const turnoOggi = $derived(turnoAtrio ?? dati.turni.find((t) => t.data === oggi && !t.annullato));
  const finestra = $derived<[number, number] | undefined>(turnoAtrio ? [turnoAtrio.inizio, turnoAtrio.fine] : ORARI_ATRIO[g]);
  const corsiOggi = $derived(corsiDelGiorno(oggi, dati.corsi));
  const delTurno = $derived(corsiDelTurno(corsiOggi, finestra));
  const quadro = $derived(quadroVasca(corsiOggi, minuti, finestra));

  function durata(x: number) {
    return x >= 60 ? `${Math.floor(x / 60)} h${x % 60 ? ` ${x % 60} min` : ''}` : `${x} min`;
  }
  const dataBreve = (iso: string) => {
    const d = new Date(`${iso}T12:00:00`);
    return `${GIORNI_DOM[d.getDay()].slice(0, 3).toLowerCase()} ${d.getDate()} ${MESI[d.getMonth()].slice(0, 3).toLowerCase()}`;
  };

  // Elenco dei turni di oggi, in due parti richiudibili: vasca alta (con il tornello) e vasca bassa
  let chiuse = $state<string[]>([]);
  const elenco = $derived.by(() => {
    const gruppi = new Map<string, typeof delTurno>();
    for (const c of delTurno) {
      const k = `${c.inizio}|${c.vasca === 'piccola' ? 'p' : 'g'}`;
      gruppi.set(k, [...(gruppi.get(k) ?? []), c]);
    }
    return [...gruppi.entries()].map(([k, cs]) => {
      const inizio = cs[0].inizio;
      const fine = Math.max(...cs.map((c) => c.fine));
      const piccola = k.endsWith('|p');
      const tornello = cs.some((c) => c.tornello);
      const dentro = inizio <= minuti && minuti < fine;
      const prossimo = tornello && quadro.tornello?.ora === inizio - ANTICIPO_TORNELLO && !dentro;
      return {
        k, piccola, tornello, inizio, fine, dentro, prossimo, finito: fine <= minuti,
        corsi: cs.map((c) => (piccola ? c.nome.replace(' vasca piccola', '') : c.nome)).join(', '),
        stato: dentro ? 'in vasca' : piccola ? '' : prossimo ? (inizio - ANTICIPO_TORNELLO > minuti ? `tornello tra ${durata(inizio - ANTICIPO_TORNELLO - minuti)}` : 'tornello aperto') : '',
      };
    });
  });

  // Quaderno
  const richieste = $derived(dividi(dati.richieste, oggi));
  const promemoria = $derived(dividi(dati.daRicordare, oggi));
  const future = $derived(
    [
      ...richieste.future.map((r) => ({ id: r.id, data: r.data, titolo: `${r.nome} · ${TIPI_RICHIESTA.find((t) => t.id === r.tipo)?.nome}`, testo: r.testo, apri: () => apriRichiesta(r) })),
      ...promemoria.future.map((p) => ({ id: p.id, data: p.data, titolo: p.ora ? `Da ricordare · ${p.ora}` : 'Da ricordare', testo: p.testo, apri: () => apriPromemoria(p) })),
    ].sort((a, b) => a.data.localeCompare(b.data)),
  );
  let mostraFatte = $state(false);
  let mostraPromFatti = $state(false);
  let mostraFuture = $state(false);

  const spunta = (r: Richiesta) => dati.salvaRichiesta({ ...$state.snapshot(r), fatta: r.fatta ? undefined : oggi });
  const spuntaP = (p: DaRicordare) => dati.salvaDaRicordare({ ...$state.snapshot(p), fatta: p.fatta ? undefined : oggi });

  // Fogli: orari di oggi, richiesta, promemoria
  let foglio = $state<'orari' | 'richiesta' | 'promemoria' | undefined>();

  type Quando = 'oggi' | 'sett' | 'data';
  const QUANDO: { id: Quando; nome: string }[] = [
    { id: 'oggi', nome: 'Oggi' },
    { id: 'sett', nome: 'Sett. prossima' },
    { id: 'data', nome: 'Altra data' },
  ];
  const dataDi = (q: Quando, d: string) => (q === 'oggi' ? oggi : q === 'sett' ? piuGiorni(oggi, 7) : d || oggi);
  const quandoDi = (d: string): Quando => (d === oggi ? 'oggi' : d === piuGiorni(oggi, 7) ? 'sett' : 'data');

  // Modulo richiesta
  let rId = $state<string | undefined>();
  let rTipo = $state<TipoRichiesta>('smarrito');
  let rNome = $state('');
  let rEta = $state('');
  let rGiorno = $state(1);
  let rCorso = $state('');
  let rCorsoTesto = $state('');
  let rTesto = $state('');
  let rQuando = $state<Quando>('oggi');
  let rData = $state('');
  let rCreata = $state('');
  const corsiGiorno = $derived(dati.corsi.filter((c) => c.giorno === rGiorno));
  const etichettaCorso = (c: { giorno: number; inizio: number; nome: string }) => `${NOMI_GIORNI[c.giorno - 1]} ${hm(c.inizio)} · ${c.nome}`;
  const richiestaOk = $derived(!!rNome.trim() && !!rTesto.trim() && (rQuando !== 'data' || !!rData));
  const dataR = $derived(dataDi(rQuando, rData));
  const segnaposto: Record<TipoRichiesta, string> = {
    smarrito: 'Cosa, com’è fatto, dove e quando l’ha perso',
    istruttore: 'Cosa riferire e a quale istruttore',
    altro: 'Cosa ti hanno chiesto',
  };

  function apriRichiesta(r?: Richiesta) {
    rId = r?.id;
    rTipo = r?.tipo ?? 'smarrito';
    rNome = r?.nome ?? '';
    rEta = r?.eta ?? '';
    rGiorno = g;
    rTesto = r?.testo ?? '';
    rQuando = r ? quandoDi(r.data) : 'oggi';
    rData = r?.data ?? '';
    rCreata = r?.creata ?? oggi;
    // Un corso dell'elenco torna selezionato; uno scritto a mano resta in «Altro»
    const c = r?.corso ? dati.corsi.find((x) => etichettaCorso(x) === r.corso) : undefined;
    if (c) {
      rGiorno = c.giorno;
      rCorso = c.id;
      rCorsoTesto = '';
    } else {
      rCorso = r?.corso ? 'altro' : '';
      rCorsoTesto = r?.corso ?? '';
    }
    foglio = 'richiesta';
  }
  function salvaRichiesta() {
    if (!richiestaOk) return;
    const c = dati.corsi.find((x) => x.id === rCorso);
    const corso = rCorso === 'altro' ? rCorsoTesto.trim() : c ? etichettaCorso(c) : '';
    dati.salvaRichiesta({
      id: rId ?? nuovoId(), tipo: rTipo, nome: rNome.trim(), eta: rEta.trim() || undefined, corso: corso || undefined,
      testo: rTesto.trim(), data: dataR, creata: rCreata,
    });
    foglio = undefined;
  }
  function eliminaRichiesta() {
    if (rId) dati.setRichieste(dati.richieste.filter((r) => r.id !== rId));
    foglio = undefined;
  }

  // Modulo promemoria
  let pId = $state<string | undefined>();
  let pTesto = $state('');
  let pOra = $state('');
  let pQuando = $state<Quando>('oggi');
  let pData = $state('');
  let pCreata = $state('');
  const promemoriaOk = $derived(!!pTesto.trim() && (pQuando !== 'data' || !!pData));
  function apriPromemoria(p?: DaRicordare) {
    pId = p?.id;
    pTesto = p?.testo ?? '';
    pOra = p?.ora ?? '';
    pQuando = p ? quandoDi(p.data) : 'oggi';
    pData = p?.data ?? '';
    pCreata = p?.creata ?? oggi;
    foglio = 'promemoria';
  }
  function salvaPromemoria() {
    if (!promemoriaOk) return;
    dati.salvaDaRicordare({ id: pId ?? nuovoId(), testo: pTesto.trim(), ora: pOra || undefined, data: dataDi(pQuando, pData), creata: pCreata });
    foglio = undefined;
  }
  function eliminaPromemoria() {
    if (pId) dati.setDaRicordare(dati.daRicordare.filter((p) => p.id !== pId));
    foglio = undefined;
  }

  const notaQuando = (d: string, cosa: string) => (d === oggi ? `La vedi subito tra ${cosa} di oggi.` : `Te la mostro ${dataBreve(d)}; fino ad allora sta in «In programma».`);
</script>

<section class="page">
  <header class="hdr">
    <div class="hdr-txt">
      <span class="hdr-sopra">{GIORNI_DOM[ora.getDay()]} {ora.getDate()} {MESI[ora.getMonth()].toLowerCase()}</span>
      <h1>Ciao, {dati.impostazioni.alias[0] || dati.impostazioni.nome.split(' ')[0]}</h1>
    </div>
    <div class="hdr-azioni">
      <a class="icon-btn" href="#/impostazioni" aria-label="Impostazioni"><Icona nome="impostazioni" /></a>
    </div>
  </header>

  <BannerTurni />
  <BannerCalendario />

  {#if chiusa}
    <div class="chiusa"><Icona nome="avviso" /><span><strong>Piscina chiusa</strong> · {chiusa}</span></div>
  {:else}
    {#if turnoOggi}
      <a class="fascia" href={`#/turno/${turnoOggi.id}`}>
        <span class="fascia-sx"><span class="pallino"></span>Il tuo turno · {nomeArea(turnoOggi.area, dati.impostazioni)}</span>
        <span class="m">{hhmm(turnoOggi.inizio)}–{hhmm(turnoOggi.fine)}</span>
      </a>
    {/if}

    {#if delTurno.length}
      <button class="vasca" onclick={() => (foglio = 'orari')} aria-label="In vasca e tornello: apri i turni di oggi">
        <span class="vasca-sx">
          <span class="lbl">In vasca</span>
          <span class="m grande">{quadro.inVasca ? `${hm(quadro.inVasca.inizio)}–${hm(quadro.inVasca.fine)}` : 'libera'}</span>
          <span class="small">{quadro.inVasca ? `escono tra ${durata(quadro.inVasca.fine - minuti)}` : ''}</span>
          <span class="piccoli small" aria-label={quadro.piccoli.length ? `Prossimi ingressi spogliatoio piccoli: ${quadro.piccoli.map(hm).join(', ')}` : 'Spogliatoio piccoli: nessun altro ingresso'}>
            Piccoli
            {#if quadro.piccoli.length}
              <span class="m">{quadro.piccoli.map(hm).join(' / ')}</span><svg class="su" viewBox="0 0 12 12" aria-hidden="true"><path d="M6 10V2M2.5 5.5L6 2l3.5 3.5" /></svg>
            {:else}
              <span>nessun altro ingresso</span>
            {/if}
          </span>
        </span>
        <span class="vasca-dx">
          <span class="lbl">Tornello</span>
          {#if quadro.tornello}
            <span class="m grande">{hm(quadro.tornello.ora)}</span>
            <span class="small b">{quadro.tornello.ora > minuti ? `tra ${durata(quadro.tornello.ora - minuti)}` : 'aperto adesso'}</span>
            <span class="small muted per">{quadro.tornello.corsi.join(', ')}</span>
            {#if quadro.poi !== undefined}<span class="small muted">poi <span class="m">{hm(quadro.poi)}</span></span>{/if}
          {:else}
            <span class="m grande">—</span>
            <span class="small muted">nessun altro ingresso</span>
          {/if}
        </span>
        <span class="vasca-giu">Tutti i turni di oggi<Icona nome="dx" /></span>
      </button>
    {/if}
  {/if}

  <div class="azioni">
    <button class="btn btn-primary" onclick={() => apriRichiesta()}><Icona nome="piu" /> Richiesta</button>
    <button class="btn btn-secondary" onclick={() => apriPromemoria()}><Icona nome="piu" /> Promemoria</button>
  </div>

  {#if promemoria.aperte.length || promemoria.fatte.length}
    <section class="blocco" aria-labelledby="t-prom">
      <h2 class="lbl" id="t-prom">Da ricordare</h2>
      {#if promemoria.aperte.length}
        <div class="prom">
          {#each promemoria.aperte as p (p.id)}
            <div class="prom-riga">
              <button class="casella" aria-label="Segna come fatto: {p.testo}" onclick={() => spuntaP(p)}><span></span></button>
              <button class="prom-txt" onclick={() => apriPromemoria(p)}>
                <span class="testo">{p.testo}</span>
                {#if p.ora || p.data < oggi}<span class="meta">{[p.ora, p.data < oggi ? `da ${dataBreve(p.data)}` : ''].filter(Boolean).join(' · ')}</span>{/if}
              </button>
            </div>
          {/each}
        </div>
      {/if}
      {#if promemoria.fatte.length}
        <button class="riepilogo" aria-expanded={mostraPromFatti} onclick={() => (mostraPromFatti = !mostraPromFatti)}>
          {promemoria.fatte.length === 1 ? '1 promemoria fatto' : `${promemoria.fatte.length} promemoria fatti`}<span>{mostraPromFatti ? 'Nascondi' : 'Mostra'}</span>
        </button>
        {#if mostraPromFatti}
          {#each promemoria.fatte as p (p.id)}
            <div class="fatta"><span class="fatta-txt barrato">{p.testo}</span><button class="link" onclick={() => spuntaP(p)}>Riapri</button></div>
          {/each}
        {/if}
      {/if}
    </section>
  {/if}

  <section class="blocco" aria-labelledby="t-rich">
    <div class="blocco-testa">
      <h2 class="lbl" id="t-rich">Richieste dei genitori</h2>
      {#if richieste.aperte.length}<span class="muted small">{richieste.aperte.length === 1 ? '1 aperta' : `${richieste.aperte.length} aperte`}</span>{/if}
    </div>
    {#each richieste.aperte as r (r.id)}
      {@const tipo = TIPI_RICHIESTA.find((t) => t.id === r.tipo)}
      <article class="card richiesta">
        <div class="r-testa">
          <span class="tag t-{r.tipo}">{tipo?.nome}</span>
          {#if r.creata < oggi}<span class="small vecchia">segnata {dataBreve(r.creata)}</span>{/if}
        </div>
        <button class="r-corpo" onclick={() => apriRichiesta(r)}>
          <span class="r-nome">{r.nome}</span>
          <span class="small muted r-dett">{[r.corso, r.eta ? `${r.eta} anni` : ''].filter(Boolean).join(' · ') || 'Corso non indicato'}</span>
          <span class="r-testo">{r.testo}</span>
        </button>
        <div class="r-piede">
          <button class="btn btn-secondary corto" onclick={() => spunta(r)}><Icona nome="check" /> Fatto</button>
        </div>
      </article>
    {:else}
      <p class="vuoto muted small">Nessuna richiesta aperta per oggi.</p>
    {/each}
    {#if richieste.fatte.length}
      <button class="riepilogo" aria-expanded={mostraFatte} onclick={() => (mostraFatte = !mostraFatte)}>
        {richieste.fatte.length === 1 ? '1 richiesta fatta' : `${richieste.fatte.length} richieste fatte`}<span>{mostraFatte ? 'Nascondi' : 'Mostra'}</span>
      </button>
      {#if mostraFatte}
        {#each richieste.fatte as r (r.id)}
          <div class="fatta">
            <span class="fatta-txt"><span class="barrato b">{r.nome} · {TIPI_RICHIESTA.find((t) => t.id === r.tipo)?.nome}</span><span class="small muted">{r.testo}</span></span>
            <button class="link" onclick={() => spunta(r)}>Riapri</button>
          </div>
        {/each}
      {/if}
    {/if}
  </section>

  {#if future.length}
    <section class="blocco">
      <button class="riepilogo chiaro" aria-expanded={mostraFuture} onclick={() => (mostraFuture = !mostraFuture)}>
        In programma · {future.length}<span>{mostraFuture ? 'Nascondi' : 'Mostra'}</span>
      </button>
      {#if mostraFuture}
        {#each future as f (f.id)}
          <button class="futura" onclick={f.apri}>
            <span class="f-data"><span>{dataBreve(f.data).split(' ')[0]}</span><span class="m">{dataBreve(f.data).split(' ').slice(1).join(' ')}</span></span>
            <span class="f-txt"><span class="b">{f.titolo}</span><span class="small muted">{f.testo}</span></span>
          </button>
        {/each}
      {/if}
    </section>
  {/if}
</section>

{#if foglio === 'orari'}
  <FoglioBasso titolo="Turni in vasca oggi" sotto="{NOMI_GIORNI[g - 1]}, durante il tuo turno · tornello {ANTICIPO_TORNELLO} minuti prima" chiudi={() => (foglio = undefined)}>
    {#each [{ id: 'alta', titolo: 'Vasca alta' }, { id: 'bassa', titolo: 'Vasca bassa' }] as sez (sez.id)}
      {@const righe = elenco.filter((e) => (e.piccola ? 'bassa' : 'alta') === sez.id)}
      {#if righe.length}
        {@const aperta = !chiuse.includes(sez.id)}
        <div class="card elenco">
          <button class="el-testa" aria-expanded={aperta} onclick={() => (chiuse = aperta ? [...chiuse, sez.id] : chiuse.filter((x) => x !== sez.id))}>
            <span class="lbl">{sez.titolo}</span>
            <span class="small muted">{righe.length === 1 ? '1 turno' : `${righe.length} turni`}</span>
            <Icona nome="giu" class="chev" />
          </button>
          {#if aperta}
            {#each righe as e (e.k)}
              <div class="el-riga-c" class:senza-t={e.piccola} class:dentro={e.dentro} class:prossimo={e.prossimo} class:finito={e.finito}>
                {#if !e.piccola}<span class="el-t">{#if e.tornello}<span class="m b">{hm(e.inizio - ANTICIPO_TORNELLO)}</span><span class="lbl">tornello</span>{/if}</span>{/if}
                <span class="el-c">
                  <span class="el-riga"><span class="m">{hm(e.inizio)}–{hm(e.fine)}</span><span class="small b">{e.stato}</span></span>
                  <span class="small">{e.corsi}</span>
                </span>
              </div>
            {/each}
          {/if}
        </div>
      {/if}
    {/each}
    <a class="link" href="#/orari-vasca?g={g}">Modifica gli orari della vasca</a>
    <button class="btn btn-secondary" onclick={() => (foglio = undefined)}>Chiudi</button>
  </FoglioBasso>
{/if}

{#if foglio === 'richiesta'}
  <FoglioBasso titolo={rId ? 'Richiesta' : 'Nuova richiesta'} chiudi={() => (foglio = undefined)}>
    <div class="field">
      <span class="lbl" id="lbl-tipo">Di cosa si tratta</span>
      <div class="scelte tre" role="group" aria-labelledby="lbl-tipo">
        {#each TIPI_RICHIESTA as t (t.id)}
          <button class="scelta" aria-pressed={rTipo === t.id} onclick={() => (rTipo = t.id)}>{t.breve}</button>
        {/each}
      </div>
    </div>
    <div class="nome-eta">
      <label class="field"><span class="lbl">Bambino o bambina</span><input class="inp" bind:value={rNome} placeholder="es. Giulia Rossi" autocomplete="off" /></label>
      <label class="field"><span class="lbl">Età</span><input class="inp eta" bind:value={rEta} inputmode="numeric" placeholder="7" /></label>
    </div>
    <div class="field">
      <span class="lbl" id="lbl-corso">Corso</span>
      <div class="scelte sette" role="group" aria-labelledby="lbl-corso">
        {#each NOMI_GIORNI as n, i (n)}
          <button class="scelta" aria-pressed={rGiorno === i + 1} aria-label={n} onclick={() => { rGiorno = i + 1; if (rCorso !== 'altro') rCorso = ''; }}>{n[0]}</button>
        {/each}
      </div>
      <select class="inp" bind:value={rCorso} aria-label="Corso di {NOMI_GIORNI[rGiorno - 1].toLowerCase()}">
        <option value="">Scegli il corso…</option>
        {#each corsiGiorno as c (c.id)}
          <option value={c.id}>{hm(c.inizio)} · {c.nome}{c.vasca === 'piccola' ? ' · piccola' : ''}</option>
        {/each}
        <option value="altro">Altro: lo scrivo io</option>
      </select>
      {#if rCorso === 'altro'}
        <input class="inp" bind:value={rCorsoTesto} aria-label="Corso scritto a mano" placeholder="es. Prova giovedì 17:00, recupero sabato" />
      {/if}
    </div>
    <label class="field"><span class="lbl">Richiesta</span><textarea class="inp area" rows="3" bind:value={rTesto} placeholder={segnaposto[rTipo]}></textarea></label>
    <div class="field">
      <span class="lbl" id="lbl-quando">Per quando</span>
      <div class="seg" style="grid-template-columns: repeat(3, minmax(0, 1fr))" role="group" aria-labelledby="lbl-quando">
        {#each QUANDO as q (q.id)}<button aria-pressed={rQuando === q.id} onclick={() => (rQuando = q.id)}>{q.nome}</button>{/each}
      </div>
      {#if rQuando === 'data'}<input class="inp" type="date" min={oggi} bind:value={rData} aria-label="Data" />{/if}
      <span class="muted small">{notaQuando(dataR, 'le richieste')}</span>
    </div>
    <div class="due-btn">
      <button class="btn btn-secondary" onclick={() => (foglio = undefined)}>Annulla</button>
      <button class="btn btn-primary" disabled={!richiestaOk} onclick={salvaRichiesta}>Salva</button>
    </div>
    {#if rId}<button class="link elimina" onclick={eliminaRichiesta}>Elimina questa richiesta</button>{/if}
  </FoglioBasso>
{/if}

{#if foglio === 'promemoria'}
  <FoglioBasso titolo={pId ? 'Promemoria' : 'Nuovo promemoria'} sotto="Resta in «Da ricordare» finché non lo spunti" chiudi={() => (foglio = undefined)}>
    <label class="field"><span class="lbl">Cosa</span><textarea class="inp area" rows="4" bind:value={pTesto} placeholder="es. 3 bambini in prova alle 17:00: Marco, Sofia, Elia"></textarea></label>
    <div class="field">
      <span class="lbl" id="lbl-quando-p">Per quando</span>
      <div class="seg" style="grid-template-columns: repeat(3, minmax(0, 1fr))" role="group" aria-labelledby="lbl-quando-p">
        {#each QUANDO as q (q.id)}<button aria-pressed={pQuando === q.id} onclick={() => (pQuando = q.id)}>{q.nome}</button>{/each}
      </div>
      {#if pQuando === 'data'}<input class="inp" type="date" min={oggi} bind:value={pData} aria-label="Data" />{/if}
    </div>
    <label class="field ora"><span class="lbl">Ora <span class="facoltativa">facoltativa</span></span><input class="inp m" type="time" bind:value={pOra} /></label>
    <div class="due-btn">
      <button class="btn btn-secondary" onclick={() => (foglio = undefined)}>Annulla</button>
      <button class="btn btn-primary" disabled={!promemoriaOk} onclick={salvaPromemoria}>Salva</button>
    </div>
    {#if pId}<button class="link elimina" onclick={eliminaPromemoria}>Elimina questo promemoria</button>{/if}
  </FoglioBasso>
{/if}

<style>
  .b { font-weight: 600; }
  .chiusa { display: flex; align-items: center; gap: var(--space-10); min-height: 48px; padding: var(--space-6) var(--space-14); border-radius: var(--radius-md); background: var(--surface-sunken); color: var(--seg-fg); font-size: var(--text-base); }
  .chiusa :global(.ic) { width: 20px; height: 20px; flex-shrink: 0; }
  .fascia { display: flex; align-items: center; justify-content: space-between; gap: var(--space-10); min-height: 48px; padding: var(--space-6) var(--space-14); border-radius: var(--radius-md); background: var(--hero); color: var(--on-ink); text-decoration: none; font-size: var(--text-md); }
  .fascia-sx { display: flex; align-items: center; gap: var(--space-8); font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .fascia .m { color: var(--on-ink-muted); white-space: nowrap; }
  .pallino { width: 8px; height: 8px; border-radius: 50%; background: var(--mint); flex-shrink: 0; }

  .vasca { display: grid; grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr); padding: 0; border: 1px solid var(--line); border-radius: var(--radius-xl); background: var(--surface); text-align: left; font: inherit; color: inherit; cursor: pointer; overflow: hidden; }
  .vasca-sx, .vasca-dx { display: flex; flex-direction: column; gap: var(--space-4); padding: var(--space-12) var(--space-14); min-width: 0; }
  .vasca-sx { background: var(--cloro-soft); color: var(--cloro-ink); }
  .vasca-sx .lbl { color: var(--cloro-ink); }
  .vasca-dx { border-left: 1px solid var(--line); }
  .grande { font-size: 22px; font-weight: 600; color: var(--ink); white-space: nowrap; }
  .vasca-sx > .small, .vasca-dx > .small { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .vasca-dx .per { white-space: normal; line-height: 1.35; }
  .piccoli { display: flex; align-items: center; gap: var(--space-4); margin-top: auto; padding-top: var(--space-6); border-top: 1px solid color-mix(in srgb, var(--cloro) 25%, transparent); white-space: nowrap; }
  .su { width: 11px; height: 11px; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }
  .vasca-giu { grid-column: 1 / -1; display: flex; align-items: center; justify-content: space-between; min-height: 40px; padding: 0 var(--space-14); border-top: 1px solid var(--line-soft); font-size: var(--text-sm); font-weight: 600; color: var(--cloro); }
  .vasca-giu :global(.ic) { width: 18px; height: 18px; }

  .azioni, .due-btn { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--space-8); }
  .azioni .btn :global(.ic) { width: 20px; height: 20px; }

  .blocco { display: flex; flex-direction: column; gap: var(--space-8); }
  .blocco > h2, .blocco-testa h2 { margin: 0; padding-left: var(--space-4); }
  .blocco-testa { display: flex; align-items: baseline; justify-content: space-between; padding-right: var(--space-4); }

  .prom { display: flex; flex-direction: column; border: 1px solid var(--warn-line); border-radius: var(--radius-lg); background: var(--warn-bg); overflow: hidden; }
  .prom-riga { display: flex; align-items: flex-start; gap: var(--space-2); padding: var(--space-4) var(--space-12) var(--space-4) var(--space-4); }
  .prom-riga + .prom-riga { border-top: 1px solid var(--warn-line); }
  .casella { flex-shrink: 0; width: 44px; height: 44px; display: flex; align-items: center; justify-content: center; border: none; background: none; cursor: pointer; padding: 0; }
  .casella span { width: 22px; height: 22px; box-sizing: border-box; border-radius: 6px; border: 2px solid var(--warn); background: var(--surface); }
  .prom-txt { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: var(--space-2); padding: 11px 0 var(--space-6); border: none; background: none; text-align: left; font: inherit; color: var(--ink); cursor: pointer; }
  .prom-txt .testo { font-size: var(--text-base); line-height: 1.4; white-space: pre-line; }
  .meta { font-size: var(--text-xs); font-weight: 600; color: var(--warn); }

  .richiesta { display: flex; flex-direction: column; gap: var(--space-8); padding: var(--space-12) var(--space-14); }
  .r-testa { display: flex; align-items: center; justify-content: space-between; gap: var(--space-8); }
  .t-smarrito { background: var(--warn-bg); color: var(--warn); }
  .t-istruttore { background: var(--cloro-soft); color: var(--cloro-ink); }
  .t-altro { background: var(--surface-sunken); color: var(--seg-fg); }
  .vecchia { font-weight: 600; color: var(--warn); white-space: nowrap; }
  .r-corpo { display: flex; flex-direction: column; gap: var(--space-2); padding: 0; border: none; background: none; text-align: left; font: inherit; color: inherit; cursor: pointer; }
  .r-nome { font-weight: 700; font-size: var(--text-lg); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .r-dett { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .r-testo { margin-top: var(--space-6); font-size: var(--text-md); line-height: 1.45; white-space: pre-line; }
  .r-piede { display: flex; justify-content: flex-end; }
  .corto { height: 40px; padding: 0 var(--space-14); }
  .corto :global(.ic) { width: 18px; height: 18px; color: var(--cloro); }
  .vuoto { margin: 0; padding: var(--space-16); border: 1px dashed var(--line-dashed); border-radius: var(--radius-lg); }

  .riepilogo { display: flex; align-items: center; justify-content: space-between; min-height: 44px; padding: 0 var(--space-14); border: none; border-radius: var(--radius-md); background: var(--surface-sunken); font: inherit; font-size: var(--text-md); font-weight: 600; color: var(--seg-fg); cursor: pointer; }
  .riepilogo span { font-size: var(--text-sm); font-weight: 500; }
  .riepilogo.chiaro { background: var(--surface); border: 1px solid var(--line); color: var(--ink); }
  .riepilogo.chiaro span { color: var(--cloro); }
  .fatta { display: flex; align-items: center; gap: var(--space-10); min-height: 48px; padding: var(--space-6) var(--space-6) var(--space-6) var(--space-14); border-radius: var(--radius-md); background: var(--surface); border: 1px solid var(--line-soft); }
  .fatta-txt { flex: 1; min-width: 0; display: flex; flex-direction: column; font-size: var(--text-md); color: var(--muted); }
  .fatta-txt > span, .fatta-txt.barrato { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .barrato { text-decoration: line-through; }
  .fatta .link { font-size: var(--text-sm); padding: 0 var(--space-8); min-height: 36px; }
  .futura { display: flex; align-items: center; gap: var(--space-12); min-height: 52px; padding: var(--space-8) var(--space-14); border-radius: var(--radius-md); background: var(--surface); border: 1px solid var(--line-soft); text-align: left; font: inherit; color: inherit; cursor: pointer; }
  .f-data { flex-shrink: 0; width: 60px; display: flex; flex-direction: column; font-size: var(--text-xs); font-weight: 600; color: var(--cloro); text-transform: capitalize; }
  .f-data .m { font-size: var(--text-base); color: var(--ink); text-transform: none; }
  .f-txt { flex: 1; min-width: 0; display: flex; flex-direction: column; font-size: var(--text-md); }
  .f-txt > span { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

  .elenco { padding: 0; overflow: hidden; }
  .el-testa { display: flex; align-items: center; gap: var(--space-8); width: 100%; min-height: 44px; padding: 0 var(--space-14); border: none; background: none; font: inherit; color: inherit; cursor: pointer; text-align: left; }
  .el-testa .lbl { flex: 1; }
  .el-testa :global(.chev) { width: 18px; height: 18px; color: var(--chevron); transition: transform 0.15s; }
  .el-testa[aria-expanded='true'] :global(.chev) { transform: rotate(180deg); }
  .el-riga-c { display: grid; grid-template-columns: 54px minmax(0, 1fr); gap: var(--space-10); align-items: start; padding: var(--space-10) var(--space-14); border-top: 1px solid var(--line-soft); }
  .el-riga-c.senza-t { grid-template-columns: minmax(0, 1fr); }
  .el-riga-c.dentro { background: var(--cloro-soft); color: var(--cloro-ink); }
  .el-riga-c.prossimo { background: var(--warn-bg); }
  .finito { opacity: 0.6; }
  .el-t { display: flex; flex-direction: column; }
  .el-t .lbl { font-size: var(--text-2xs); }
  .el-c { display: flex; flex-direction: column; gap: 1px; min-width: 0; }
  .el-riga { display: flex; align-items: baseline; justify-content: space-between; gap: var(--space-8); white-space: nowrap; }

  .scelte { display: grid; gap: var(--space-6); }
  .scelte.tre { grid-template-columns: repeat(3, minmax(0, 1fr)); }
  .scelte.sette { grid-template-columns: repeat(7, minmax(0, 1fr)); gap: var(--space-4); }
  .scelta { min-height: 44px; padding: 0 var(--space-4); border-radius: var(--radius-md); border: 1px solid var(--line-strong); background: var(--surface); font: inherit; font-size: var(--text-sm); font-weight: 600; color: var(--ink); white-space: nowrap; cursor: pointer; }
  .scelta[aria-pressed='true'] { border: 2px solid var(--cloro); background: var(--cloro-soft); color: var(--cloro-ink); }
  .nome-eta { display: grid; grid-template-columns: minmax(0, 1fr) 76px; gap: var(--space-8); }
  .nome-eta .field { min-width: 0; }
  .eta { text-align: right; }
  .area { height: auto; padding: var(--space-12) var(--space-14); line-height: 1.4; resize: none; font: inherit; font-size: var(--text-lg); }
  .ora { width: 150px; }
  .facoltativa { text-transform: none; letter-spacing: 0; font-weight: 500; }
  .elimina { align-self: center; color: var(--danger); }
</style>
