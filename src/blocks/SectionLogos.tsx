import { motion } from 'motion/react'
import { Aperture, Box, Hexagon, Layers3, Orbit, Triangle } from 'lucide-react'

type Props = { stagger?: number }
// Sample placeholder brands: replace with your customers' logos.
const marks = [{ Icon: Hexagon, name: 'Hive' }, { Icon: Orbit, name: 'Orbit' }, { Icon: Layers3, name: 'Strata' }, { Icon: Triangle, name: 'Vertex' }, { Icon: Aperture, name: 'Iris' }, { Icon: Box, name: 'Cube' }]

export default function SectionLogos({ stagger = 60 }: Props) {
  return (
    <section className="tb-sec tb-logos">
      <p>Sample logo band — replace with approved customer logos</p>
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
