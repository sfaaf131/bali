import { Link } from 'react-router-dom'
import { Check } from 'lucide-react'
import { blocks, freeCount } from '../blocks'
import { soundNames } from '../lib/sound'
import { Eyebrow, Reveal } from '../ui/bits'

const plans = [
  { name: 'Libre', price: '$0', per: 'para siempre', blurb: 'Para probar el sistema en un proyecto real.', available: true, items: [`${freeCount} bloques con código MIT`, 'Sistema de movimiento completo', `${soundNames.length} sonidos sintetizados`, 'llms.txt y prompts por bloque'] },
  { name: 'Pro', price: '$89', per: 'pago único', blurb: 'Para quien construye productos con agentes.', featured: true, items: [`Los ${blocks.length} bloques y los que vengan`, 'Servidor MCP con búsqueda de bloques (pronto)', 'Skill de diseño para tu agente (pronto)', 'Uso en proyectos de clientes sin límite', 'Actualizaciones de por vida'] },
  { name: 'Equipo', price: '$299', per: 'pago único · 10 puestos', blurb: 'Para estudios y equipos de producto.', items: ['Todo lo de Pro', '10 puestos con una sola licencia', 'Registro privado para tus propios bloques', 'Soporte prioritario'] },
]

function Plans() {
  return (
    <div className="plans">
      {plans.map((p, i) => (
        <Reveal key={p.name} delay={i * 0.06} className={`plan${p.featured ? ' plan-featured' : ''}`}>
          <h3>{p.name}{p.featured && <span className="tag" data-tier="pro">Recomendado</span>}</h3>
          <p className="plan-price">{p.price}<span>{p.per}</span></p>
          <p className="muted">{p.blurb}</p>
          {p.available ? <Link className="btn btn-solid full" to="/bloques">Explorar bloques</Link> : <p className="muted">Todavía no disponible</p>}
          <ul>{p.items.map((it) => <li key={it}><Check size={15} />{it}</li>)}</ul>
        </Reveal>
      ))}
    </div>
  )
}

export default function Pricing() {
  return (
    <section className="wrap page">
      <Eyebrow>Precios</Eyebrow>
      <h1 className="h1">Paga una vez. El código es <em>tuyo</em>.</h1>
      <p className="lead left">Sin suscripción. Copias el código a tu repositorio y no dependes de nosotros para que siga funcionando.</p>
      <Plans />
      <p className="center-note">Los planes de pago todavía no están a la venta. Precios en dólares, sin impuestos.</p>
    </section>
  )
}
