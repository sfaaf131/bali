# Upstream pin: Bencho free blocks

The files in this directory come from [Bencho's free blocks](https://bencho.dev),
published under the MIT license (see `LICENSE`).

## Pin

| Field | Value |
| --- | --- |
| Source registry | `https://bencho.dev/r/registry.json` |
| Imported | 2026-12-08 in commit `e97f907` (43 free blocks) |
| Upstream versioning | The registry publishes no version or changelog; resyncs must diff item contents |

## Intentional local modifications

Vendored files are kept unmodified except for the accessibility and robustness
fixes below, applied on 2026-12-10 (`85f1269`, `8ff4164`, `f1d9390`). Any future
resync must re-apply or consciously drop them:

| File | Local change |
| --- | --- |
| `action-node/ActionNode.tsx` | Keyboard access and focus handling |
| `ascii-wake/AsciiWake.tsx` | Reduced-motion paints the wake statically without the cooling loop |
| `asset-swap/Swap.tsx` | Keyboard access and focus handling |
| `card-swap/CardSwap.tsx`, `card-swap/CardSwap.css` | Keyboard access, focus handling, visible focus styles |
| `emoji-reactions/Reactions.tsx` | Keyboard access |
| `heat-word/HeatWord.tsx`, `heat-word/HeatWord.css` | Keyboard access, focus styles; reduced-motion paints static heat without the animation loop |
| `huddle/Huddle.tsx`, `huddle/Huddle.css` | Keyboard access, focus styles |
| `image-compare/Compare.tsx` | Keyboard access; reduced-motion snaps the divider and ends instantly |
| `liq-create/Create.tsx` | Keyboard access |
| `magnet-select/MagneticSelect.tsx`, `magnet-select/MagneticSelect.css` | Keyboard access, focus styles |
| `picker/Picker.tsx`, `picker/Picker.css` | Keyboard access, focus styles |
| `seek/Seek.tsx` | Keyboard access |
| `signature/Signature.tsx` | Reduced-motion clears ink instantly without the rewind animation |
| `slide-confirm/SlideConfirm.tsx` | Keyboard access |
| `stacked-bars/StackedBars.tsx` | Keyboard access |
| `step-player/StepPlayer.tsx`, `step-player/StepPlayer.css` | Keyboard access, focus styles |
| `time-scrubber/Scrub.tsx` | Keyboard access |
| `voice-note/VoiceNote.tsx` | Reduced-motion switches the play mark and clip progress instantly |
| `wake-slider/WakeSlider.tsx` | Keyboard access; reduced-motion keeps bars static (no wake loop) |
| `LICENSE` | Attribution wording (not a code change) |

Additional accessibility gaps that cannot be fixed in the source files without
diverging from upstream markup are patched at render time by
`useVendoredA11yFixes` in `src/ui/BlockPreview.tsx` (redundant aria-labels on
numeric badges, missing listbox and toggle names). That hook documents the
remaining delta and is the inventory to consult before any upstream resync.

## Resync procedure

1. Fetch `https://bencho.dev/r/registry.json` and diff each item's files against
   this directory.
2. For every upstream change, decide: adopt, adopt while re-applying the local
   modifications above, or reject with a note in this file.
3. Update the pin date and the modification table in the same commit.
