import type { ComponentType } from 'react'
import type { SoundName } from '../lib/sound'
import { more } from './more'
import { more2 } from './more2'
import { bencho } from './bencho'
import { curated } from './curated'


export type Control = { key: string; label: string; min: number; max: number; step: number; value: number; unit?: string }
export type Category = 'Agents' | 'Inputs' | 'Feedback' | 'Navigation' | 'Data' | 'Text' | 'Backgrounds' | 'Effects' | 'Sections'
export type BlockModule = Record<string, ComponentType<Record<string, number>>>
export type Block = {
  slug: string; file: string; name: string; desc: string; category: Category; tier: 'free' | 'pro'
  load: () => Promise<BlockModule>
  wide?: boolean
  flagship?: boolean
  origin?: string; dir?: string; exportName?: string
  controls: Control[]; sounds: SoundName[]
  motion: string; a11y: string; ai: string; use: string; avoid: string
}

export type Builtin = Omit<Block, 'load'>
const builtinDemos = import.meta.glob<BlockModule>('./*.tsx')
const c = (key: string, label: string, min: number, max: number, step: number, value: number, unit?: string): Control => ({ key, label, min, max, step, value, unit })

const defs: Builtin[] = [
  {
    slug: 'prompt-box', file: 'PromptBox', name: 'Prompt box', category: 'Agents', tier: 'free',
    desc: 'Chat input that grows with the text, with a model picker, attachments and a button that flips from send to stop.',
    controls: [c('replyMs', 'Reply duration', 800, 5000, 100, 2200, 'ms')], sounds: ['send', 'pop', 'tick', 'off'],
    motion: 'The send button scales from 0.86 to 1 when there is text. The icon exits upward and stop enters from below (14 px). The progress bar is linear and lasts as long as the reply.',
    a11y: 'Enter sends, Shift+Enter adds a line. The button label switches between "Send" and "Stop". The model menu exposes aria-expanded.',
    ai: 'Wire `send` to your streaming client and use `busy` as the request state. Do not change the 140 px max height without checking the container.',
    use: 'Chats, agent panels and command bars where the user writes in natural language.', avoid: 'Forms with structured fields or single-word searches.',
  },
  {
    slug: 'tool-approval', file: 'ToolApproval', name: 'Tool approval', category: 'Agents', tier: 'free',
    desc: 'Card where the agent asks permission before running a command, with pending, running, done and denied states.',
    controls: [c('runMs', 'Run duration', 600, 4000, 100, 1800, 'ms')], sounds: ['on', 'success', 'error'],
    motion: 'The card changes height with layout. The status icon rotates −40° and scales from 0 to 1 on change. The buttons exit 8 px downward.',
    a11y: 'Actions are native buttons in reading order: deny first, then allow. State is conveyed with text, not color alone.',
    ai: 'Never run the command before `state` is "running". Always show the literal command about to run.',
    use: 'Agent actions with real effects: terminal, file writes, payments, sends.', avoid: 'Read-only actions; asking permission for everything wears the user out.',
  },
  {
    slug: 'stream-text', file: 'StreamText', name: 'Streaming text', category: 'Agents', tier: 'free',
    desc: 'Answer that appears word by word with a blur, preceded by an expandable "Thinking" state.',
    controls: [c('wordsPerSecond', 'Speed', 4, 40, 1, 14, 'words/s'), c('thinkMs', 'Thinking time', 400, 4000, 100, 1600, 'ms')], sounds: ['tick', 'pop'],
    motion: 'Each word enters with opacity 0→1, 4 px of rise and 6 px of blur over 350 ms. The "Thinking" shimmer sweeps the text every 1.6 s.',
    a11y: 'The paragraph is an aria-live="polite" region. With reduced motion the words appear without blur.',
    ai: 'Feed `answer` with your stream fragments; the component does not need to know when it ends, only when the last one arrives.',
    use: 'Model answers and generated summaries.', avoid: 'Static text or content the user needs to read immediately.',
  },
  {
    slug: 'agent-steps', file: 'AgentSteps', name: 'Agent steps', category: 'Agents', tier: 'free',
    desc: 'Work plan that advances on its own: each step goes from pending to in progress to done with a check that draws itself.',
    controls: [c('stepMs', 'Time per step', 300, 3000, 100, 1100, 'ms')], sounds: ['tick', 'success'],
    motion: 'The check draws itself with pathLength in 300 ms. The progress bar uses the global spring. Pending steps drop to 45% opacity.',
    a11y: 'Native ordered list. The "2/5" counter accompanies the bar so nothing depends on it alone.',
    ai: 'Replace the interval with real agent events and keep `at` as the only state.',
    use: 'Long tasks with several visible stages.', avoid: 'Operations under two seconds.',
  },
  {
    slug: 'voice-orb', file: 'VoiceOrb', name: 'Voice orb', category: 'Agents', tier: 'free',
    desc: 'Abstract avatar for voice agents with four states: idle, listening, thinking and speaking.',
    controls: [c('hue', 'Hue', 0, 360, 1, 18, '°'), c('size', 'Size', 80, 200, 4, 132, 'px')], sounds: ['on', 'off'],
    motion: 'Three color blobs drift in 5 to 7 s loops and speed up to 1.3–1.9 s when thinking. The core pulses with a different sequence per state.',
    a11y: 'It is a button with the current state in its label. The state is also shown as text below.',
    ai: 'Drive `i` from your voice session state instead of the click. Do not use the orb as the only open-microphone indicator.',
    use: 'Voice assistants and calls with agents.', avoid: 'Dense interfaces where an animated avatar distracts.',
  },
  {
    slug: 'hold-button', file: 'HoldButton', name: 'Hold button', category: 'Inputs', tier: 'free',
    desc: 'Button for destructive actions that confirms by holding it down while it fills.',
    controls: [c('duration', 'Duration', 400, 3000, 50, 1200, 'ms')], sounds: ['lift', 'success'],
    motion: 'The fill advances linearly for the duration. Released early, it rewinds with the global spring. Pressing scales to 0.97.',
    a11y: 'Works with Space and Enter held down. Releasing early cancels with no effect.',
    ai: 'Call your action inside `onComplete`. Do not go below 600 ms for irreversible actions.',
    use: 'Deleting, canceling subscriptions, deploying to production.', avoid: 'Frequent or reversible actions.',
  },
  {
    slug: 'elastic-slider', file: 'ElasticSlider', name: 'Elastic slider', category: 'Inputs', tier: 'free',
    desc: 'Handleless slider that thickens when touched and stretches when dragged past the limit.',
    controls: [c('stretch', 'Stretch', 0, 1.5, 0.05, 0.5)], sounds: ['tick'],
    motion: 'The track grows from 12 to 22 px tall when pressed. Past the limit it stretches in X and squashes in Y; on release it returns with the global spring.',
    a11y: 'role="slider" with aria values and keyboard arrows in steps of 5.',
    ai: 'For ranges other than 0–100, normalize before passing `initial`.',
    use: 'Volume, brightness, intensity: continuous values without exact precision.', avoid: 'Values that must be exact; use a number field.',
  },
  {
    slug: 'spring-switch', file: 'SpringSwitch', name: 'Spring switch', category: 'Inputs', tier: 'free',
    desc: 'Switch whose knob widens when pressed and travels to the other side on a spring.',
    controls: [c('squash', 'Widening', 0, 16, 1, 8, 'px')], sounds: ['on', 'off'],
    motion: 'The knob grows in width while pressed and changes sides with layout. On and off have distinct sounds.',
    a11y: 'Button with role="switch" and aria-checked, wrapped in a clickable label.',
    ai: 'Lift the `on` state to the parent if you need to persist it.',
    use: 'Settings that apply instantly.', avoid: 'Options that require saving; use a checkbox.',
  },
  {
    slug: 'slide-tabs', file: 'SlideTabs', name: 'Sliding tabs', category: 'Navigation', tier: 'free',
    desc: 'Tabs with an indicator that travels between options and content that enters from the direction you move.',
    controls: [c('travel', 'Travel', 0, 60, 2, 18, 'px')], sounds: ['tick'],
    motion: 'The indicator shares a layoutId. The panel enters and exits with offset, opacity and 4 px of blur according to direction.',
    a11y: 'tablist, tab and tabpanel roles with aria-selected.',
    ai: 'Keep 2 to 5 tabs; with more, use a menu.',
    use: 'Sibling views of the same object.', avoid: 'Primary site navigation.',
  },
  {
    slug: 'sort-list', file: 'SortList', name: 'Sortable list', category: 'Navigation', tier: 'free',
    desc: 'List that reorders by dragging from the handle; the row lifts and the others make way.',
    controls: [c('lift', 'Lift', 1, 1.12, 0.01, 1.04, '×')], sounds: ['lift', 'drop', 'tick'],
    motion: 'The dragged row scales up and gains shadow. Neighbors rearrange with layout and the global spring.',
    a11y: 'Dragging starts only from the handle, which has its own label. Keyboard support is missing: add it before production.',
    ai: 'Use stable identifiers as `value`, not the index.',
    use: 'Priorities, task queues and steps of a plan.', avoid: 'Lists over 30 items without virtualization.',
  },
]

const order: Category[] = ['Agents', 'Inputs', 'Feedback', 'Navigation', 'Data', 'Text', 'Backgrounds', 'Effects', 'Sections']
const builtins: Block[] = [...defs, ...more, ...more2].map((d) => ({
  ...d,
  load: builtinDemos[`./${d.file}.tsx`],
}))
const showcase = ['huddle', 'card-swap', 'expandable-cards', 'context-meter', 'wallet-card', 'holographic-foil', 'stacked-bars', 'lens-zoom', 'border-beam', 'unlock-face-id', 'power-off-slide', 'asset-swap', 'scratch-to-reveal', 'siri-orb', 'apple-invites', 'figma-comment', 'wake-slider', 'text-morph', 'price-flow', 'toolbar-dynamic', 'toast-stack', 'image-compare', 'heat-word', 'eye-tracker', 'rolling-counter', 'emoji-reactions', 'like', 'voice-note', 'slingshot', 'signature', 'one-time-code', 'liq-toggle', 'dock', 'checklist', 'ascii-wake']
const rank = (b: Block) => { const n = showcase.indexOf(b.slug); return n < 0 ? showcase.length : n }
export const blocks = [...bencho, ...curated, ...builtins].sort((a, b) => (a.origin ? 0 : 1) - (b.origin ? 0 : 1) || rank(a) - rank(b) || order.indexOf(a.category) - order.indexOf(b.category))
export const categories: Category[] = order
export const featured = [...showcase.slice(0, 32), 'tool-approval']
const bySlugMap = new Map(blocks.map((b) => [b.slug, b]))
export const bySlug = (slug?: string) => (slug ? bySlugMap.get(slug) : undefined)
export const defaults = (b: Block) => Object.fromEntries(b.controls.map((k) => [k.key, k.value]))
export const freeCount = blocks.filter((b) => b.tier === 'free').length
