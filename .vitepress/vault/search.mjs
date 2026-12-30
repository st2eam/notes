import { matchesField, parseQuery } from "./model.mjs";

export const searchLimit = 80;

export function searchTerms(query) {
  return parseQuery(query)
    .filter(({ field, negative }) => field === "text" && !negative)
    .map(({ value }) => value);
}

// true retains the legacy quick switcher (aliases, paths and fuzzy matching).
export function queryNotes(notes, documents, query, mode = false) {
  const quick = mode === true;
  const titleOnly = mode === "title";
  const terms = parseQuery(query);
  const texts = new Map(documents.map(({ id, text }) => [id, text]));
  const matches = [];
  for (const note of notes) {
    const title = titleOnly ? note.title.toLowerCase() : [note.title, ...note.aliases, note.id].join(" ").toLowerCase();
    const text = titleOnly ? "" : (texts.get(note.id) ?? note.excerpt ?? "");
    const body = quick ? "" : text.toLowerCase();
    let score = 0;
    let bodyTerm;
    let titleMatch = false;

    const matched = terms.every((term) => {
      if (term.field !== "text") return matchesField(note, term) !== term.negative;
      const { value } = term;
      const inTitle = title.includes(value);
      const inBody = body.includes(value);
      if (term.negative) return !inTitle && !inBody;
      if (inTitle) {
        titleMatch = true;
        score += 20 + (note.title.toLowerCase().startsWith(value) ? 10 : 0);
        if ([note.title, ...note.aliases].some((name) => name.toLowerCase() === value)) score += 30;
      } else if (inBody) {
        bodyTerm ??= value;
        score += 2;
      } else if (quick && !term.phrase && fuzzy(title, value)) {
        score += 1;
      } else {
        return false;
      }
      return true;
    });

    if (!matched) continue;
    const snippetTerm = bodyTerm || terms.find((term) => (
      term.field === "text" && !term.negative && body.includes(term.value)
    ))?.value;
    const start = Math.max(0, (snippetTerm ? body.indexOf(snippetTerm) : 0) - 45);
    matches.push({
      note,
      score,
      bodyMatch: !titleMatch ? bodyTerm : undefined,
      context: (start ? "…" : "") + text.slice(start, start + 160).replace(/\n/g, " "),
    });
  }
  matches.sort((a, b) => b.score - a.score || a.note.title.localeCompare(b.note.title));
  return { items: matches.slice(0, searchLimit), total: matches.length };
}

export function searchNotes(notes, documents, query, quick = false) {
  return queryNotes(notes, documents, query, quick).items;
}

function fuzzy(text, term) {
  let i = 0;
  for (const c of text) if (c === term[i]) i++;
  return i === term.length;
}
