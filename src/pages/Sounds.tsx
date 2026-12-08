import { useState } from 'react'
import { getVolume, setVolume, soundNames } from '../lib/sound'
import { useFeel } from '../lib/feel'
import Code from '../ui/Code'
import { Volume2, VolumeX } from 'lucide-react'
import { SoundPads } from '../ui/widgets'

export default function Sounds() {
  const [vol, setVol] = useState(() => Math.round(getVolume() * 100))
  const { muted, toggleMuted } = useFeel()
  return (
    <section className="resource-page">
      <header className="hero hero-sm resource-hero">
        <span className="tag"><Volume2 size={14} /> Sonidos</span>
        <h1 className="display">{soundNames.length} sonidos que pesan cero bytes</h1>
        <p className="lead">Sonidos de interfaz sintetizados en tu navegador con osciladores y ruido filtrado. No necesitas descargar ningún archivo de audio.</p>
      </header>
      <div className="wrap">
        <section className="sound-board" aria-labelledby="sound-board-heading">
          <div className="sound-board-head">
            <div><h2 id="sound-board-heading">Prueba los sonidos</h2><p>Pulsa una tecla para escucharla.</p></div>
            <div className="sound-tools">
              <label className="knob-row" style={{ '--p': `${vol}%` } as React.CSSProperties}>
                <span>Volumen</span><output>{vol}%</output>
                <input type="range" min={0} max={100} value={vol} onChange={(e) => { setVol(+e.target.value); setVolume(+e.target.value / 100) }} />
              </label>
              <button type="button" aria-pressed={muted} className="btn btn-sm" onClick={toggleMuted}>{muted ? <VolumeX size={15} /> : <Volume2 size={15} />}{muted ? 'Activar sonidos' : 'Silenciar todo'}</button>
            </div>
          </div>
          {muted && <div className="muted-banner" role="status"><span>Los sonidos están silenciados. Actívalos para escuchar cada tecla.</span><button type="button" className="btn btn-sm" onClick={toggleMuted}>Activar sonidos</button></div>}
          <SoundPads />
        </section>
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
      </div>
    </section>
  )
}
