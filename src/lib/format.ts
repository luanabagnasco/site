// Formattazione condivisa fra le pagine. Nessuna dipendenza esterna.

const ESC: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

/** Testo sicuro per HTML. */
export const escape = (s: string): string => s.replace(/[&<>"']/g, (c) => ESC[c]);

/** Markdown in linea minimo: solo *corsivo*. Il testo viene prima reso sicuro. */
export const inline = (s: string): string => escape(s).replace(/\*([^*\n]+)\*/g, '<em>$1</em>');

/** Ogni riga non vuota è un paragrafo (regola del compilatore). */
export const paragraphs = (s: string): string[] =>
  s
    .split('\n')
    .map((p) => p.trim())
    .filter(Boolean);

/** Prima frase di un testo, per l'indice di Research. */
export const firstSentence = (s: string): string => {
  const line = paragraphs(s.replace(/^#+\s.*$/gm, ''))[0] ?? '';
  const m = line.match(/^(.+?[.!?])(\s|$)/);
  return (m ? m[1] : line).replace(/\[\^\w+\]/g, '');
};

export interface SeriesYears {
  year_start: number;
  year_end: number | null;
  ongoing: boolean;
}

/** «2025», «2024–2026», «2026–» per le serie in corso. */
export const years = (s: SeriesYears): string => {
  if (s.ongoing) return `${s.year_start}–`;
  if (s.year_end && s.year_end !== s.year_start) return `${s.year_start}–${s.year_end}`;
  return String(s.year_start);
};

const n = (x: number) => String(Number(x.toFixed(2)));

/** Misure con la convenzione delle gallerie, altezza × larghezza: «40 × 30 cm · 80 × 60 cm».
 *  Nei dati restano larghezza e altezza vere. */
export const formats = (f: { width: number; height: number; unit: string }[]): string =>
  f.map((x) => `${n(x.height)} × ${n(x.width)} ${x.unit}`).join(' · ');

/** Edizione: «Edition of 5 + 1 AP»; una dicitura libera (es. «20 prototype copies») resta com'è. */
export const edition = (e: string): string => (/^\d+(\s*\+\s*\d+\s*AP)?$/i.test(e.trim()) ? `Edition of ${e.trim()}` : e.trim());

/** Indirizzo visibile di un link: senza protocollo né barra finale. */
export const bareUrl = (u: string): string => u.replace(/^https?:\/\//, '').replace(/\/$/, '');

const SHOWS = new Set(['solo show', 'two-person show', 'three-person show']);

/** Riga di una mostra: titolo tra virgolette (tranne fiere e festival), tipo solo per personali e doppie/triple. */
export const exhibition = (e: { title: string; type: string; venue: string; city: string }): string => {
  const title = ['fair', 'festival'].includes(e.type) ? escape(e.title) : `“${escape(e.title)}”`;
  return [title, SHOWS.has(e.type) ? escape(e.type) : '', escape(e.venue), escape(e.city)].filter(Boolean).join(', ');
};

export const award = (a: { award: string; city: string; result: string; work: string }): string =>
  `${escape(a.award)}${a.city ? `, ${escape(a.city)}` : ''}. ${escape(a.result)}${a.work ? `, “${escape(a.work)}”` : ''}`;

/** Citazione senza il proprio nome in testa: la pagina è dell'artista. */
export const citation = (c: string): string => inline(c.replace(/^Bagnasco,\s*L\.\s*/, ''));

/** Raggruppa righe per anno, mantenendo l'ordine. */
export const byYear = <T extends { year: number }>(rows: T[]) =>
  rows.map((r, i) => ({ row: r, showYear: i === 0 || rows[i - 1].year !== r.year }));
