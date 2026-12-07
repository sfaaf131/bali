import { Link } from 'react-router-dom'
import { ArrowUpRight } from 'lucide-react'
import { defaults, type Block } from '../blocks'

export default function BlockCard({ block }: { block: Block }) {
  const { Component } = block
  return (
    <article className="card">
      <div className="card-stage"><div><Component {...defaults(block)} /></div></div>
      <Link to={`/b/${block.slug}`} className="card-foot">
        <span className="card-name">{block.name}</span>
        <span className="tag" data-tier={block.tier}>{block.tier === 'gratis' ? 'Gratis' : 'Pro'}</span>
        <span className="card-cat">{block.category}</span>
        <ArrowUpRight size={15} className="card-arrow" />
      </Link>
    </article>
  )
}
