/*
 * Everything about the three perfumes: names, texts, prices and looks.
 *
 * To add a perfume, add an entry here, a stop to each path in
 * js/scene/ingredients.js, and its two images in images/.
 */
(() => {
  const PERFUMES = [
    {
      id: 'vetiver',
      name: 'Cold Iron',
      image: 'cold-iron',
      line: 'Cold air and a clean shirt.',
      story: 'You step in from the cold as the room fills up. Juniper and mint come first, bright and sharp, then settle into dry, quiet woods.',
      facts: { scent: 'Fresh and woody', strength: 'Light', wear: 'Work drinks and early dinners' },
      notes: ['Bergamot, juniper, mint', 'Geranium, black pepper', 'Vetiver, pale cedar'],
      reason: 'Fresh at the start of the evening, then soft and woody.',
      background: '#17352c',
      foreground: '#e4ddd0',
      liquid: '#b9c25a', // the surface line in "Find your hour"
      look: {
        word: '#b4bfa9',
        liquid: '#d3d65f',
        ink: '#f1ebdf',
        glow: 0.2,
        glass: '#ffffff',
        cap: '#9aa3a6',
        ring: '#c3cacc',
        light: '#e6f2ff',
        lightPower: 2.4,
        reflections: 1.1,
      },
    },
    {
      id: 'leather',
      name: 'Saddle & Smoke',
      image: 'saddle-smoke',
      line: 'Warm leather, good company.',
      story: 'Dinner is over and nobody wants to leave. Soft leather and tobacco leaf, with a thin trail of smoke behind them.',
      facts: { scent: 'Warm and smoky', strength: 'Medium', wear: 'Dinners and dates' },
      notes: ['Bitter orange, cardamom', 'Leather, tobacco leaf', 'Birch smoke, tonka bean'],
      reason: 'Warm leather and tobacco, at their best around dinner.',
      background: '#6e3318',
      foreground: '#f3e4cf',
      liquid: '#d9781f',
      look: {
        word: '#ecd3b1',
        liquid: '#f08a2a',
        ink: '#fbf1e2',
        glow: 0.26,
        glass: '#f7dfc0',
        cap: '#a57a36',
        ring: '#6b4520',
        light: '#ffd9a3',
        lightPower: 2.6,
        reflections: 0.95,
      },
    },
    {
      id: 'oud',
      name: 'Black Meridian',
      image: 'black-meridian',
      line: 'For the last one to leave.',
      story: 'The streets are empty and the night is still on your coat. Oud, incense and black pepper, dark and slow.',
      facts: { scent: 'Dark and rich', strength: 'Strong', wear: 'Late nights and cold weather' },
      notes: ['Black pepper, clove', 'Incense, black tea', 'Oud, amber resin'],
      reason: 'Starts quietly and grows deeper as the night goes on.',
      background: '#09090a',
      foreground: '#d9c08a',
      liquid: '#8c1f26',
      look: {
        word: '#a98a50',
        liquid: '#b3202a',
        ink: '#f1ebdf',
        glow: 0.3,
        glass: '#8b8e92',
        cap: '#34363a',
        ring: '#c99a48',
        light: '#ffffff',
        lightPower: 1.5,
        reflections: 0.8,
      },
    },
  ];

  // Shared by the other page scripts.
  window.Halvard = {
    PERFUMES,
    findPerfume: (id) => PERFUMES.find((perfume) => perfume.id === id),
    smoothstep(value, start, end) {
      const t = Math.min(1, Math.max(0, (value - start) / (end - start)));
      return t * t * (3 - 2 * t);
    },
  };
})();
