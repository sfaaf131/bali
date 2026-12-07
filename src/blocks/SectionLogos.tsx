import { motion } from 'motion/react'
import { Aperture, Box, Hexagon, Layers3, Orbit, Triangle } from 'lucide-react'

type Props = { stagger?: number }
// Marcas ficticias: sustitúyelas por los logos de tus clientes.
const marks = [{ Icon: Hexagon, name: 'Panal' }, { Icon: Orbit, name: 'Órbita' }, { Icon: Layers3, name: 'Estrato' }, { Icon: Triangle, name: 'Vértice' }, { Icon: Aperture, name: 'Iris' }, { Icon: Box, name: 'Cubo' }]

export default function SectionLogos({ stagger = 60 }: Props) {
  return (
    <section className="tb-sec tb-logos">
      <p>Equipos que ya construyen con agentes</p>
      <ul>
        {marks.map(({ Icon, name }, i) => (
          <motion.li key={name} initial={{ opacity: 0, y: 12, filter: 'blur(4px)' }} whileInView={{ opacity: 1, y: 0, filter: 'blur(0px)' }} viewport={{ once: true }} transition={{ duration: 0.4, delay: (i * stagger) / 1000 }}>
            <Icon size={18} /><span>{name}</span>
          </motion.li>
        ))}
      </ul>
    </section>
  )
}
