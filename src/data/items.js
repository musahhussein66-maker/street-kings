// Cosmetic shop catalogue. Purely visual: nothing here affects gameplay stats.
export const CATEGORIES = [
  { key: 'jersey', label: 'JERSEYS' },
  { key: 'boots', label: 'BOOTS' },
  { key: 'hair', label: 'HAIR' },
  { key: 'celebration', label: 'CELEBRATIONS' },
];

export const ITEMS = {
  jersey: [
    { id: 'street_red', name: 'Street Red', price: 0, main: '#d62828', trim: '#fcbf49', pattern: 'solid', shorts: '#1b1b1b', sock: '#d62828' },
    { id: 'kumasi_gold', name: 'Kumasi Gold', price: 150, main: '#fcbf49', trim: '#1b1b1b', pattern: 'solid', shorts: '#1b1b1b', sock: '#fcbf49' },
    { id: 'accra_green', name: 'Accra Green', price: 150, main: '#1b9e4b', trim: '#fcd116', pattern: 'stripes', shorts: '#0b5d2a', sock: '#1b9e4b' },
    { id: 'cape_blue', name: 'Cape Coast', price: 200, main: '#1d6fdc', trim: '#ffffff', pattern: 'hoops', shorts: '#ffffff', sock: '#1d6fdc' },
    { id: 'black_stars', name: 'Black Stars', price: 300, main: '#161616', trim: '#fcd116', pattern: 'star', shorts: '#161616', sock: '#ce1126' },
    { id: 'royal', name: 'Royal Purple', price: 250, main: '#7b2cbf', trim: '#ffd60a', pattern: 'stripes', shorts: '#3c096c', sock: '#7b2cbf' },
    { id: 'tricolour', name: 'Tri-Colour', price: 350, main: '#ce1126', trim: '#1b9e4b', pattern: 'tri', shorts: '#fcd116', sock: '#1b9e4b' },
  ],
  boots: [
    { id: 'classic', name: 'Classic Black', price: 0, color: '#222222' },
    { id: 'white', name: 'Chalk White', price: 80, color: '#f4f4f4' },
    { id: 'fire', name: 'Fire Orange', price: 100, color: '#ff6d00' },
    { id: 'neon', name: 'Neon Lime', price: 100, color: '#b6ff00' },
    { id: 'pink', name: 'Hot Pink', price: 120, color: '#ff2d95' },
    { id: 'gold', name: 'Golden Boots', price: 250, color: '#ffc400' },
  ],
  hair: [
    { id: 'short', name: 'Low Cut', price: 0 },
    { id: 'bald', name: 'Clean Shave', price: 50 },
    { id: 'afro', name: 'Big Afro', price: 80 },
    { id: 'fade', name: 'Flat Top Fade', price: 100 },
    { id: 'mohawk', name: 'Mohawk', price: 120 },
    { id: 'dreads', name: 'Dreadlocks', price: 150 },
    { id: 'braids', name: 'Braids', price: 150 },
  ],
  celebration: [
    { id: 'jump', name: 'Fist Pump', price: 0 },
    { id: 'flex', name: 'Muscle Flex', price: 80 },
    { id: 'dance', name: 'Azonto Dance', price: 100 },
    { id: 'slide', name: 'Knee Slide', price: 120 },
    { id: 'flip', name: 'Backflip', price: 180 },
  ],
};

// Jerseys worn by the CPU. One is chosen that differs from the player's.
export const OPPONENT_JERSEYS = [
  { main: '#f5f5f5', trim: '#1d6fdc', pattern: 'hoops', shorts: '#1d6fdc', sock: '#f5f5f5' },
  { main: '#ff7b00', trim: '#111111', pattern: 'stripes', shorts: '#111111', sock: '#ff7b00' },
  { main: '#2b2d42', trim: '#8d99ae', pattern: 'solid', shorts: '#2b2d42', sock: '#8d99ae' },
];

export const findItem = (cat, id) => ITEMS[cat].find((i) => i.id === id) || ITEMS[cat][0];
