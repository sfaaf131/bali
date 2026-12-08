import { lazy, type ComponentType } from 'react'
import type { Def } from '.'

// Bloques de Bencho (bencho.dev) publicados bajo licencia MIT. El código vive sin cambios en src/vendor/bencho.
// Ver src/vendor/bencho/LICENSE.
const mods = import.meta.glob('../vendor/bencho/*/*.tsx') as Record<string, () => Promise<Record<string, ComponentType>>>
const load = (dir: string, file: string, name: string) => lazy(() => mods[`../vendor/bencho/${dir}/${file}.tsx`]().then((m) => ({ default: m[name] })))

const rows: [slug: string, file: string, name: string, title: string, category: Def['category'], desc: string][] = [
  ['context-meter', 'ContextMeter', 'ContextMeter', 'Medidor de contexto', 'Agentes', 'La ventana de contexto como una barra apilada o un campo de puntos. Apunta a un tipo para resaltarlo; Compactar reduce el chat.'],
  ['generate', 'Generate', 'Generate', 'Generar imagen', 'Agentes', 'Pulsa Generar y una imagen se resuelve bajo el vidrio, primero las formas grandes.'],
  ['voice-note', 'VoiceNote', 'VoiceNote', 'Nota de voz', 'Agentes', 'Mantén para grabar una onda, desliza a la izquierda para descartarla y suelta para reproducirla.'],
  ['step-player', 'StepPlayer', 'StepPlayer', 'Reproductor de pasos', 'Agentes', 'Pulsa reproducir y cada paso se llena como una barra antes de pasar al siguiente punto.'],
  ['action-node', 'ActionNode', 'ActionNode', 'Nodo de acción', 'Agentes', 'Tarjeta de un paso de automatización con sus controles plegados en la esquina.'],
  ['one-time-code', 'Otp', 'Otp', 'Código de un solo uso', 'Entradas', 'Seis casillas que son un solo campo: pegar, autocompletar y borrar funcionan sin más.'],
  ['label-input', 'LabelInput', 'LabelInput', 'Campo con etiqueta', 'Entradas', 'Un campo cuya etiqueta sube al borde superior cuando recibe el foco.'],
  ['slide-confirm', 'SlideConfirm', 'SlideConfirm', 'Deslizar para confirmar', 'Entradas', 'Empuja el tirador; pasada la marca, termina el recorrido por sí solo.'],
  ['liq-toggle', 'Toggle', 'Toggle', 'Interruptor líquido', 'Entradas', 'Un interruptor cuya gota se estira mientras cruza la pista.'],
  ['wake-slider', 'WakeSlider', 'WakeSlider', 'Deslizador con estela', 'Entradas', 'Un rango hecho de barras finas, sin tirador; al arrastrar rápido, las barras saltan en una estela tras la mano.'],
  ['rolling-counter', 'Counter', 'Counter', 'Contador rodante', 'Entradas', 'Un número entre menos y más cuyos dígitos ruedan como un odómetro: toca, mantén para acelerar o arrastra y lanza.'],
  ['time-scrubber', 'Scrub', 'Scrub', 'Regla de tiempo', 'Entradas', 'Arrastra la regla para fijar una hora; lánzala y se desliza hasta el paso más cercano.'],
  ['magnet-select', 'MagneticSelect', 'MagneticSelect', 'Selector magnético', 'Entradas', 'Pulsa una opción y crece mientras empuja a las demás.'],
  ['picker', 'Picker', 'Picker', 'Asignar personas', 'Entradas', 'Asigna personas desde una lista y sus caras se apilan en la píldora.'],
  ['checklist', 'Checklist', 'Checklist', 'Lista de tareas', 'Entradas', 'Marca una tarea: la casilla se llena, el visto se dibuja y el texto se tacha.'],
  ['signature', 'Signature', 'Signature', 'Firma', 'Entradas', 'Firma con el cursor; la tinta se afina con la velocidad y Borrar la rebobina trazo a trazo.'],
  ['aspect', 'Aspect', 'Aspect', 'Proporción', 'Entradas', 'Cambia el recorte entre 4:3, 1:1 y 3:4 conservando la misma área.'],
  ['like', 'Like', 'Like', 'Me gusta', 'Respuesta', 'Pulsa el corazón y estalla mientras el contador sube un dígito.'],
  ['emoji-reactions', 'Reactions', 'Reactions', 'Reacciones', 'Respuesta', 'El mensaje se convierte en una píldora de emojis; elige uno y vuela hasta su ficha mientras el contador sube.'],
  ['toast-stack', 'ToastStack', 'ToastStack', 'Pila de avisos', 'Respuesta', 'Tres avisos apilados en el borde; al apuntarlos se separan en una lista.'],
  ['pull', 'Balance', 'Balance', 'Tirar para actualizar', 'Respuesta', 'Tira de la tarjeta hacia abajo y se estira; suelta pasada la línea para actualizar.'],
  ['huddle', 'Huddle', 'Huddle', 'Sala de voz', 'Respuesta', 'Una sala de voz con dos personas. Únete y tu orbe entra mientras los demás hacen espacio.'],
  ['dock', 'GlassDock', 'GlassDock', 'Barra con lupa', 'Navegación', 'Una barra cuyos iconos crecen hacia el cursor; el más cercano crece más.'],
  ['seek', 'Seek', 'Seek', 'Búsqueda desplegable', 'Navegación', 'Pulsa el icono de búsqueda y se abre en el campo como un solo objeto.'],
  ['liq-create', 'Create', 'Create', 'Menú de crear', 'Navegación', 'Pulsa la píldora y se extiende en el menú de creación.'],
  ['sound', 'Sound', 'Sound', 'Reproduciendo ahora', 'Navegación', 'Una barra de reproducción que se abre en un reproductor completo y vuelve a plegarse.'],
  ['carousel', 'Carousel', 'Carousel', 'Carrusel', 'Navegación', 'Tarjetas en una plataforma giratoria que flotan, se inclinan bajo el cursor y giran al deslizar.'],
  ['stacked-bars', 'StackedBars', 'StackedBars', 'Barras apiladas', 'Datos', 'Un mes de visitas en barras apiladas; recórrelas y un día queda marcado con su detalle al lado.'],
  ['asset-swap', 'Swap', 'Swap', 'Intercambio de activos', 'Datos', 'Gira la flecha para invertir el intercambio; toca una moneda para elegir otra.'],
  ['todo-tower', 'Tower', 'Tower', 'Torre de tareas', 'Datos', 'Una lista de tareas apilada como ladrillos; quita una y el resto cae.'],
  ['palette', 'Palette', 'Palette', 'Paleta', 'Datos', 'Un conjunto de colores que combinan; pulsa para una paleta nueva.'],
  ['heat-word', 'HeatWord', 'HeatWord', 'Mapa de calor', 'Fondos', 'Puntos que se funden en un mapa de calor bajo el cursor; pulsa para la siguiente forma.'],
  ['particles', 'Particles', 'Particles', 'Partículas', 'Fondos', 'Los puntos huyen del cursor y vuelven a su sitio; pulsa para una onda de choque.'],
  ['ascii-wake', 'AsciiWake', 'AsciiWake', 'Estela ASCII', 'Fondos', 'Un cubo dibujado con puntos de tinta: el cursor arrastra una estela de caracteres a través de él.'],
  ['card-swap', 'CardSwap', 'CardSwap', 'Cambio de tarjetas', 'Efectos', 'Una pila de tarjetas en profundidad: pulsa o lanza la primera y pasa al fondo.'],
  ['image-compare', 'Compare', 'Compare', 'Comparar imágenes', 'Efectos', 'Arrastra la línea para comparar dos imágenes; lánzala y se desliza hasta el borde.'],
  ['image-accordion', 'Accordion', 'Accordion', 'Acordeón de imágenes', 'Efectos', 'Apunta a una imagen y se abre mientras sus vecinas ceden espacio.'],
  ['tilt', 'Tilt', 'Tilt', 'Tarjeta inclinable', 'Efectos', 'Una tarjeta que se hunde bajo el cursor en vez de levantarse.'],
  ['glass-bubble', 'LiquidGlass', 'LiquidGlass', 'Burbuja de vidrio', 'Efectos', 'Arrastra una bola de vidrio sobre una imagen y mira cómo la curva.'],
  ['eye-tracker', 'Watcher', 'Watcher', 'Ojos que siguen', 'Efectos', 'Dos ojos sobre un cubo suave que siguen el cursor por el bloque.'],
  ['drag-ball', 'Ball', 'Ball', 'Bola arrastrable', 'Efectos', 'Una bola que agarras: crece bajo el cursor y se aprieta mientras la sostienes.'],
  ['slingshot', 'Slingshot', 'Slingshot', 'Honda', 'Efectos', 'Tira de la bola y la banda se estira; suelta y vuela, rebota en las paredes y vuelve.'],
  ['folding-bill', 'FoldingBill', 'FoldingBill', 'Billete plegable', 'Efectos', 'Un billete que puedes agarrar, arrastrar y doblar.'],
]

export const bencho: Def[] = rows.map(([slug, file, name, title, category, desc]) => ({
  slug, file, name: title, category, desc, tier: 'gratis', origin: 'Bencho', dir: slug, exportName: name,
  Component: load(slug, file, name) as ComponentType<never>,
  controls: [], sounds: [], motion: '', a11y: '', ai: '', use: '', avoid: '',
}))
