import { useState } from 'react'
import { setVolume, soundNames } from '../lib/sound'
import { useFeel } from '../lib/feel'
import Code from '../ui/Code'
import { Eyebrow } from '../ui/bits'
import { SoundPads } from '../ui/widgets'

export default function Sounds() {
  const [vol, setVol] = useState(50)
  const { muted, toggleMuted } = useFeel()
  return (
    <section className="wrap page">
      <Eyebrow>Sonidos</Eyebrow>
      <h1 className="h1">{soundNames.length} sonidos que pesan <em>cero bytes</em></h1>
      <p className="lead left">Cada uno es una receta de osciladores y ruido filtrado que se genera en el navegador. No hay archivos que descargar ni licencias de audio que revisar.</p>
      <div className="sound-board">
        <div className="sound-tools">
          <label className="knob"><span>Volumen<output>{vol}%</output></span>
            <input type="range" min={0} max={100} value={vol} style={{ '--p': `${vol}%` } as React.CSSProperties} onChange={(e) => { setVol(+e.target.value); setVolume(+e.target.value / 100) }} />
          </label>
          <button className="btn" onClick={toggleMuted}>{muted ? 'Activar sonidos' : 'Silenciar todo'}</button>
        </div>
        <SoundPads />
      </div>
      <div className="sheet">
        <div className="sheet-col">
          <h2 className="h3">Uso</h2>
          <Code>{`import { play } from '@/lib/sound'\n\n<button onClick={() => play('success')}>Guardar</button>`}</Code>
          <h2 className="h3">Cómo se hace un sonido</h2>
          <Code>{`// "on": dos tonos cortos ascendentes\ntone(ctx, { f: 520, d: 0.06 })\ntone(ctx, { f: 780, d: 0.09, t: 0.05 })`}</Code>
        </div>
        <div className="sheet-col">
          <dl className="facts">
            <div><dt>Cuándo suena</dt><dd>Solo como respuesta a una acción del usuario: pulsar, soltar, confirmar. Nunca al cargar la página ni en bucle.</dd></div>
            <div><dt>Volumen</dt><dd>Los picos se mantienen por debajo de 0.22 de ganancia. Un sonido de interfaz debe oírse menos que una notificación del sistema.</dd></div>
            <div><dt>Silencio</dt><dd>La preferencia se guarda en el navegador y se respeta en todos los bloques. Ofrece siempre el interruptor a tus usuarios.</dd></div>
            <div data-accent><dt>Notas para el agente</dt><dd>Usa un sonido por interacción. "success" y "error" van solo en resultados, no en cada clic.</dd></div>
          </dl>
        </div>
      </div>
    </section>
  )
}
