import type { ComponentType } from 'react'
import type { SoundName } from '../lib/sound.ts'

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

export type BlockDef = Omit<Block, 'load'>
export const c = (key: string, label: string, min: number, max: number, step: number, value: number, unit?: string): Control => ({ key, label, min, max, step, value, unit })
