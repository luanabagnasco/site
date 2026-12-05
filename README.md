# luanabagnasco.ch

Sito vetrina di Luana Bagnasco. Statico, generato con [Astro](https://astro.build), pubblicato su Cloudflare Pages a ogni merge su `main`.

## Come cambia il sito

1. Luana compila i contenuti nel **compilatore** (artifact privato su Claude). Entra nella pubblicazione ciò che è `ready` (nuovo) o `modified` (già online e modificato); `withdraw` viene tolto.
2. Luana avvia l'attività programmata **«Pubblica il sito»** con *Run now*: Claude legge il compilatore, esegue `npm run import`, verifica e apre una **pull request**. Cloudflare crea un'anteprima della PR.
3. Luana approva con il **merge**: Cloudflare pubblica il sito.

Nella repo c'è sempre e solo l'ultima versione approvata.

## Struttura

```
src/
  content.config.ts      schema dei contenuti (validato in build)
  content/               contenuti importati dal compilatore
    series/<slug>/       series.json + immagini delle opere
    projects/<slug>/     project.json + immagini
    texts/<slug>.md      testi di Research
    cycles/<slug>.json
    about/about.json
    statement/statement.md testo della pagina Statement
    privacy/privacy.md   testo della pagina Privacy (link nel piè di pagina)
  layouts/Base.astro     struttura comune di ogni pagina
  components/            intestazione, piè di pagina, copertine, indice di Research
  pages/                 una rotta per tipo di pagina
  lib/                   formattazione e costanti
  styles/global.css      unico foglio di stile
public/
  _headers               header di sicurezza (Cloudflare Pages)
  _redirects             reindirizzamenti
scripts/
  import.mjs             compilatore → src/content (solo ready, toglie i metadati dalle immagini)
  check.mjs              link interni, metadati, testi da rivedere
```

## Comandi

```
npm ci            installa le dipendenze
npm run dev       sito in locale su http://localhost:4321
npm run build     genera il sito in dist/
npm run check     controlli dopo la build
npm run validate  validazione HTML
npm run import -- <export.json> <cartella-immagini>
```

## Misure ed edizioni

Nei dati ogni formato ha larghezza e altezza vere (`width`, `height`). Sul sito si scrivono con la convenzione delle gallerie, **altezza × larghezza** (`formats()` in `src/lib/format.ts`). L'edizione diventa «Edition of 5 + 1 AP»; una dicitura libera come «20 prototype copies» resta com'è.

## Crediti delle immagini di origine

Per le serie costruite su immagini altrui (es. The Broken Sky, telescopi spaziali): `credit_note` della serie e `credit` / `source_url` di ogni opera, dal compilatore. Il credito compare nella pagina dell'opera; l'elenco dei crediti e la nota nella pagina della serie.

## Dati per i social

Ogni `series.json` contiene anche `social` (`enabled`, `text`, `hashtags`) e, per ogni opera, `social` (sì/no). Non compaiono sul sito: li legge l'automatismo della repo `luanabagnasco/social`. Se l'export contiene una serie già `published`, `import.mjs` aggiorna solo questi dati e i crediti, senza toccare testi e immagini.

## Principi

- Solo HTML e CSS generati in build. Nessun JavaScript lato browser, nessun cookie, nessun modulo. L'unico script è quello di Cloudflare Web Analytics, aggiunto da Cloudflare.
- Font IBM Plex in self-hosting. Immagini responsive (AVIF/WebP) generate in build, senza metadati.
- Indirizzi stabili: `/work/<serie>/<opera>/`, `/projects/<progetto>/`, `/research/<testo>/`, `/statement/`, `/about/`, `/privacy/`.
- Accessibilità WCAG 2.2 AA; HTML valido.
