/** Every word the player reads. Rules in docs/WRITING.md. */
export const TEXT = {
  title: 'Hollow Crown', place: 'The Field', loading: 'Loading', start: 'Start', startNote: 'A first test of the fighting. Nothing is saved, nothing is lost.',
  controls: [['W A S D', 'Walk'], ['Left click', 'Strike. Hold to keep going'], ['Right click', 'Heavy blow. Hold to load it and block from behind the shield'], ['Space', 'Dash, twice in a row'], ['Q', 'Shield Rush. Carries people into walls'], ['E', 'Plant the Banner, 35 Guard'], ['R', 'Judgement, uses all Guard, 40 at least'], ['1', 'Drink'], ['Esc', 'Menu'], ['F3', 'Speed report']] as [string, string][],
  hint: 'Raise the shield just before a blow lands and your heavy is ready at once.',
  menu: 'Paused', resume: 'Back to the field', settings: 'Settings', controlsT: 'Controls', again: 'Start over', back: 'Back',
  left: (n: number) => (n === 1 ? '1 left' : `${n} left`), group: (n: number) => `Group ${n}`, clear: 'All down', next: 'More on the way', kills: (n: number) => `${n} put down`,
  dead: 'You went down', deadNote: 'Same group, fresh start.', up: 'Get up', upKey: 'Space',
  set: { picture: 'Picture', preset: 'Quality', presets: { low: 'Low', medium: 'Medium', high: 'High', ultra: 'Ultra' }, presetNote: 'Changing quality reloads the field.', autoRes: 'Lower resolution when it gets slow', zoom: 'Camera distance', feel: 'Fighting', shake: 'Camera shake', hitStop: 'Weight of blows', flash: 'Flashes', numbers: 'Damage numbers', bars: 'Health above enemies', screen: 'Display', hud: 'Size', hudWidth: 'Width on wide screens', sound: 'Sound', master: 'Everything', effects: 'Fighting', world: 'Weather, birds and drums' },
  perf: { title: 'Speed report', copy: 'Copy report', copied: 'Copied. Paste it to me.' }, failed: 'The field could not be drawn. This game needs a browser with WebGL 2. Please update your browser or graphics driver.',
  keys: { light: 'LMB', heavy: 'RMB', q: 'Q', e: 'E', r: 'R', dash: 'Space', flask: '1' },
};
