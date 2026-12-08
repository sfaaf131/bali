import type { ComponentType } from 'react'
import type { SoundName } from '../lib/sound'
import HoldButton from './HoldButton'
import ElasticSlider from './ElasticSlider'
import SpringSwitch from './SpringSwitch'
import SlideTabs from './SlideTabs'
import OtpField from './OtpField'
import ContextMeter from './ContextMeter'
import StreamText from './StreamText'
import PromptBox from './PromptBox'
import ToolApproval from './ToolApproval'
import ToastStack from './ToastStack'
import CountTicker from './CountTicker'
import VoiceOrb from './VoiceOrb'
import BurstLike from './BurstLike'
import SortList from './SortList'
import AgentSteps from './AgentSteps'
import { more } from './more'
import { more2 } from './more2'
import { bencho } from './bencho'


export type Control = { key: string; label: string; min: number; max: number; step: number; value: number; unit?: string }
export type Category = 'Agentes' | 'Entradas' | 'Respuesta' | 'Navegación' | 'Datos' | 'Texto' | 'Fondos' | 'Efectos' | 'Secciones'
export type Block = {
  slug: string; file: string; name: string; desc: string; category: Category; tier: 'gratis' | 'pro'
  Component: ComponentType<Record<string, number>>
  wide?: boolean
  origin?: string; dir?: string; exportName?: string
  controls: Control[]; sounds: SoundName[]
  motion: string; a11y: string; ai: string; use: string; avoid: string
}

export type Def = Omit<Block, 'Component'> & { Component: ComponentType<never> }
const c = (key: string, label: string, min: number, max: number, step: number, value: number, unit?: string): Control => ({ key, label, min, max, step, value, unit })

const defs: Def[] = [
  {
    slug: 'prompt-box', file: 'PromptBox', name: 'Caja de prompt', category: 'Agentes', tier: 'gratis', Component: PromptBox,
    desc: 'Entrada de chat que crece con el texto, con selector de modelo, adjuntos y un botón que pasa de enviar a detener.',
    controls: [c('replyMs', 'Duración de respuesta', 800, 5000, 100, 2200, 'ms')], sounds: ['send', 'pop', 'tick', 'off'],
    motion: 'El botón de enviar escala de 0.86 a 1 cuando hay texto. El icono sale hacia arriba y el de detener entra desde abajo (14 px). La barra de progreso es lineal y dura lo que dura la respuesta.',
    a11y: 'Enter envía, Shift+Enter agrega línea. El botón cambia su etiqueta entre "Enviar" y "Detener". El menú de modelo expone aria-expanded.',
    ai: 'Conecta `send` a tu cliente de streaming y usa `busy` como estado de la petición. No cambies la altura máxima de 140 px sin revisar el contenedor.',
    use: 'Chats, paneles de agente y barras de comandos donde el usuario escribe en lenguaje natural.', avoid: 'Formularios con campos estructurados o búsquedas de una sola palabra.',
  },
  {
    slug: 'tool-approval', file: 'ToolApproval', name: 'Aprobación de herramienta', category: 'Agentes', tier: 'gratis', Component: ToolApproval,
    desc: 'Tarjeta donde el agente pide permiso antes de ejecutar un comando, con estados de espera, ejecución, completado y denegado.',
    controls: [c('runMs', 'Duración de ejecución', 600, 4000, 100, 1800, 'ms')], sounds: ['on', 'success', 'error'],
    motion: 'La tarjeta cambia de alto con layout. El icono de estado rota −40° y escala de 0 a 1 al cambiar. Los botones salen 8 px hacia abajo.',
    a11y: 'Las acciones son botones nativos en orden de lectura: primero denegar, luego permitir. El estado se comunica con texto, no solo con color.',
    ai: 'Nunca ejecutes el comando antes de que `state` sea "running". Muestra siempre el comando literal que se va a correr.',
    use: 'Acciones del agente con efectos reales: terminal, escritura de archivos, pagos, envíos.', avoid: 'Acciones de solo lectura; pedir permiso para todo cansa al usuario.',
  },
  {
    slug: 'context-meter', file: 'ContextMeter', name: 'Medidor de contexto', category: 'Agentes', tier: 'gratis', Component: ContextMeter,
    desc: 'Anillo y barra apilada que muestran cuánta ventana de contexto usa la conversación, con acción de compactar.',
    controls: [c('used', 'Uso', 0, 100, 1, 72, '%'), c('warnAt', 'Umbral de aviso', 50, 95, 5, 80, '%'), c('windowK', 'Ventana', 32, 1000, 8, 200, 'k')], sounds: ['whoosh', 'pop'],
    motion: 'El arco, el porcentaje y el conteo de tokens siguen un mismo valor animado con el resorte global, así nunca se desincronizan.',
    a11y: 'El SVG tiene role="img" con el porcentaje en la etiqueta. El aviso de límite usa texto además del color de acento.',
    ai: 'Pasa `used` desde el conteo real de tokens. El reparto por tipo vive en `parts`; reemplázalo por tus datos.',
    use: 'Encabezados de chat y paneles laterales de agentes con conversaciones largas.', avoid: 'Productos donde el usuario no puede hacer nada con ese dato.',
  },
  {
    slug: 'stream-text', file: 'StreamText', name: 'Texto en streaming', category: 'Agentes', tier: 'pro', Component: StreamText,
    desc: 'Respuesta que aparece palabra por palabra con desenfoque, precedida por un estado "Pensando" que se puede abrir.',
    controls: [c('wordsPerSecond', 'Velocidad', 4, 40, 1, 14, 'pal/s'), c('thinkMs', 'Tiempo pensando', 400, 4000, 100, 1600, 'ms')], sounds: ['tick', 'pop'],
    motion: 'Cada palabra entra con opacidad 0→1, 4 px de subida y 6 px de desenfoque en 350 ms. El brillo de "Pensando" recorre el texto cada 1.6 s.',
    a11y: 'El párrafo es una región aria-live="polite". Con movimiento reducido las palabras aparecen sin desenfoque.',
    ai: 'Alimenta `answer` con los fragmentos de tu stream; el componente no necesita saber cuándo termina, solo cuándo llega el último.',
    use: 'Respuestas de modelos y resúmenes generados.', avoid: 'Texto estático o contenido que el usuario necesita leer de inmediato.',
  },
  {
    slug: 'agent-steps', file: 'AgentSteps', name: 'Pasos del agente', category: 'Agentes', tier: 'pro', Component: AgentSteps,
    desc: 'Plan de trabajo que avanza solo: cada paso pasa de pendiente a en curso y a completado con un check que se dibuja.',
    controls: [c('stepMs', 'Tiempo por paso', 300, 3000, 100, 1100, 'ms')], sounds: ['tick', 'success'],
    motion: 'El check se dibuja con pathLength en 300 ms. La barra de avance usa el resorte global. Los pasos pendientes bajan a 45% de opacidad.',
    a11y: 'Lista ordenada nativa. El contador "2/5" acompaña a la barra para no depender de ella.',
    ai: 'Sustituye el intervalo por los eventos reales del agente y mantén `at` como único estado.',
    use: 'Tareas largas con varias etapas visibles.', avoid: 'Operaciones de menos de dos segundos.',
  },
  {
    slug: 'voice-orb', file: 'VoiceOrb', name: 'Orbe de voz', category: 'Agentes', tier: 'pro', Component: VoiceOrb,
    desc: 'Avatar abstracto para agentes de voz con cuatro estados: en espera, escuchando, pensando y hablando.',
    controls: [c('hue', 'Tono', 0, 360, 1, 18, '°'), c('size', 'Tamaño', 80, 200, 4, 132, 'px')], sounds: ['on', 'off'],
    motion: 'Tres manchas de color se desplazan en bucles de 5 a 7 s y aceleran a 1.3–1.9 s al pensar. El núcleo pulsa con una secuencia distinta por estado.',
    a11y: 'Es un botón con el estado actual en la etiqueta. El estado también se muestra como texto debajo.',
    ai: 'Controla `i` desde el estado de tu sesión de voz en vez del clic. No uses el orbe como único indicador de micrófono abierto.',
    use: 'Asistentes de voz y llamadas con agentes.', avoid: 'Interfaces densas donde un avatar animado distrae.',
  },
  {
    slug: 'hold-button', file: 'HoldButton', name: 'Botón de mantener', category: 'Entradas', tier: 'gratis', Component: HoldButton,
    desc: 'Botón para acciones destructivas que se confirma manteniéndolo pulsado mientras se llena.',
    controls: [c('duration', 'Duración', 400, 3000, 50, 1200, 'ms')], sounds: ['lift', 'success'],
    motion: 'El relleno avanza lineal durante la duración. Al soltar antes, retrocede con el resorte global. Al pulsar escala a 0.97.',
    a11y: 'Funciona con Espacio y Enter mantenidos. Soltar antes cancela sin efecto.',
    ai: 'Llama a tu acción dentro de `onComplete`. No bajes la duración de 600 ms en acciones irreversibles.',
    use: 'Borrar, cancelar suscripciones, desplegar a producción.', avoid: 'Acciones frecuentes o reversibles.',
  },
  {
    slug: 'elastic-slider', file: 'ElasticSlider', name: 'Deslizador elástico', category: 'Entradas', tier: 'gratis', Component: ElasticSlider,
    desc: 'Deslizador sin perilla que engorda al tocarlo y se estira cuando arrastras más allá del límite.',
    controls: [c('stretch', 'Estiramiento', 0, 1.5, 0.05, 0.5)], sounds: ['tick'],
    motion: 'La pista pasa de 12 a 22 px de alto al pulsar. Fuera del límite se estira en X y se aplasta en Y; al soltar vuelve con el resorte global.',
    a11y: 'role="slider" con valores aria y flechas del teclado en pasos de 5.',
    ai: 'Para rangos distintos de 0–100, normaliza antes de pasar `initial`.',
    use: 'Volumen, brillo, intensidad: valores continuos sin precisión exacta.', avoid: 'Valores que deben ser exactos; usa un campo numérico.',
  },
  {
    slug: 'spring-switch', file: 'SpringSwitch', name: 'Interruptor con resorte', category: 'Entradas', tier: 'gratis', Component: SpringSwitch,
    desc: 'Interruptor cuya perilla se ensancha al pulsarla y viaja al otro lado con un resorte.',
    controls: [c('squash', 'Ensanche', 0, 16, 1, 8, 'px')], sounds: ['on', 'off'],
    motion: 'La perilla crece en ancho mientras está pulsada y cambia de lado con layout. Encendido y apagado tienen sonidos distintos.',
    a11y: 'Botón con role="switch" y aria-checked, envuelto en una etiqueta clicable.',
    ai: 'Sube el estado `on` al padre si necesitas persistirlo.',
    use: 'Ajustes que aplican al instante.', avoid: 'Opciones que requieren guardar; usa una casilla.',
  },
  {
    slug: 'otp-field', file: 'OtpField', name: 'Campo de código', category: 'Entradas', tier: 'pro', Component: OtpField,
    desc: 'Entrada de código de un solo uso con verificación, estado correcto y sacudida cuando no coincide.',
    controls: [c('length', 'Dígitos', 4, 8, 1, 6)], sounds: ['tick', 'success', 'error'],
    motion: 'Cada dígito entra desde 12 px abajo con escala 0.6. El error sacude la fila 9 px en 360 ms y la limpia a los 900 ms.',
    a11y: 'Un único input real con autocomplete="one-time-code", así funcionan el pegado y el autocompletado del sistema. El resultado se anuncia con aria-live.',
    ai: 'Reemplaza la comparación con `expected` por la llamada a tu API de verificación.',
    use: 'Verificación en dos pasos e inicio de sesión sin contraseña.', avoid: 'Contraseñas o códigos alfanuméricos largos.',
  },
  {
    slug: 'slide-tabs', file: 'SlideTabs', name: 'Pestañas deslizantes', category: 'Navegación', tier: 'gratis', Component: SlideTabs,
    desc: 'Pestañas con indicador que viaja entre opciones y contenido que entra desde el lado hacia donde te mueves.',
    controls: [c('travel', 'Recorrido', 0, 60, 2, 18, 'px')], sounds: ['tick'],
    motion: 'El indicador comparte layoutId. El panel entra y sale con desplazamiento, opacidad y 4 px de desenfoque según la dirección.',
    a11y: 'Roles tablist, tab y tabpanel con aria-selected.',
    ai: 'Mantén entre 2 y 5 pestañas; con más, usa un menú.',
    use: 'Vistas hermanas de un mismo objeto.', avoid: 'Navegación principal del sitio.',
  },
  {
    slug: 'sort-list', file: 'SortList', name: 'Lista reordenable', category: 'Navegación', tier: 'pro', Component: SortList,
    desc: 'Lista que se reordena arrastrando desde el asa; la fila se levanta y las demás se apartan.',
    controls: [c('lift', 'Elevación', 1, 1.12, 0.01, 1.04, '×')], sounds: ['lift', 'drop', 'tick'],
    motion: 'La fila arrastrada escala y gana sombra. Las vecinas se reacomodan con layout y el resorte global.',
    a11y: 'El arrastre empieza solo desde el asa, que tiene etiqueta propia. Falta soporte de teclado: agrégalo antes de producción.',
    ai: 'Usa identificadores estables como `value`, no el índice.',
    use: 'Prioridades, colas de tareas y pasos de un plan.', avoid: 'Listas de más de 30 elementos sin virtualizar.',
  },
  {
    slug: 'toast-stack', file: 'ToastStack', name: 'Avisos apilados', category: 'Respuesta', tier: 'pro', Component: ToastStack,
    desc: 'Avisos que se apilan en profundidad y se despliegan en lista al pasar el cursor.',
    controls: [c('max', 'Visibles', 1, 5, 1, 3), c('gap', 'Separación', 4, 24, 1, 10, 'px')], sounds: ['pop', 'whoosh'],
    motion: 'Apilados, cada aviso baja 8 px, escala −5% y pierde 22% de opacidad. Al desplegar se separan con el resorte global. Salen 60 px a la derecha en 180 ms.',
    a11y: 'Lista ordenada; cada aviso tiene botón de cierre con etiqueta.',
    ai: 'Conéctalo a tu cola de notificaciones y limita `max` a 3 en móvil.',
    use: 'Confirmaciones breves que no bloquean.', avoid: 'Errores que requieren una decisión; usa un diálogo.',
  },
  {
    slug: 'count-ticker', file: 'CountTicker', name: 'Contador rodante', category: 'Respuesta', tier: 'gratis', Component: CountTicker,
    desc: 'Número donde cada dígito rueda en su propia columna hasta el nuevo valor.',
    controls: [c('start', 'Valor', 0, 999999, 1, 48215), c('step', 'Paso', 1, 20000, 1, 1379)], sounds: ['tick'],
    motion: 'Cada columna es un carrete de 0 a 9 que se desplaza en Y con el resorte global. Usa cifras tabulares para que el ancho no salte.',
    a11y: 'El valor completo va en aria-label y la región es aria-live.',
    ai: 'Formatea con el locale del usuario antes de dividir en caracteres.',
    use: 'Métricas, precios y saldos que cambian en vivo.', avoid: 'Valores que cambian varias veces por segundo.',
  },
  {
    slug: 'burst-like', file: 'BurstLike', name: 'Me gusta con chispas', category: 'Respuesta', tier: 'pro', Component: BurstLike,
    desc: 'Botón de reacción que lanza partículas al activarse y hace rodar el contador.',
    controls: [c('particles', 'Partículas', 4, 24, 1, 10), c('spread', 'Alcance', 16, 90, 2, 44, 'px')], sounds: ['pop', 'tick'],
    motion: 'Las partículas salen en círculo y se desvanecen en 600 ms. El icono entra desde escala 0.4. El número rueda hacia arriba al sumar y hacia abajo al restar.',
    a11y: 'Botón con aria-pressed. Las partículas son decorativas.',
    ai: 'Actualiza el contador de forma optimista y revierte si la petición falla.',
    use: 'Reacciones, favoritos y votos.', avoid: 'Acciones serias como guardar o pagar.',
  },
]

const order: Category[] = ['Agentes', 'Entradas', 'Respuesta', 'Navegación', 'Datos', 'Texto', 'Fondos', 'Efectos', 'Secciones']
// Los bloques propios que tienen un equivalente mejor en el código abierto importado salen del catálogo.
const replaced = ['context-meter', 'dock', 'slide-confirm', 'toast-stack', 'checklist', 'burst-like', 'otp-field', 'compare-slider', 'tilt-card', 'card-stack', 'number-stepper']
export const blocks: Block[] = [...bencho, ...[...defs, ...more, ...more2].filter((d) => !replaced.includes(d.slug))].sort((a, b) => order.indexOf(a.category) - order.indexOf(b.category)).map((d) => ({
  ...d,
  Component: d.Component as unknown as ComponentType<Record<string, number>>,
}))
export const categories: Category[] = order
export const blurbs: Record<Category, string> = {
  Agentes: 'Lo que un agente necesita mostrar: lo que piensa, lo que pide y lo que cambió.',
  Entradas: 'Controles que responden al dedo antes de que termine el gesto.',
  Respuesta: 'Confirmaciones, avisos y cifras que reaccionan a lo que pasó.',
  Navegación: 'Moverse entre vistas sin perder el hilo.',
  Datos: 'Gráficos y tablas que se dibujan solos y se dejan explorar.',
  Texto: 'Tipografía en movimiento para titulares y estados.',
  Fondos: 'Superficies vivas que no compiten con el contenido.',
  Efectos: 'Detalles de cursor y profundidad para las piezas destacadas.',
  Secciones: 'Partes completas de una página, listas para cambiarles el texto.',
}
export const featured = ['huddle', 'card-swap', 'context-meter', 'stacked-bars', 'wake-slider', 'asset-swap', 'toast-stack', 'heat-word', 'tool-approval', 'image-compare', 'eye-tracker', 'rolling-counter', 'emoji-reactions', 'like', 'voice-note', 'slingshot', 'signature', 'chat-thread', 'one-time-code', 'liq-toggle', 'dock', 'checklist', 'diff-view', 'ascii-wake']
export const bySlug = (slug?: string) => blocks.find((b) => b.slug === slug)
export const defaults = (b: Block) => Object.fromEntries(b.controls.map((k) => [k.key, k.value]))
export const freeCount = blocks.filter((b) => b.tier === 'gratis').length
