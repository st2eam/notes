export function detailBucket(noteId) {
  let hash = 0;
  for (const character of noteId) hash = (Math.imul(hash, 31) + character.codePointAt(0)) >>> 0;
  return hash % 64;
}
