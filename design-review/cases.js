export const cards = Object.fromEntries(
  ['border', 'crest', 'pair', 'meadow', 'sprout'].map((plan, i) => [
    plan,
    {
      text: 'Thank you / Alice',
      set: {
        plan,
        hand: ['script', 'deco', 'italic', 'book', 'uncial'][i],
        theme: ['garden', 'water', 'sky', 'harvest', 'garden'][i],
        ink: 'navy',
        ornament: 'composed',
        lines: 0,
        arrange: 3,
      },
    },
  ]),
);
