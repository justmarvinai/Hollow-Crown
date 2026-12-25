/** The clock of the world. A day takes 26 real minutes: twenty in the light, six in the dark. */
export const TIME = { /** when a new character sets out */ first: 9, /** up early at the inn, and whenever the field starts over */ wake: 7, dawn: 6, dusk: 20.5, /** real minutes the light and the dark take */ light: 20, dark: 6, /** seconds the sky hurries once the field is quiet */ rush: 6 };
/** is it dark outside? */
export const dark = (h: number) => h < TIME.dawn || h >= TIME.dusk;
/** hours that pass in one second */
export const pace = (h: number) => (dark(h) ? (24 - TIME.dusk + TIME.dawn) / (TIME.dark * 60) : (TIME.dusk - TIME.dawn) / (TIME.light * 60));
