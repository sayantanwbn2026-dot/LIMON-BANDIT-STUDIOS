import { disciplineNote, type Discipline } from "@/data/crew";
import type { Words } from "@/cms/words";

/**
 * What each crew discipline is called, and what it covers.
 *
 * Same split the shop uses for its categories: the discipline itself stays
 * in code, because it is what a crew record is matched on — change
 * "Engineer" to something else and every engineer on the roster stops
 * being one. Only the words a visitor reads are the editor's.
 *
 * This map used to live inside CrewHero, which is why the call sheet had
 * editable role names and the directory underneath it did not: the filter
 * chips and the count line rendered the raw discipline instead. One copy,
 * read by both, is the point of moving it here.
 *
 * A discipline with nothing written for it falls back to its committed
 * name rather than to nothing.
 */

type CrewWords = Words["crew"];

const LABEL: Record<Discipline, keyof CrewWords> = {
  Director: "heroDirectors",
  Engineer: "heroEngineers",
  "Cover artist": "heroCoverArtists",
  Photographer: "heroPhotographers",
};

const REMIT: Record<Discipline, keyof CrewWords> = {
  Director: "heroDirectorsNote",
  Engineer: "heroEngineersNote",
  "Cover artist": "heroCoverArtistsNote",
  Photographer: "heroPhotographersNote",
};

/** The plural name — "Directors". Used by the call sheet and the filters. */
export function disciplineLabel(w: CrewWords, d: Discipline): string {
  return String(w[LABEL[d]] ?? "") || d;
}

/** The one line on what they do — "Video, live, documentary". */
export function disciplineRemit(w: CrewWords, d: Discipline): string {
  return String(w[REMIT[d]] ?? "") || disciplineNote[d];
}
