/**
 * Cart changes still on their way to Salla: a quantity waiting for its short pause, or a note
 * being saved. Checkout waits for them, so a quick tap on "Complete order" can't leave with the
 * old quantity or without the note.
 */
const edits = new Set<Promise<unknown>>();

export function trackCartEdit(edit: Promise<unknown>): void {
  edits.add(edit);
  const done = () => edits.delete(edit);
  edit.then(done, done);
}

export const cartEditsSettled = () => Promise.allSettled([...edits]);
