import { useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { IcoChevronDown as ChevronDown } from '../ui/icons'
import { blocks, bySlug, featured, type Block } from '../blocks'
import BlockCard from '../ui/BlockCard'
import Masonry from '../ui/Masonry'
import { CopyButton } from '../ui/bits'
import { onRovingKey } from '../lib/roving'

const quick = [['cli', 'CLI'], ['skill', 'Skill'], ['mcp', 'MCP HTTP'], ['llms', 'llms.txt']] as const

function Quickstart() {
  const [tab, setTab] = useState<(typeof quick)[number][0]>('cli')
  const origin = window.location.origin
  const text = {
    cli: `npx shadcn@latest add ${origin}/r/prompt-box.json`,
    skill: `${origin}/skill.md`,
    mcp: `${origin}/api/mcp`,
    llms: `${origin}/llms.txt`,
  }[tab]
  return (
    <div className="quickstart">
      <div className="quickstart-tabs" role="tablist" aria-label="Connect an agent">
        {quick.map(([key, label]) => <button key={key} type="button" role="tab" id={`qs-tab-${key}`} aria-selected={tab === key} tabIndex={tab === key ? 0 : -1} aria-controls="qs-panel" onClick={() => setTab(key)} onKeyDown={(e) => onRovingKey(e, quick.map(([k]) => k), tab, setTab)}>{label}</button>)}
      </div>
      <div role="tabpanel" id="qs-panel" aria-labelledby={`qs-tab-${tab}`}>
        <div className="command">{tab === 'cli' && <span className="command-prompt">$</span>}<code>{text}</code><CopyButton text={text} label="" className="command-copy" /></div>
        {tab === 'skill' && <p className="quickstart-note">Save this guide as <code>.agents/skills/tacto/SKILL.md</code> in your project, keeping any local edits. <a href="/skill.md">Open the guide</a></p>}
      </div>
    </div>
  )
}

const faqs = [
  ['What is Tacto?', `An open-source collection of ${blocks.length} interactive React blocks and a unified spring motion system. Copy the code into your repo and own it—no runtime package to lock you in.`],
  ['How do I install a block or connect my coding agent?', 'Install any block with one shadcn CLI command (npx shadcn@latest add <origin>/r/<block>.json) or use "Copy for agent" on any block page. Coding agents can read /skill.md (save it as .agents/skills/tacto/SKILL.md), /llms.txt, and /r/catalog.json, or connect to the read-only MCP server at /api/mcp (9 tools, 9 resources, 3 prompts). The npx GitHub shortcuts for the CLI, the skill, and MCP stdio require repository access.'],
  ['What dependencies are required?', 'React 19 and motion. Some own blocks also use lucide-react for icons; every registry bundle declares the exact packages it needs and the CLI installs them automatically.'],
  ['Can I use it in commercial projects?', 'Yes. Tacto is published under the MIT license—use it freely in personal, commercial, and client projects. Third-party adapted blocks keep their MIT notices in /licenses.txt.'],
  ['Does it respect reduced motion preferences?', 'Yes. Motion runs through a shared configuration that disables transforms and scales whenever the system requests prefers-reduced-motion.'],
  ['Can I customize how everything moves?', 'Yes. Three presets—Calm, Elastic, and Snappy—plus live stiffness, damping, and mass sliders tune every spring together, alongside light and dark CSS variables.'],
]

export default function Home() {
  const [faq, setFaq] = useState<number | null>(null)
  const shown = featured.map((s) => bySlug(s)).filter((b): b is Block => !!b)
  return (
    <>
      <section className="hero hero-editorial">
        <h1 className="display">Living UI blocks for coding agents</h1>
        <div className="hero-side">
          <p className="lead">
            <b>{blocks.length} open-source React components</b>, ready to copy or install via CLI and MCP.
          </p>
          <motion.div className="hero-actions" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.16 }}>
            <Link to="/blocks" className="btn btn-solid">Explore blocks</Link>
          </motion.div>
        </div>
      </section>

      <section className="bleed">
        <Masonry>
          {shown.map((b) => <BlockCard key={b.slug} block={b} />)}
        </Masonry>
        <div className="more"><Link to="/blocks" className="btn">All blocks</Link></div>
        <Quickstart />
      </section>

      <section className="faq">
        <h2>Questions</h2>
        {faqs.map(([q, a], i) => (
          <div key={q} className="faq-item" data-open={faq === i}>
            <button type="button" id={`faq-button-${i}`} aria-expanded={faq === i} aria-controls={`faq-panel-${i}`} onClick={() => { setFaq(faq === i ? null : i) }}>
              {q}<motion.span animate={{ rotate: faq === i ? 180 : 0 }}><ChevronDown size={16} /></motion.span>
            </button>
            <AnimatePresence initial={false}>
              {faq === i && <motion.div id={`faq-panel-${i}`} role="region" aria-labelledby={`faq-button-${i}`} initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}><p>{a}</p></motion.div>}
            </AnimatePresence>
          </div>
        ))}
        <p className="faq-more">More questions? Check the <Link to="/docs">documentation</Link>.</p>
      </section>
    </>
  )
}
