// What to say about an ink on a paper. It only ever advises: nothing is changed, and nothing is ruled out.
import { INKS, PAPERS } from './settings.js';
import { contrast } from './tint.js';

const FAINT = 1.5,
  FULL = 0.8; // the strength ink has unless it is changed

const inkName = (key) => INKS[key].label.toLowerCase(),
  paperName = (key) => {
    const name = PAPERS[key].label.toLowerCase();
    return /rag|vellum|xuan|papyrus|card/.test(name) ? name : `${name} paper`;
  },
  list = (keys) => keys.map(inkName).join(' or ');

// `choosing` is for when the paper has just been picked, which is the moment to say what goes with it
export function advice(p, choosing = false) {
  const { ink, paper } = p,
    [first, ...rest] = PAPERS[paper].suits,
    on = paperName(paper),
    faint = (dark) => contrast(INKS[ink], paper, dark, p) < FAINT;
  if (faint(p.dark)) {
    if (p.dark < FULL && !faint(FULL)) return `${INKS[ink].label} may be faint on ${on} at this strength.`;
    return rest.includes(ink)
      ? `${INKS[ink].label} is subtle on ${on}. Try ${inkName(first)} for the lettering and ${inkName(ink)} for decoration.`
      : `${INKS[ink].label} may hardly show on ${on}. Try ${inkName(first)} for the lettering, with ${list(rest)} for decoration.`;
  }
  if (!choosing || PAPERS[paper].suits.includes(ink)) return '';
  const name = on[0].toUpperCase() + on.slice(1);
  return `${name} suits ${inkName(first)}, with ${list(rest)} for decoration.`;
}
