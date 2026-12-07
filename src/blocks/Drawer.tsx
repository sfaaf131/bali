import { useState } from 'react'
import { AnimatePresence, motion, useDragControls } from 'motion/react'
import { GitBranch, Share2, Star } from 'lucide-react'
import { useFeel } from '../lib/feel'
import { play } from '../lib/sound'

type Props = { closeAt?: number }
const actions = [{ Icon: Share2, text: 'Compartir sesión' }, { Icon: GitBranch, text: 'Crear rama' }, { Icon: Star, text: 'Guardar como favorita' }]

export default function Drawer({ closeAt = 70 }: Props) {
  const { spring } = useFeel()
  const [open, setOpen] = useState(false)
  const [auto, setAuto] = useState(false)
  const drag = useDragControls()
  const close = () => { setOpen(false); play('off') }
  return (
    <div className="tb-drawer-host" onKeyDown={(e) => e.key === 'Escape' && open && close()}>
      <button data-demo className="tb-btn" aria-expanded={open} onClick={(e) => { setAuto(!e.isTrusted); setOpen(true); play('on') }}>Abrir hoja</button>
      <AnimatePresence>
        {open && (
          <>
            <motion.div className="tb-drawer-veil" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={close} />
            <motion.div className="tb-drawer" role="dialog" aria-label="Acciones de la sesión" initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }} transition={spring}
              drag="y" dragControls={drag} dragListener={false} dragConstraints={{ top: 0, bottom: 0 }} dragElastic={{ top: 0.04, bottom: 0.8 }}
              onDragEnd={(_, info) => (info.offset.y > closeAt || info.velocity.y > 500) && close()}>
              <button className="tb-drawer-grip" aria-label="Cerrar hoja" onPointerDown={(e) => drag.start(e)} onClick={close}><i /></button>
              <ul>{actions.map(({ Icon, text }, i) => (
                <motion.li key={text} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 + i * 0.04 }}>
                  <button autoFocus={i === 0 && !auto} onClick={close}><Icon size={15} />{text}</button>
                </motion.li>
              ))}</ul>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  )
}
