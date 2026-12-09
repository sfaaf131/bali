import type { Block, BlockModule } from '.'

// Bloques de Bencho (bencho.dev) publicados bajo licencia MIT. El código vive sin cambios en src/vendor/bencho.
// Ver src/vendor/bencho/LICENSE.
const mods = import.meta.glob<BlockModule>('../vendor/bencho/*/*.tsx')

const rows: [slug: string, file: string, name: string, title: string, category: Block['category'], desc: string][] = [
  ['context-meter', 'ContextMeter', 'ContextMeter', 'Context meter', 'Agents', 'The context window as a stacked bar or a field of dots. Point at a type to highlight it; Compact shrinks the chat.'],
  ['generate', 'Generate', 'Generate', 'Generate image', 'Agents', 'Press Generate and an image resolves under the glass, big shapes first.'],
  ['voice-note', 'VoiceNote', 'VoiceNote', 'Voice note', 'Agents', 'Hold to record a waveform, swipe left to discard it and release to play it back.'],
  ['step-player', 'StepPlayer', 'StepPlayer', 'Step player', 'Agents', 'Press play and each step fills like a bar before moving to the next point.'],
  ['action-node', 'ActionNode', 'ActionNode', 'Action node', 'Agents', 'A single automation step as a card with its controls tucked into the corner.'],
  ['one-time-code', 'Otp', 'Otp', 'One-time code', 'Inputs', 'Six boxes that act as one field: paste, autofill and delete just work.'],
  ['label-input', 'LabelInput', 'LabelInput', 'Label input', 'Inputs', 'A field whose label floats up to the top border when focused.'],
  ['slide-confirm', 'SlideConfirm', 'SlideConfirm', 'Slide to confirm', 'Inputs', 'Push the handle; past the mark it finishes the travel on its own.'],
  ['liq-toggle', 'Toggle', 'Toggle', 'Liquid toggle', 'Inputs', 'A toggle whose droplet stretches as it crosses the track.'],
  ['wake-slider', 'WakeSlider', 'WakeSlider', 'Wake slider', 'Inputs', 'A range made of thin bars, no handle; drag fast and the bars jump in a wake behind your hand.'],
  ['rolling-counter', 'Counter', 'Counter', 'Rolling counter', 'Inputs', 'A number between minus and plus whose digits roll like an odometer: tap, hold to speed up, or drag and fling.'],
  ['time-scrubber', 'Scrub', 'Scrub', 'Time ruler', 'Inputs', 'Drag the ruler to set a time; fling it and it glides to the nearest step.'],
  ['magnet-select', 'MagneticSelect', 'MagneticSelect', 'Magnetic select', 'Inputs', 'Pick an option and it grows while pushing the others aside.'],
  ['picker', 'Picker', 'Picker', 'Assign people', 'Inputs', 'Assign people from a list and their faces stack into the pill.'],
  ['checklist', 'Checklist', 'Checklist', 'Checklist', 'Inputs', 'Check a task: the box fills, the tick draws itself and the text strikes through.'],
  ['signature', 'Signature', 'Signature', 'Signature', 'Inputs', 'Sign with the cursor; the ink thins with speed and Clear rewinds it stroke by stroke.'],
  ['aspect', 'Aspect', 'Aspect', 'Aspect ratio', 'Inputs', 'Switch the crop between 4:3, 1:1 and 3:4 while keeping the same area.'],
  ['like', 'Like', 'Like', 'Like', 'Feedback', 'Press the heart and it bursts while the counter ticks up a digit.'],
  ['emoji-reactions', 'Reactions', 'Reactions', 'Emoji reactions', 'Feedback', 'The message turns into a pill of emojis; pick one and it flies to its chip as the count rises.'],
  ['toast-stack', 'ToastStack', 'ToastStack', 'Toast stack', 'Feedback', 'Three toasts stacked at the edge; hover them and they fan out into a list.'],
  ['pull', 'Balance', 'Balance', 'Pull to refresh', 'Feedback', 'Pull the card down and it stretches; release past the line to refresh.'],
  ['huddle', 'Huddle', 'Huddle', 'Voice room', 'Feedback', 'A voice room with two people. Join and your orb enters while the others make space.'],
  ['dock', 'GlassDock', 'GlassDock', 'Magnifying dock', 'Navigation', 'A dock whose icons grow toward the cursor; the nearest one grows the most.'],
  ['seek', 'Seek', 'Seek', 'Expanding search', 'Navigation', 'Press the search icon and it opens into the field as a single object.'],
  ['liq-create', 'Create', 'Create', 'Create menu', 'Navigation', 'Press the pill and it stretches into the create menu.'],
  ['sound', 'Sound', 'Sound', 'Now playing', 'Navigation', 'A playback bar that opens into a full player and folds back down.'],
  ['carousel', 'Carousel', 'Carousel', 'Carousel', 'Navigation', 'Cards on a turntable that float, tilt under the cursor and spin when swiped.'],
  ['stacked-bars', 'StackedBars', 'StackedBars', 'Stacked bars', 'Data', 'A month of visits in stacked bars; sweep them and a day stays pinned with its detail alongside.'],
  ['asset-swap', 'Swap', 'Swap', 'Asset swap', 'Data', 'Spin the arrow to invert the swap; tap a coin to pick another.'],
  ['todo-tower', 'Tower', 'Tower', 'Task tower', 'Data', 'A task list stacked like bricks; remove one and the rest fall.'],
  ['palette', 'Palette', 'Palette', 'Palette', 'Data', 'A set of colors that work together; press for a fresh palette.'],
  ['heat-word', 'HeatWord', 'HeatWord', 'Heat word', 'Backgrounds', 'Dots that melt into a heatmap under the cursor; press for the next shape.'],
  ['particles', 'Particles', 'Particles', 'Particles', 'Backgrounds', 'Dots flee the cursor and spring back home; press for a shockwave.'],
  ['ascii-wake', 'AsciiWake', 'AsciiWake', 'ASCII wake', 'Backgrounds', 'A cube drawn in ink dots: the cursor drags a wake of characters across it.'],
  ['card-swap', 'CardSwap', 'CardSwap', 'Card swap', 'Effects', 'A stack of cards in depth: press or fling the front one and it dives to the back.'],
  ['image-compare', 'Compare', 'Compare', 'Image compare', 'Effects', 'Drag the line to compare two images; fling it and it glides to the edge.'],
  ['image-accordion', 'Accordion', 'Accordion', 'Image accordion', 'Effects', 'Point at an image and it opens while its neighbors give way.'],
  ['tilt', 'Tilt', 'Tilt', 'Tilt card', 'Effects', 'A card that sinks under the cursor instead of lifting.'],
  ['glass-bubble', 'LiquidGlass', 'LiquidGlass', 'Glass bubble', 'Effects', 'Drag a glass ball over an image and watch it bend.'],
  ['eye-tracker', 'Watcher', 'Watcher', 'Following eyes', 'Effects', 'Two eyes on a soft cube that track the cursor across the block.'],
  ['drag-ball', 'Ball', 'Ball', 'Draggable ball', 'Effects', 'A ball you grab: it swells under the cursor and squashes while you hold it.'],
  ['slingshot', 'Slingshot', 'Slingshot', 'Slingshot', 'Effects', 'Pull the ball and the band stretches; release and it flies, bounces off the walls and comes back.'],
  ['folding-bill', 'FoldingBill', 'FoldingBill', 'Folding bill', 'Effects', 'A bill you can grab, drag and fold.'],
]

export const bencho: Block[] = rows.map(([slug, file, name, title, category, desc]) => ({
  slug, file, name: title, category, desc, tier: 'free', origin: 'Bencho', dir: slug, exportName: name,
  load: mods[`../vendor/bencho/${slug}/${file}.tsx`],
  controls: [], sounds: [], motion: '', a11y: '', ai: '', use: '', avoid: '',
}))
