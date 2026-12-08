import type { ComponentType } from 'react'
import type { SoundName } from '../lib/sound'
import { more } from './more'
import { more2 } from './more2'
import { bencho } from './bencho'


export type Control = { key: string; label: string; min: number; max: number; step: number; value: number; unit?: string }
export type Category = 'Agentes' | 'Entradas' | 'Respuesta' | 'Navegación' | 'Datos' | 'Texto' | 'Fondos' | 'Efectos' | 'Secciones'
export type BlockModule = Record<string, ComponentType<Record<string, number>>>
export type Block = {
  slug: string; file: string; name: string; desc: string; category: Category; tier: 'gratis' | 'pro'
  load: () => Promise<BlockModule>
  wide?: boolean
  flagship?: boolean
  origin?: string; dir?: string; exportName?: string
  controls: Control[]; sounds: SoundName[]
  motion: string; a11y: string; ai: string; use: string; avoid: string
}

export type Builtin = Omit<Block, 'load'>
const builtinDemos = import.meta.glob<BlockModule>('./*.tsx')
const c = (key: string, label: string, min: number, max: number, step: number, value: number, unit?: string): Control => ({ key, label, min, max, step, value, unit })

const defs: Builtin[] = [
  {
    slug: 'prompt-box', flagship: true, file: 'PromptBox', name: 'Caja de prompt', category: 'Agentes', tier: 'gratis',
    desc: 'Entrada de chat que crece con el texto, con selector de modelo, adjuntos y un botón que pasa de enviar a detener.',
    controls: [c('replyMs', 'Duración de respuesta', 800, 5000, 100, 2200, 'ms')], sounds: ['send', 'pop', 'tick', 'off'],
    motion: 'El botón de enviar escala de 0.86 a 1 cuando hay texto. El icono sale hacia arriba y el de detener entra desde abajo (14 px). La barra de progreso es lineal y dura lo que dura la respuesta.',
    a11y: 'Enter envía, Shift+Enter agrega línea. El botón cambia su etiqueta entre "Enviar" y "Detener". El menú de modelo expone aria-expanded.',
    ai: 'Conecta `send` a tu cliente de streaming y usa `busy` como estado de la petición. No cambies la altura máxima de 140 px sin revisar el contenedor.',
    use: 'Chats, paneles de agente y barras de comandos donde el usuario escribe en lenguaje natural.', avoid: 'Formularios con campos estructurados o búsquedas de una sola palabra.',
  },
  {
    slug: 'tool-approval', flagship: true, file: 'ToolApproval', name: 'Aprobación de herramienta', category: 'Agentes', tier: 'gratis',
    desc: 'Tarjeta donde el agente pide permiso antes de ejecutar un comando, con estados de espera, ejecución, completado y denegado.',
    controls: [c('runMs', 'Duración de ejecución', 600, 4000, 100, 1800, 'ms')], sounds: ['on', 'success', 'error'],
    motion: 'La tarjeta cambia de alto con layout. El icono de estado rota −40° y escala de 0 a 1 al cambiar. Los botones salen 8 px hacia abajo.',
    a11y: 'Las acciones son botones nativos en orden de lectura: primero denegar, luego permitir. El estado se comunica con texto, no solo con color.',
    ai: 'Nunca ejecutes el comando antes de que `state` sea "running". Muestra siempre el comando literal que se va a correr.',
    use: 'Acciones del agente con efectos reales: terminal, escritura de archivos, pagos, envíos.', avoid: 'Acciones de solo lectura; pedir permiso para todo cansa al usuario.',
  },
  {
    slug: 'context-meter', file: 'ContextMeter', name: 'Medidor de contexto', category: 'Agentes', tier: 'gratis',
    desc: 'Anillo y barra apilada que muestran cuánta ventana de contexto usa la conversación, con acción de compactar.',
    controls: [c('used', 'Uso', 0, 100, 1, 72, '%'), c('warnAt', 'Umbral de aviso', 50, 95, 5, 80, '%'), c('windowK', 'Ventana', 32, 1000, 8, 200, 'k')], sounds: ['whoosh', 'pop'],
    motion: 'El arco, el porcentaje y el conteo de tokens siguen un mismo valor animado con el resorte global, así nunca se desincronizan.',
    a11y: 'El SVG tiene role="img" con el porcentaje en la etiqueta. El aviso de límite usa texto además del color de acento.',
    ai: 'Pasa `used` desde el conteo real de tokens. El reparto por tipo vive en `parts`; reemplázalo por tus datos.',
    use: 'Encabezados de chat y paneles laterales de agentes con conversaciones largas.', avoid: 'Productos donde el usuario no puede hacer nada con ese dato.',
  },
  {
    slug: 'stream-text', file: 'StreamText', name: 'Texto en streaming', category: 'Agentes', tier: 'gratis',
    desc: 'Respuesta que aparece palabra por palabra con desenfoque, precedida por un estado "Pensando" que se puede abrir.',
    controls: [c('wordsPerSecond', 'Velocidad', 4, 40, 1, 14, 'pal/s'), c('thinkMs', 'Tiempo pensando', 400, 4000, 100, 1600, 'ms')], sounds: ['tick', 'pop'],
    motion: 'Cada palabra entra con opacidad 0→1, 4 px de subida y 6 px de desenfoque en 350 ms. El brillo de "Pensando" recorre el texto cada 1.6 s.',
    a11y: 'El párrafo es una región aria-live="polite". Con movimiento reducido las palabras aparecen sin desenfoque.',
    ai: 'Alimenta `answer` con los fragmentos de tu stream; el componente no necesita saber cuándo termina, solo cuándo llega el último.',
    use: 'Respuestas de modelos y resúmenes generados.', avoid: 'Texto estático o contenido que el usuario necesita leer de inmediato.',
  },
  {
    slug: 'agent-steps', file: 'AgentSteps', name: 'Pasos del agente', category: 'Agentes', tier: 'gratis',
    desc: 'Plan de trabajo que avanza solo: cada paso pasa de pendiente a en curso y a completado con un check que se dibuja.',
    controls: [c('stepMs', 'Tiempo por paso', 300, 3000, 100, 1100, 'ms')], sounds: ['tick', 'success'],
    motion: 'El check se dibuja con pathLength en 300 ms. La barra de avance usa el resorte global. Los pasos pendientes bajan a 45% de opacidad.',
    a11y: 'Lista ordenada nativa. El contador "2/5" acompaña a la barra para no depender de ella.',
    ai: 'Sustituye el intervalo por los eventos reales del agente y mantén `at` como único estado.',
    use: 'Tareas largas con varias etapas visibles.', avoid: 'Operaciones de menos de dos segundos.',
  },
  {
    slug: 'voice-orb', flagship: true, file: 'VoiceOrb', name: 'Orbe de voz', category: 'Agentes', tier: 'gratis',
    desc: 'Avatar abstracto para agentes de voz con cuatro estados: en espera, escuchando, pensando y hablando.',
    controls: [c('hue', 'Tono', 0, 360, 1, 18, '°'), c('size', 'Tamaño', 80, 200, 4, 132, 'px')], sounds: ['on', 'off'],
    motion: 'Tres manchas de color se desplazan en bucles de 5 a 7 s y aceleran a 1.3–1.9 s al pensar. El núcleo pulsa con una secuencia distinta por estado.',
    a11y: 'Es un botón con el estado actual en la etiqueta. El estado también se muestra como texto debajo.',
    ai: 'Controla `i` desde el estado de tu sesión de voz en vez del clic. No uses el orbe como único indicador de micrófono abierto.',
    use: 'Asistentes de voz y llamadas con agentes.', avoid: 'Interfaces densas donde un avatar animado distrae.',
  },
  {
    slug: 'hold-button', flagship: true, file: 'HoldButton', name: 'Botón de mantener', category: 'Entradas', tier: 'gratis',
    desc: 'Botón para acciones destructivas que se confirma manteniéndolo pulsado mientras se llena.',
    controls: [c('duration', 'Duración', 400, 3000, 50, 1200, 'ms')], sounds: ['lift', 'success'],
    motion: 'El relleno avanza lineal durante la duración. Al soltar antes, retrocede con el resorte global. Al pulsar escala a 0.97.',
    a11y: 'Funciona con Espacio y Enter mantenidos. Soltar antes cancela sin efecto.',
    ai: 'Llama a tu acción dentro de `onComplete`. No bajes la duración de 600 ms en acciones irreversibles.',
    use: 'Borrar, cancelar suscripciones, desplegar a producción.', avoid: 'Acciones frecuentes o reversibles.',
  },
  {
    slug: 'elastic-slider', flagship: true, file: 'ElasticSlider', name: 'Deslizador elástico', category: 'Entradas', tier: 'gratis',
    desc: 'Deslizador sin perilla que engorda al tocarlo y se estira cuando arrastras más allá del límite.',
    controls: [c('stretch', 'Estiramiento', 0, 1.5, 0.05, 0.5)], sounds: ['tick'],
    motion: 'La pista pasa de 12 a 22 px de alto al pulsar. Fuera del límite se estira en X y se aplasta en Y; al soltar vuelve con el resorte global.',
    a11y: 'role="slider" con valores aria y flechas del teclado en pasos de 5.',
    ai: 'Para rangos distintos de 0–100, normaliza antes de pasar `initial`.',
    use: 'Volumen, brillo, intensidad: valores continuos sin precisión exacta.', avoid: 'Valores que deben ser exactos; usa un campo numérico.',
  },
  {
    slug: 'spring-switch', file: 'SpringSwitch', name: 'Interruptor con resorte', category: 'Entradas', tier: 'gratis',
    desc: 'Interruptor cuya perilla se ensancha al pulsarla y viaja al otro lado con un resorte.',
    controls: [c('squash', 'Ensanche', 0, 16, 1, 8, 'px')], sounds: ['on', 'off'],
    motion: 'La perilla crece en ancho mientras está pulsada y cambia de lado con layout. Encendido y apagado tienen sonidos distintos.',
    a11y: 'Botón con role="switch" y aria-checked, envuelto en una etiqueta clicable.',
    ai: 'Sube el estado `on` al padre si necesitas persistirlo.',
    use: 'Ajustes que aplican al instante.', avoid: 'Opciones que requieren guardar; usa una casilla.',
  },
  {
    slug: 'slide-tabs', file: 'SlideTabs', name: 'Pestañas deslizantes', category: 'Navegación', tier: 'gratis',
    desc: 'Pestañas con indicador que viaja entre opciones y contenido que entra desde el lado hacia donde te mueves.',
    controls: [c('travel', 'Recorrido', 0, 60, 2, 18, 'px')], sounds: ['tick'],
    motion: 'El indicador comparte layoutId. El panel entra y sale con desplazamiento, opacidad y 4 px de desenfoque según la dirección.',
    a11y: 'Roles tablist, tab y tabpanel con aria-selected.',
    ai: 'Mantén entre 2 y 5 pestañas; con más, usa un menú.',
    use: 'Vistas hermanas de un mismo objeto.', avoid: 'Navegación principal del sitio.',
  },
  {
    slug: 'sort-list', file: 'SortList', name: 'Lista reordenable', category: 'Navegación', tier: 'gratis',
    desc: 'Lista que se reordena arrastrando desde el asa; la fila se levanta y las demás se apartan.',
    controls: [c('lift', 'Elevación', 1, 1.12, 0.01, 1.04, '×')], sounds: ['lift', 'drop', 'tick'],
    motion: 'La fila arrastrada escala y gana sombra. Las vecinas se reacomodan con layout y el resorte global.',
    a11y: 'El arrastre empieza solo desde el asa, que tiene etiqueta propia. Falta soporte de teclado: agrégalo antes de producción.',
    ai: 'Usa identificadores estables como `value`, no el índice.',
    use: 'Prioridades, colas de tareas y pasos de un plan.', avoid: 'Listas de más de 30 elementos sin virtualizar.',
  },
  {
    slug: 'toast-stack', file: 'ToastStack', name: 'Avisos apilados', category: 'Respuesta', tier: 'gratis',
    desc: 'Avisos que se apilan en profundidad y se despliegan en lista al pasar el cursor.',
    controls: [c('max', 'Visibles', 1, 5, 1, 3), c('gap', 'Separación', 4, 24, 1, 10, 'px')], sounds: ['pop', 'whoosh'],
    motion: 'Apilados, cada aviso baja 8 px, escala −5% y pierde 22% de opacidad. Al desplegar se separan con el resorte global. Salen 60 px a la derecha en 180 ms.',
    a11y: 'Lista ordenada; cada aviso tiene botón de cierre con etiqueta.',
    ai: 'Conéctalo a tu cola de notificaciones y limita `max` a 3 en móvil.',
    use: 'Confirmaciones breves que no bloquean.', avoid: 'Errores que requieren una decisión; usa un diálogo.',
  },
  {
    slug: 'count-ticker', file: 'CountTicker', name: 'Contador rodante', category: 'Respuesta', tier: 'gratis',
    desc: 'Número donde cada dígito rueda en su propia columna hasta el nuevo valor.',
    controls: [c('start', 'Valor', 0, 999999, 1, 48215), c('step', 'Paso', 1, 20000, 1, 1379)], sounds: ['tick'],
    motion: 'Cada columna es un carrete de 0 a 9 que se desplaza en Y con el resorte global. Usa cifras tabulares para que el ancho no salte.',
    a11y: 'El valor completo va en aria-label y la región es aria-live.',
    ai: 'Formatea con el locale del usuario antes de dividir en caracteres.',
    use: 'Métricas, precios y saldos que cambian en vivo.', avoid: 'Valores que cambian varias veces por segundo.',
  },
  {
    slug: 'burst-like', file: 'BurstLike', name: 'Me gusta con chispas', category: 'Respuesta', tier: 'gratis',
    desc: 'Botón de reacción que lanza partículas al activarse y hace rodar el contador.',
    controls: [c('particles', 'Partículas', 4, 24, 1, 10), c('spread', 'Alcance', 16, 90, 2, 44, 'px')], sounds: ['pop', 'tick'],
    motion: 'Las partículas salen en círculo y se desvanecen en 600 ms. El icono entra desde escala 0.4. El número rueda hacia arriba al sumar y hacia abajo al restar.',
    a11y: 'Botón con aria-pressed. Las partículas son decorativas.',
    ai: 'Actualiza el contador de forma optimista y revierte si la petición falla.',
    use: 'Reacciones, favoritos y votos.', avoid: 'Acciones serias como guardar o pagar.',
  },
  {
    slug: 'tactile-dial', file: 'TactileDial', name: 'Dial con muescas', category: 'Entradas', tier: 'gratis', flagship: true,
    desc: 'Dial rotatorio de precisión con muescas mecánicas: se arrastra en círculo o en vertical, hace clic en cada muesca y se maneja con teclado.',
    controls: [c('detents', 'Muescas', 8, 48, 2, 24), c('initial', 'Valor inicial', 0, 100, 5, 65, '%')], sounds: ['tick', 'on', 'off'],
    motion: 'El indicador y el arco siguen el valor con el resorte global, así que el dial tiene inercia real. Cada muesca que cruza el valor suena con un clic corto.',
    a11y: 'Es un slider con aria-valuenow y aria-valuetext. Flechas, Re Pág, Av Pág, Inicio y Fin cambian el valor sin ratón. Los valores rápidos son botones con aria-pressed.',
    ai: 'Lee el valor desde el estado de `value`; no lo derives del ángulo. El número de muescas es un parámetro, no cambies el rango de 0 a 100.',
    use: 'Ganancia, volumen, intensidad y cualquier ajuste continuo donde importa sentir cada paso.', avoid: 'Valores que el usuario debe escribir con exactitud o listas largas de opciones.',
  },
  {
    slug: 'morph-pill', file: 'MorphPill', name: 'Píldora de estado', category: 'Agentes', tier: 'gratis', flagship: true,
    desc: 'Cápsula que cambia de forma según lo que hace el agente: espera, analiza, pide permiso y muestra el resultado.',
    controls: [c('thinkMs', 'Duración del análisis', 600, 4000, 100, 1500, 'ms')], sounds: ['on', 'success', 'error', 'tick'],
    motion: 'El contenedor cambia de ancho, alto y radio con layout y el resorte global. El contenido nuevo entra con 4 px de subida y los cinco trazos laten mientras el agente analiza.',
    a11y: 'Un estado de texto con role="status" anuncia cada fase. Los botones son nativos y el foco pasa al primer botón nuevo tras cada acción. Con movimiento reducido no hay latido.',
    ai: 'Conecta cada fase al estado real de tu agente y pide permiso antes de ejecutar el comando que muestra. Los sonidos solo suenan por acciones del usuario.',
    use: 'Estado en vivo de un agente con una aprobación en medio: despliegues, comandos, escrituras.', avoid: 'Procesos sin pasos intermedios o acciones que no necesitan permiso.',
  },
  {
    slug: 'radial-menu', file: 'RadialMenu', name: 'Menú radial', category: 'Navegación', tier: 'gratis', flagship: true,
    desc: 'Seis acciones que se abren en círculo alrededor de un botón: se eligen con clic, arrastrando y soltando, o con el teclado.',
    controls: [c('radius', 'Radio', 56, 100, 2, 78, 'px')], sounds: ['tick', 'pop', 'on'],
    motion: 'Las acciones salen del centro con retraso escalonado de 25 ms y el resorte global. El + gira 45° para convertirse en ×.',
    a11y: 'El botón expone aria-haspopup y aria-expanded; el menú usa role="menu". Flechas, Inicio, Fin y Escape funcionan, y la última acción se anuncia en una región aria-live.',
    ai: 'Sustituye `actions` por tus acciones, mantén un máximo de seis y no dependas del gesto de arrastre: el clic y el teclado deben seguir funcionando.',
    use: 'Acciones rápidas sobre un elemento: editores, lienzos, tarjetas y herramientas táctiles.', avoid: 'Más de seis acciones o menús de navegación principal.',
  },
  {
    slug: 'inertia-deck', file: 'InertiaDeck', name: 'Mazo con inercia', category: 'Efectos', tier: 'gratis', flagship: true,
    desc: 'Mazo de tarjetas que se arrastra y se lanza: un golpe rápido manda la de arriba al fondo y soltar antes la devuelve a su sitio.',
    controls: [c('tilt', 'Inclinación', 0, 30, 1, 14, '°')], sounds: ['whoosh', 'tick'],
    motion: 'La rotación sale del arrastre horizontal. Las tarjetas de abajo asoman con escala y desplazamiento vertical sobre el resorte global.',
    a11y: 'El mazo es un grupo enfocable con flechas izquierda y derecha, y hay botones para anterior, siguiente y mezclar. Solo la tarjeta de arriba es accesible; el contador se anuncia.',
    ai: 'Cambia `cards` por tu contenido y mantén los botones: el arrastre nunca debe ser el único modo de pasar de tarjeta.',
    use: 'Revisar elementos uno por uno: ejemplos, tarjetas de aprendizaje o propuestas.', avoid: 'Listas largas o contenido que se compara entre sí.',
  },
  {
    slug: 'split-diff-scrubber', file: 'SplitDiffScrubber', name: 'Revisión de diff', category: 'Agentes', tier: 'gratis', flagship: true,
    desc: 'Instrumento para revisar los cambios de un agente: acepta o descarta cada bloque y cambia entre cambios, antes y después.',
    controls: [c('hunks', 'Cambios', 1, 3, 1, 3)], sounds: ['success', 'off', 'tick'],
    motion: 'El selector de vista desliza su indicador con el resorte global. Al revisar un cambio, su cuerpo se pliega con altura animada y la barra de progreso avanza.',
    a11y: 'Cada botón nombra el cambio al que afecta. El progreso es un progressbar, el resumen final es aria-live y el estado se comunica con texto además del color.',
    ai: 'Sustituye `hunkData` por el diff real y aplica en tu código solo los bloques aceptados. Descartar nunca debe modificar archivos.',
    use: 'Revisión humana de cambios propuestos por un agente antes de aplicarlos.', avoid: 'Diffs muy largos o revisiones donde no hay nada que decidir.',
  },
]

const order: Category[] = ['Agentes', 'Entradas', 'Respuesta', 'Navegación', 'Datos', 'Texto', 'Fondos', 'Efectos', 'Secciones']
// Los bloques propios que tienen un equivalente mejor en el código abierto importado salen del catálogo.
const replaced = ['context-meter', 'toast-stack', 'burst-like']
const builtins: Block[] = [...defs, ...more, ...more2].filter((d) => !replaced.includes(d.slug)).map((d) => ({
  ...d,
  load: builtinDemos[`./${d.file}.tsx`],
}))
export const featured = ['tactile-dial', 'morph-pill', 'radial-menu', 'split-diff-scrubber', 'inertia-deck', 'prompt-box', 'tool-approval', 'hold-button', 'elastic-slider', 'magnetic-button', 'voice-orb', 'bar-chart', 'context-meter', 'card-swap', 'stacked-bars', 'wake-slider', 'asset-swap', 'toast-stack']
const lead = (b: Block) => { const n = featured.indexOf(b.slug); return n < 0 ? featured.length : n }
export const blocks = [...bencho, ...builtins].sort((a, b) =>
  (b.flagship ? 1 : 0) - (a.flagship ? 1 : 0) || (a.flagship && b.flagship ? lead(a) - lead(b) : 0) ||
  (a.origin ? 1 : 0) - (b.origin ? 1 : 0) || order.indexOf(a.category) - order.indexOf(b.category))
export const categories: Category[] = order
export const bySlug = (slug?: string) => blocks.find((b) => b.slug === slug)
export const defaults = (b: Block) => Object.fromEntries(b.controls.map((k) => [k.key, k.value]))
export const freeCount = blocks.filter((b) => b.tier === 'gratis').length
