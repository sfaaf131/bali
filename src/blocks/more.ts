import type { Control, Def } from './index'
import ScrambleText from './ScrambleText'
import ShimmerText from './ShimmerText'
import WordRotate from './WordRotate'
import SplitReveal from './SplitReveal'
import DotField from './DotField'
import FlowLines from './FlowLines'
import Aurora from './Aurora'
import GridBeams from './GridBeams'
import TiltCard from './TiltCard'
import SpotlightCards from './SpotlightCards'
import MagneticButton from './MagneticButton'
import CompareSlider from './CompareSlider'
import Marquee from './Marquee'
import CardStack from './CardStack'
import Dock from './Dock'
import BarChart from './BarChart'
import LineChart from './LineChart'
import Gauge from './Gauge'
import KpiCard from './KpiCard'
import DataTable from './DataTable'
import Heatmap from './Heatmap'
import DiffView from './DiffView'
import FileTree from './FileTree'
import Terminal from './Terminal'
import Sources from './Sources'
import Suggestions from './Suggestions'
import SlideConfirm from './SlideConfirm'
import TagsInput from './TagsInput'
import NumberStepper from './NumberStepper'
import Dropzone from './Dropzone'
import Knob from './Knob'
import Rating from './Rating'
import Accordion from './Accordion'
import Stepper from './Stepper'
import ActivityPill from './ActivityPill'

const c = (key: string, label: string, min: number, max: number, step: number, value: number, unit?: string): Control => ({ key, label, min, max, step, value, unit })

export const more: Def[] = [
  {
    slug: 'scramble-text', file: 'ScrambleText', name: 'Texto descifrado', category: 'Texto', tier: 'gratis', Component: ScrambleText,
    desc: 'Línea que se revela carácter a carácter pasando por glifos aleatorios.',
    controls: [c('speed', 'Intervalo', 12, 90, 2, 34, 'ms'), c('trail', 'Cola de glifos', 2, 16, 1, 7)], sounds: ['tick'],
    motion: 'Un frente avanza un carácter por intervalo; detrás deja una cola de glifos que se resuelve en el texto final. No usa resortes: es un efecto por pasos.',
    a11y: 'El texto real va en aria-label y los glifos quedan ocultos al lector de pantalla.',
    ai: 'Usa una fuente monoespaciada para que el ancho no salte. No lo apliques a párrafos.',
    use: 'Estados de sistema, títulos técnicos y cifras que cambian.', avoid: 'Texto de lectura larga o mensajes de error.',
  },
  {
    slug: 'shimmer-text', file: 'ShimmerText', name: 'Estado pensando', category: 'Texto', tier: 'gratis', Component: ShimmerText,
    desc: 'Línea de estado con brillo que recorre el texto y cambia de frase con desenfoque.',
    controls: [c('seconds', 'Ciclo de brillo', 0.6, 4, 0.1, 1.6, 's'), c('holdMs', 'Tiempo por frase', 800, 5000, 100, 2200, 'ms')], sounds: [],
    motion: 'El brillo es un degradado que se desplaza en bucle lineal. Cada frase entra 12 px desde abajo con 4 px de desenfoque en 280 ms.',
    a11y: 'role="status" con aria-live para anunciar cada fase.',
    ai: 'Pasa las fases reales del agente; no inventes progreso que no existe.',
    use: 'Mientras el agente razona o llama herramientas.', avoid: 'Cargas con duración conocida: usa una barra de progreso.',
  },
  {
    slug: 'word-rotate', file: 'WordRotate', name: 'Palabra rotativa', category: 'Texto', tier: 'gratis', Component: WordRotate,
    desc: 'Frase donde una palabra gira en su propio hueco y el resto se reacomoda.',
    controls: [c('holdMs', 'Tiempo por palabra', 700, 5000, 100, 1800, 'ms'), c('rise', 'Recorrido', 8, 48, 2, 26, 'px')], sounds: [],
    motion: 'La palabra entra rotando en X desde −70° y sale hacia arriba. El hueco anima su ancho con layout, así el texto vecino se desliza en vez de saltar.',
    a11y: 'La frase completa con todas las variantes va en aria-label.',
    ai: 'Mantén las palabras de largo parecido para que el salto de ancho sea corto.',
    use: 'Titulares de marketing con varias audiencias.', avoid: 'Texto que el usuario necesita leer con calma.',
  },
  {
    slug: 'split-reveal', file: 'SplitReveal', name: 'Entrada por letras', category: 'Texto', tier: 'pro', Component: SplitReveal,
    desc: 'Titular donde cada letra sube con un resorte y un retraso escalonado.',
    controls: [c('stagger', 'Escalonado', 5, 90, 1, 28, 'ms'), c('rise', 'Recorrido', 8, 80, 2, 34, 'px')], sounds: ['whoosh'],
    motion: 'Cada letra sube con rotación de 8° a 0° y resorte 320/20. El retraso crece por letra; las palabras no se parten al final de línea.',
    a11y: 'El texto completo va en aria-label; las letras sueltas se ocultan al lector.',
    ai: 'Úsalo una vez por pantalla. Con textos de más de 40 caracteres baja el escalonado.',
    use: 'Titulares de portada y pantallas de bienvenida.', avoid: 'Listas, tablas o cualquier texto repetido.',
  },
  {
    slug: 'dot-field', file: 'DotField', name: 'Campo de puntos', category: 'Fondos', tier: 'gratis', Component: DotField,
    desc: 'Rejilla de puntos en canvas que respira y se aparta del cursor.',
    controls: [c('gap', 'Separación', 10, 36, 1, 18, 'px'), c('reach', 'Alcance del cursor', 30, 200, 5, 90, 'px')], sounds: [],
    motion: 'Cada punto varía su radio con una onda senoidal. Dentro del alcance del cursor se desplaza hasta 10 px y toma el color de acento.',
    a11y: 'Es decorativo: el canvas lleva aria-hidden. Con movimiento reducido se dibuja un solo cuadro.',
    ai: 'El bucle se pausa fuera de pantalla. Lee los colores de las variables CSS, no los fijes.',
    use: 'Fondos de portada y estados vacíos.', avoid: 'Detrás de texto pequeño o tablas densas.',
  },
  {
    slug: 'flow-lines', file: 'FlowLines', name: 'Líneas de flujo', category: 'Fondos', tier: 'pro', Component: FlowLines,
    desc: 'Ondas horizontales en canvas que se curvan hacia el cursor.',
    controls: [c('lines', 'Líneas', 4, 30, 1, 14), c('amplitude', 'Amplitud', 2, 40, 1, 18, 'px')], sounds: [],
    motion: 'Cada línea es una senoide con fase propia. El cursor la atrae con una campana gaussiana de unos 95 px de ancho.',
    a11y: 'Decorativo, con aria-hidden. Respeta el movimiento reducido.',
    ai: 'No subas de 30 líneas: el costo crece con el ancho del lienzo.',
    use: 'Encabezados de sección y tarjetas destacadas.', avoid: 'Pantallas con mucha información encima.',
  },
  {
    slug: 'aurora', file: 'Aurora', name: 'Aurora', category: 'Fondos', tier: 'gratis', Component: Aurora,
    desc: 'Tres manchas de color desenfocadas que derivan lentamente, hechas solo con CSS.',
    controls: [c('seconds', 'Duración del ciclo', 4, 40, 1, 14, 's'), c('blur', 'Desenfoque', 10, 90, 2, 46, 'px')], sounds: [],
    motion: 'Tres elementos se trasladan y escalan en bucles de distinta duración. No usa JavaScript.',
    a11y: 'Decorativo. La animación se detiene con prefers-reduced-motion.',
    ai: 'Los colores salen de --accent con color-mix; cambia el acento y cambia la aurora.',
    use: 'Tarjetas de precio, portadas y fondos de modal.', avoid: 'Superficies donde el contraste del texto ya es justo.',
  },
  {
    slug: 'grid-beams', file: 'GridBeams', name: 'Rejilla con haces', category: 'Fondos', tier: 'pro', Component: GridBeams,
    desc: 'Cuadrícula fina por la que viajan haces de luz horizontales y verticales.',
    controls: [c('beams', 'Haces', 1, 14, 1, 6), c('seconds', 'Duración base', 1, 8, 0.2, 3.2, 's')], sounds: [],
    motion: 'Cada haz recorre un carril de la rejilla en bucle lineal con un retraso negativo para que no arranquen juntos.',
    a11y: 'Decorativo y sin interacción. Se detiene con movimiento reducido.',
    ai: 'Los carriles van cada 28 px; si cambias el tamaño de la rejilla cambia también ese paso.',
    use: 'Secciones técnicas, fondos de terminal y portadas de documentación.', avoid: 'Fondos de formularios.',
  },
  {
    slug: 'tilt-card', file: 'TiltCard', name: 'Tarjeta inclinable', category: 'Efectos', tier: 'gratis', Component: TiltCard,
    desc: 'Tarjeta que rota en 3D hacia el cursor con un brillo que lo sigue.',
    controls: [c('tilt', 'Inclinación', 2, 30, 1, 14, '°'), c('glare', 'Brillo', 0, 90, 5, 45, '%')], sounds: [],
    motion: 'La rotación en X e Y sigue al cursor con el resorte global. El brillo es un degradado radial centrado en el puntero.',
    a11y: 'El efecto es solo visual; el contenido sigue siendo legible sin él.',
    ai: 'Mantén la perspectiva en el contenedor, no en la tarjeta, o varias tarjetas se verán inconsistentes.',
    use: 'Tarjetas de producto, planes y credenciales.', avoid: 'Listas largas de tarjetas o pantallas táctiles como única señal.',
  },
  {
    slug: 'spotlight-cards', file: 'SpotlightCards', name: 'Tarjetas con foco', category: 'Efectos', tier: 'gratis', Component: SpotlightCards,
    desc: 'Grupo de tarjetas cuyo borde y fondo se iluminan donde pasa el cursor.',
    controls: [c('size', 'Tamaño del foco', 80, 360, 10, 180, 'px')], sounds: [],
    motion: 'Un solo evento de puntero actualiza dos variables CSS por tarjeta; el foco cruza de una tarjeta a la vecina sin cortes.',
    a11y: 'No depende del foco para comunicar nada.',
    ai: 'No uses estado de React para la posición: las variables CSS evitan renders.',
    use: 'Rejillas de características y bentos.', avoid: 'Tarjetas con una sola acción principal ya destacada.',
  },
  {
    slug: 'magnetic-button', file: 'MagneticButton', name: 'Botón magnético', category: 'Efectos', tier: 'pro', Component: MagneticButton,
    desc: 'Botón que se deja atraer por el cursor cuando está cerca.',
    controls: [c('strength', 'Fuerza', 5, 90, 1, 40, '%'), c('reach', 'Alcance', 40, 220, 5, 110, 'px')], sounds: ['pop'],
    motion: 'El botón se desplaza una fracción de la distancia al cursor y el contenido la mitad, lo que da profundidad. Vuelve con el resorte global.',
    a11y: 'Sigue siendo un botón nativo; el efecto no cambia el área de foco.',
    ai: 'Úsalo en una sola llamada a la acción por pantalla.',
    use: 'Llamadas a la acción de portada.', avoid: 'Barras de herramientas o botones agrupados.',
  },
  {
    slug: 'compare-slider', file: 'CompareSlider', name: 'Comparador', category: 'Efectos', tier: 'pro', Component: CompareSlider,
    desc: 'Dos versiones de una misma vista separadas por un tirador que se arrastra.',
    controls: [c('start', 'Posición inicial', 0, 100, 1, 50, '%')], sounds: ['lift', 'drop'],
    motion: 'El corte usa clip-path, así que no hay reflujo al arrastrar. Sin animación: sigue al puntero 1 a 1.',
    a11y: 'El tirador es role="slider" y responde a las flechas en pasos de 5 %.',
    ai: 'Las dos capas deben medir exactamente lo mismo.',
    use: 'Antes y después de un rediseño o de un cambio del agente.', avoid: 'Comparar más de dos versiones.',
  },
  {
    slug: 'marquee', file: 'Marquee', name: 'Cinta continua', category: 'Efectos', tier: 'gratis', Component: Marquee,
    desc: 'Dos filas de etiquetas que se desplazan en sentidos opuestos y se detienen al pasar el cursor.',
    controls: [c('seconds', 'Duración de la vuelta', 6, 60, 1, 22, 's'), c('gap', 'Separación', 4, 28, 1, 10, 'px')], sounds: [],
    motion: 'Cada fila duplica su contenido y se traslada −50 % en bucle lineal. Los bordes se desvanecen con una máscara.',
    a11y: 'La copia duplicada lleva aria-hidden. Se detiene con movimiento reducido y al pasar el cursor.',
    ai: 'No pongas enlaces importantes dentro: se mueven.',
    use: 'Listas de capacidades, clientes o integraciones.', avoid: 'Contenido que el usuario debe leer completo.',
  },
  {
    slug: 'card-stack', file: 'CardStack', name: 'Pila de tarjetas', category: 'Efectos', tier: 'pro', Component: CardStack,
    desc: 'Tarjetas apiladas que se descartan arrastrando y vuelven al fondo de la pila.',
    controls: [c('offset', 'Separación', 4, 22, 1, 10, 'px'), c('turn', 'Giro', 0, 12, 1, 4, '°')], sounds: ['lift', 'drop', 'whoosh'],
    motion: 'Cada nivel baja, se encoge 5 % y gira en sentido alterno. Al soltar más allá de 80 px la tarjeta pasa al fondo.',
    a11y: 'Hay un botón "Siguiente tarjeta" para quien no puede arrastrar.',
    ai: 'Limita la pila visible a tres niveles; el resto va con opacidad 0.',
    use: 'Bandejas de ideas, sugerencias y tarjetas de repaso.', avoid: 'Contenido que hay que comparar lado a lado.',
  },
  {
    slug: 'dock', file: 'Dock', name: 'Barra con lupa', category: 'Navegación', tier: 'pro', Component: Dock,
    desc: 'Barra de accesos donde los iconos crecen según la cercanía del cursor.',
    controls: [c('magnify', 'Tamaño máximo', 44, 90, 1, 62, 'px'), c('reach', 'Alcance', 50, 220, 5, 110, 'px')], sounds: ['pop'],
    motion: 'El tamaño de cada icono es función de su distancia al cursor y se suaviza con el resorte global.',
    a11y: 'role="toolbar" con una etiqueta por botón.',
    ai: 'Alinea la barra por abajo para que los iconos crezcan hacia arriba.',
    use: 'Accesos principales de una app de escritorio.', avoid: 'Móvil: no hay cursor que acercar.',
  },
  {
    slug: 'bar-chart', file: 'BarChart', name: 'Barras animadas', category: 'Datos', tier: 'gratis', Component: BarChart,
    desc: 'Gráfico de barras que crece con resorte, resalta la barra activa y cambia de datos.',
    controls: [c('bars', 'Barras', 4, 12, 1, 7), c('round', 'Redondeo', 0, 14, 1, 8, 'px')], sounds: ['tick', 'whoosh'],
    motion: 'Cada barra anima su altura con el resorte global y 30 ms de retraso respecto a la anterior.',
    a11y: 'El contenedor es role="img" con descripción; el valor activo se muestra como texto.',
    ai: 'Normaliza tus datos a porcentaje de la altura. La barra activa por defecto es el máximo.',
    use: 'Series cortas: días, semanas, categorías.', avoid: 'Más de 12 valores.',
  },
  {
    slug: 'line-chart', file: 'LineChart', name: 'Línea con cursor', category: 'Datos', tier: 'gratis', Component: LineChart,
    desc: 'Curva que se dibuja sola, con área degradada y un punto que sigue al cursor.',
    controls: [c('points', 'Puntos', 5, 30, 1, 12), c('smooth', 'Suavizado', 0, 50, 1, 35, '%')], sounds: [],
    motion: 'El trazo anima pathLength de 0 a 1 en un segundo. El punto y la guía se mueven con el resorte global.',
    a11y: 'role="img" con descripción y el valor bajo el cursor como texto.',
    ai: 'Las curvas son Bézier cúbicas; con suavizado 0 quedan rectas.',
    use: 'Tendencias en el tiempo.', avoid: 'Comparar muchas series a la vez.',
  },
  {
    slug: 'gauge', file: 'Gauge', name: 'Indicador de aguja', category: 'Datos', tier: 'pro', Component: Gauge,
    desc: 'Medio círculo con arco, marcas y aguja que oscila hasta el valor.',
    controls: [c('value', 'Valor', 0, 100, 1, 68), c('ticks', 'Marcas', 5, 41, 2, 21)], sounds: [],
    motion: 'Arco, aguja y número leen el mismo valor animado. Con el ajuste Elástico la aguja rebasa y vuelve.',
    a11y: 'El valor se anuncia en la etiqueta del SVG.',
    ai: 'Limita la entrada a 0–100 antes de pasarla.',
    use: 'Puntajes, cuotas y salud de un servicio.', avoid: 'Valores sin máximo conocido.',
  },
  {
    slug: 'kpi-card', file: 'KpiCard', name: 'Tarjeta de métrica', category: 'Datos', tier: 'gratis', Component: KpiCard,
    desc: 'Cifra principal que cuenta hasta su valor, con variación y una minigráfica por periodo.',
    controls: [c('value', 'Valor base', 500, 90000, 100, 12840), c('delta', 'Variación', -40, 40, 1, 12, '%')], sounds: ['tick'],
    motion: 'El número interpola con el resorte global. La minigráfica transforma sus puntos al cambiar de periodo.',
    a11y: 'El periodo es un radiogroup. La variación usa icono y signo además del color.',
    ai: 'Formatea con el locale del usuario. No animes si el valor cambia cada segundo.',
    use: 'Tableros y resúmenes.', avoid: 'Tablas de muchas métricas: usa celdas simples.',
  },
  {
    slug: 'data-table', file: 'DataTable', name: 'Tabla ordenable', category: 'Datos', tier: 'pro', Component: DataTable,
    desc: 'Tabla cuyas filas se deslizan a su nueva posición al cambiar el orden.',
    controls: [c('rows', 'Filas', 2, 6, 1, 5)], sounds: ['tick'],
    motion: 'Las filas usan layout: cada una viaja a su nuevo sitio con el resorte global. La flecha rota 180°.',
    a11y: 'Los encabezados son botones con aria-sort.',
    ai: 'Para más de 50 filas quita layout y ordena sin animación.',
    use: 'Tablas cortas de comparación.', avoid: 'Datos paginados o virtualizados.',
  },
  {
    slug: 'heatmap', file: 'Heatmap', name: 'Mapa de actividad', category: 'Datos', tier: 'pro', Component: Heatmap,
    desc: 'Cuadrícula de días que aparece en diagonal y muestra el detalle al pasar el cursor.',
    controls: [c('weeks', 'Semanas', 6, 26, 1, 16), c('stagger', 'Escalonado', 0, 40, 1, 12, 'ms')], sounds: [],
    motion: 'Cada celda escala de 0 a 1 con un retraso proporcional a semana más día, lo que crea una onda diagonal.',
    a11y: 'role="img" con resumen; el detalle se anuncia con aria-live.',
    ai: 'Cinco niveles de intensidad calculados con color-mix sobre el acento.',
    use: 'Historial de uso o contribuciones.', avoid: 'Valores que necesitan lectura exacta.',
  },
  {
    slug: 'diff-view', file: 'DiffView', name: 'Revisión de cambios', category: 'Agentes', tier: 'gratis', Component: DiffView,
    desc: 'Cambios del agente por archivo, con aceptar o rechazar cada bloque.',
    controls: [c('collapseMs', 'Duración del cierre', 100, 800, 20, 260, 'ms')], sounds: ['success', 'off', 'tick'],
    motion: 'El bloque aceptado sale 40 px a la derecha y el rechazado a la izquierda, mientras colapsa su altura.',
    a11y: 'Cada botón nombra el archivo que afecta. Los signos + y − acompañan al color.',
    ai: 'Aplica el cambio solo cuando el usuario acepta; el rechazo debe poder deshacerse.',
    use: 'Revisar ediciones del agente antes de aplicarlas.', avoid: 'Diffs de cientos de líneas: enlaza a la vista completa.',
  },
  {
    slug: 'file-tree', file: 'FileTree', name: 'Árbol de archivos', category: 'Agentes', tier: 'gratis', Component: FileTree,
    desc: 'Árbol plegable que marca los archivos que el agente modificó o creó.',
    controls: [c('indent', 'Sangría', 8, 28, 1, 14, 'px')], sounds: ['on', 'off', 'tick'],
    motion: 'Las carpetas animan su altura con el resorte global y la flecha rota 90°.',
    a11y: 'role="tree" con treeitem y aria-expanded.',
    ai: 'Las marcas M y N salen de tu diff real. Abre por defecto la carpeta con cambios.',
    use: 'Paneles laterales de agentes de código.', avoid: 'Árboles de miles de nodos sin virtualizar.',
  },
  {
    slug: 'terminal', file: 'Terminal', name: 'Terminal en vivo', category: 'Agentes', tier: 'gratis', Component: Terminal,
    desc: 'Ventana de terminal que escribe el comando y va soltando la salida línea a línea.',
    controls: [c('typeMs', 'Velocidad de tecleo', 10, 140, 5, 45, 'ms'), c('lineMs', 'Pausa por línea', 60, 900, 20, 260, 'ms')], sounds: ['error', 'tick'],
    motion: 'El comando se escribe por intervalos fijos. Cada línea de salida entra 6 px desde la izquierda en 180 ms.',
    a11y: 'La salida está en una región aria-live. Éxito y fallo usan símbolo y color.',
    ai: 'Conecta la salida real del proceso; no simules resultados.',
    use: 'Mostrar comandos que ejecutó el agente.', avoid: 'Registros largos: usa un visor con búsqueda.',
  },
  {
    slug: 'sources', file: 'Sources', name: 'Fuentes citadas', category: 'Agentes', tier: 'pro', Component: Sources,
    desc: 'Píldora con las fuentes apiladas que se abre en una lista numerada.',
    controls: [c('overlap', 'Solape', 0, 16, 1, 9, 'px')], sounds: ['on', 'off'],
    motion: 'Los avatares se separan al abrir. La lista crece en altura y sus filas entran con 40 ms de escalonado.',
    a11y: 'Botón con aria-expanded y lista ordenada.',
    ai: 'Numera las fuentes igual que las citas del texto.',
    use: 'Respuestas con búsqueda web o documentos.', avoid: 'Respuestas sin fuentes verificables.',
  },
  {
    slug: 'suggestions', file: 'Suggestions', name: 'Sugerencias de prompt', category: 'Agentes', tier: 'gratis', Component: Suggestions,
    desc: 'Sugerencias que entran escalonadas; la elegida vuela a la caja de envío.',
    controls: [c('stagger', 'Escalonado', 0, 200, 5, 60, 'ms')], sounds: ['pop', 'off'],
    motion: 'La sugerencia elegida comparte layoutId con la píldora de destino, así se transforma en vez de desaparecer.',
    a11y: 'Son botones nativos; la selección puede quitarse.',
    ai: 'Genera las sugerencias según el contexto de la conversación y muestra cinco como máximo.',
    use: 'Estado vacío de un chat.', avoid: 'Conversaciones ya avanzadas.',
  },
  {
    slug: 'slide-confirm', file: 'SlideConfirm', name: 'Deslizar para confirmar', category: 'Entradas', tier: 'pro', Component: SlideConfirm,
    desc: 'Tirador que hay que arrastrar hasta el final para confirmar una acción.',
    controls: [c('threshold', 'Umbral', 50, 100, 1, 85, '%')], sounds: ['lift', 'success', 'drop'],
    motion: 'El relleno sigue al tirador. Si se suelta antes del umbral vuelve con el resorte global.',
    a11y: 'Con teclado, Enter confirma. La etiqueta lo indica.',
    ai: 'Úsalo solo en acciones costosas; para el resto basta un botón.',
    use: 'Despliegues, pagos y envíos.', avoid: 'Acciones frecuentes.',
  },
  {
    slug: 'tags-input', file: 'TagsInput', name: 'Campo de etiquetas', category: 'Entradas', tier: 'gratis', Component: TagsInput,
    desc: 'Campo que convierte lo escrito en etiquetas y se sacude si hay un duplicado.',
    controls: [c('max', 'Máximo', 1, 10, 1, 6)], sounds: ['pop', 'off', 'error'],
    motion: 'Las etiquetas entran desde escala 0.5 y las vecinas se reacomodan con layout. El error sacude el campo 6 px.',
    a11y: 'Enter o coma agregan; Retroceso quita la última. Cada etiqueta tiene su botón de quitar.',
    ai: 'Normaliza a minúsculas y recorta espacios antes de comparar duplicados.',
    use: 'Etiquetas, destinatarios y filtros.', avoid: 'Listas cerradas de opciones: usa una selección múltiple.',
  },
  {
    slug: 'number-stepper', file: 'NumberStepper', name: 'Contador de pasos', category: 'Entradas', tier: 'gratis', Component: NumberStepper,
    desc: 'Selector numérico donde el valor rueda en el sentido del cambio y se repite al mantener.',
    controls: [c('step', 'Paso', 1, 5, 1, 1), c('max', 'Máximo', 5, 99, 1, 20)], sounds: ['tick', 'error'],
    motion: 'El número sale hacia arriba al sumar y hacia abajo al restar, con 3 px de desenfoque. Al mantener, repite cada 90 ms tras 380 ms.',
    a11y: 'Botones con etiqueta y valor anunciado con aria-live.',
    ai: 'Deshabilita los botones en los límites en lugar de ignorar el clic.',
    use: 'Cantidades pequeñas: puestos, unidades, intentos.', avoid: 'Rangos amplios: usa un deslizador.',
  },
  {
    slug: 'dropzone', file: 'Dropzone', name: 'Zona de carga', category: 'Entradas', tier: 'pro', Component: Dropzone,
    desc: 'Área para soltar archivos con respuesta al arrastre y progreso por archivo.',
    controls: [c('uploadMs', 'Duración de subida', 400, 5000, 100, 1400, 'ms')], sounds: ['drop', 'success'],
    motion: 'La zona escala a 1.03 con un archivo encima. Cada fila aparece creciendo en altura y su barra avanza de forma lineal.',
    a11y: 'Es un botón: también abre con clic y teclado.',
    ai: 'Conecta la barra al progreso real de la subida.',
    use: 'Adjuntos de chat y carga de documentos.', avoid: 'Un único archivo obligatorio dentro de un formulario.',
  },
  {
    slug: 'knob', file: 'Knob', name: 'Perilla', category: 'Entradas', tier: 'pro', Component: Knob,
    desc: 'Dial que se gira arrastrando en vertical, con marcas que se encienden.',
    controls: [c('steps', 'Pasos', 5, 40, 1, 20), c('sweep', 'Recorrido', 120, 320, 10, 270, '°')], sounds: ['tick'],
    motion: 'La perilla rota con el resorte global. Cada paso suena una vez.',
    a11y: 'role="slider" con flechas del teclado.',
    ai: '6 px de arrastre equivalen a un paso; ajústalo si cambias el número de pasos.',
    use: 'Parámetros continuos como temperatura o volumen.', avoid: 'Valores que hay que escribir con precisión.',
  },
  {
    slug: 'rating', file: 'Rating', name: 'Calificación', category: 'Entradas', tier: 'gratis', Component: Rating,
    desc: 'Estrellas que se llenan escalonadas y describen la nota con una palabra.',
    controls: [c('stars', 'Estrellas', 3, 8, 1, 5), c('stagger', 'Escalonado', 0, 120, 5, 45, 'ms')], sounds: ['pop', 'success'],
    motion: 'Cada estrella pasa de escala 0.86 y −12° a 1 y 0° con resorte 500/16, con retraso creciente.',
    a11y: 'radiogroup con una opción por estrella y la descripción en aria-live.',
    ai: 'Permite quitar la nota volviendo a pulsar la misma estrella.',
    use: 'Valorar respuestas del agente.', avoid: 'Decisiones binarias: usa pulgar arriba o abajo.',
  },
  {
    slug: 'accordion', file: 'Accordion', name: 'Acordeón', category: 'Navegación', tier: 'gratis', Component: Accordion,
    desc: 'Lista de preguntas donde solo una está abierta y el contenido sube al aparecer.',
    controls: [c('rise', 'Recorrido del texto', 0, 24, 1, 8, 'px')], sounds: ['on', 'off'],
    motion: 'La altura anima con el resorte global y el signo más rota 45° hasta ser una equis.',
    a11y: 'Botones con aria-expanded.',
    ai: 'No anides acordeones.',
    use: 'Preguntas frecuentes y ajustes agrupados.', avoid: 'Contenido que el usuario debe comparar.',
  },
  {
    slug: 'stepper', file: 'Stepper', name: 'Asistente por pasos', category: 'Navegación', tier: 'pro', Component: Stepper,
    desc: 'Asistente con riel de progreso y contenido que entra del lado hacia el que avanzas.',
    controls: [c('travel', 'Recorrido', 0, 80, 2, 28, 'px')], sounds: ['tick', 'success'],
    motion: 'El riel se llena con scaleX. El contenido entra desde la derecha al avanzar y desde la izquierda al volver.',
    a11y: 'aria-current="step" en el paso activo; cada número es un botón.',
    ai: 'Guarda el estado de cada paso para poder volver sin perder datos.',
    use: 'Configuración inicial y flujos de alta.', avoid: 'Formularios de un solo paso.',
  },
  {
    slug: 'activity-pill', file: 'ActivityPill', name: 'Píldora de actividad', category: 'Navegación', tier: 'pro', Component: ActivityPill,
    desc: 'Píldora que se transforma entre reposo, trabajo en curso y terminado.',
    controls: [c('workMs', 'Duración del trabajo', 800, 8000, 100, 2600, 'ms')], sounds: ['send', 'success', 'off'],
    motion: 'El contenedor cambia de tamaño con layout y el contenido cruza con 4 px de desenfoque en 200 ms.',
    a11y: 'aria-live anuncia cada estado.',
    ai: 'Un solo proceso a la vez; para varios usa una lista.',
    use: 'Estado global del agente en la barra superior.', avoid: 'Notificaciones que requieren una decisión.',
  },
]
