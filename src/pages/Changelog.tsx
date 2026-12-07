import { blocks } from '../blocks'
import { soundNames } from '../lib/sound'
import { Eyebrow } from '../ui/bits'

const entries = [
  { v: '0.1.0', date: '7 de diciembre de 2026', title: 'Primera versión', items: [`${blocks.length} bloques en cuatro categorías: Agentes, Entradas, Respuesta y Navegación.`, 'Sistema de movimiento con tres ajustes globales: Calma, Elástico y Seco.', `${soundNames.length} sonidos de interfaz sintetizados con Web Audio.`, 'Ficha por bloque con movimiento, accesibilidad y notas para el agente.', 'Tema claro y oscuro, buscador con Ctrl K y llms.txt.'] },
]
const next = ['Servidor MCP con búsqueda y entrega de bloques', 'Skill de diseño instalable', 'Registro compatible con shadcn', 'Bloques de gráficos y tablas para paneles de agentes']

export default function Changelog() {
  return (
    <section className="wrap page narrow">
      <Eyebrow>Novedades</Eyebrow>
      <h1 className="h1">Lo que cambió y lo que <em>viene</em></h1>
      {entries.map((e) => (
        <article key={e.v} className="log">
          <header><span className="tag" data-tier="pro">v{e.v}</span><time>{e.date}</time></header>
          <h2 className="h3">{e.title}</h2>
          <ul>{e.items.map((i) => <li key={i}>{i}</li>)}</ul>
        </article>
      ))}
      <article className="log">
        <header><span className="tag" data-tier="soon">En desarrollo</span></header>
        <h2 className="h3">Próximamente</h2>
        <ul>{next.map((i) => <li key={i}>{i}</li>)}</ul>
      </article>
    </section>
  )
}
