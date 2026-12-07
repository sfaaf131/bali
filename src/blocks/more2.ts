import type { Control, Def } from './index'
import ProgressButton from './ProgressButton'
import CopyField from './CopyField'
import Skeleton from './Skeleton'
import Confetti from './Confetti'
import AlertBanner from './AlertBanner'
import Tooltip from './Tooltip'
import EmptyState from './EmptyState'
import TypingDots from './TypingDots'
import ChatThread from './ChatThread'
import Reasoning from './Reasoning'
import CodeBlock from './CodeBlock'
import ModelPicker from './ModelPicker'
import FeedbackBar from './FeedbackBar'
import ResponsePager from './ResponsePager'
import Dialog from './Dialog'
import Drawer from './Drawer'
import DropdownMenu from './DropdownMenu'
import Pagination from './Pagination'
import Sidebar from './Sidebar'
import RangeSlider from './RangeSlider'
import DatePicker from './DatePicker'
import Combobox from './Combobox'
import PasswordField from './PasswordField'
import Checklist from './Checklist'
import DonutChart from './DonutChart'
import RankBars from './RankBars'
import Timeline from './Timeline'
import SectionHero from './SectionHero'
import SectionFeatures from './SectionFeatures'
import SectionTestimonials from './SectionTestimonials'
import SectionStats from './SectionStats'
import SectionLogos from './SectionLogos'
import SectionCta from './SectionCta'
import SectionFooter from './SectionFooter'

const c = (key: string, label: string, min: number, max: number, step: number, value: number, unit?: string): Control => ({ key, label, min, max, step, value, unit })

export const more2: Def[] = [
  {
    slug: 'progress-button', file: 'ProgressButton', name: 'Botón con progreso', category: 'Respuesta', tier: 'gratis', Component: ProgressButton,
    desc: 'Botón que pasa de reposo a trabajando y a terminado sin cambiar de lugar.',
    controls: [c('workMs', 'Duración del trabajo', 600, 4000, 100, 1800, 'ms'), c('restMs', 'Pausa al terminar', 600, 3000, 100, 1600, 'ms')], sounds: ['send', 'success'],
    motion: 'El ancho cambia con layout y el resorte global. La etiqueta sale 14 px hacia arriba y la nueva entra desde abajo. El relleno avanza lineal.',
    a11y: 'Usa aria-disabled en vez de disabled para no perder el foco; el cambio de etiqueta se anuncia con aria-live.',
    ai: 'Sustituye los temporizadores por tu promesa: `busy` mientras espera y `done` al resolver.',
    use: 'Acciones que tardan entre uno y diez segundos.', avoid: 'Acciones instantáneas o procesos de minutos.',
  },
  {
    slug: 'copy-field', file: 'CopyField', name: 'Campo para copiar', category: 'Respuesta', tier: 'gratis', Component: CopyField,
    desc: 'Comando con botón de copiar que confirma con un check y una etiqueta flotante.',
    controls: [c('holdMs', 'Tiempo de confirmación', 600, 3000, 100, 1600, 'ms')], sounds: ['pop'],
    motion: 'El icono cambia con escala 0.4→1 en 140 ms. La etiqueta sube 6 px y el borde pasa a verde.',
    a11y: 'Todo el campo es un botón; su etiqueta cambia a "Copiado".',
    ai: 'Cambia `command`; no quites el catch de clipboard, falla en contextos sin permiso.',
    use: 'Comandos de instalación, claves y enlaces.', avoid: 'Texto largo que el usuario necesita leer completo.',
  },
  {
    slug: 'skeleton', file: 'Skeleton', name: 'Esqueleto de carga', category: 'Respuesta', tier: 'gratis', Component: Skeleton,
    desc: 'Marcador de carga con brillo que cede su lugar al contenido real sin salto de diseño.',
    controls: [c('loadMs', 'Duración de la carga', 500, 4000, 100, 1800, 'ms'), c('seconds', 'Ciclo del brillo', 0.6, 3, 0.1, 1.3, 's')], sounds: ['tick'],
    motion: 'El brillo recorre los huesos en bucle lineal. El contenido entra con 6 px de subida tras un fundido.',
    a11y: 'El contenedor expone aria-busy. Con movimiento reducido el brillo se detiene.',
    ai: 'Los huesos deben medir lo mismo que el contenido final para que nada salte.',
    use: 'Listas y tarjetas que cargan en menos de unos segundos.', avoid: 'Cargas largas: usa una barra de progreso.',
  },
  {
    slug: 'confetti', file: 'Confetti', name: 'Confeti', category: 'Respuesta', tier: 'pro', Component: Confetti,
    desc: 'Ráfaga de confeti en canvas con gravedad, giro y desvanecimiento.',
    controls: [c('pieces', 'Piezas', 20, 200, 10, 70), c('power', 'Fuerza', 4, 16, 1, 9)], sounds: ['success'],
    motion: 'Cada pieza sale en abanico hacia arriba, cae con gravedad 0.32 y se desvanece. El bucle se detiene solo.',
    a11y: 'El canvas es decorativo (aria-hidden). Con movimiento reducido solo suena.',
    ai: 'Dispara una sola vez por logro; los colores salen de las variables del tema.',
    use: 'Hitos reales: primera tarea, pago completado.', avoid: 'Acciones frecuentes o estados de error.',
  },
  {
    slug: 'alert-banner', file: 'AlertBanner', name: 'Aviso en línea', category: 'Respuesta', tier: 'gratis', Component: AlertBanner,
    desc: 'Aviso con tres tonos que se reemplaza en el mismo lugar y se puede cerrar.',
    controls: [c('rise', 'Desplazamiento', 0, 30, 1, 12, 'px')], sounds: ['pop', 'success', 'error', 'off'],
    motion: 'El aviso entra desde arriba y el anterior sale hacia abajo con popLayout y el resorte global.',
    a11y: 'El tono de error usa role="alert"; los demás role="status". El icono acompaña al color.',
    ai: 'Un aviso a la vez; para varios usa los avisos apilados.',
    use: 'Estados de la página: guardado, sin conexión, versión nueva.', avoid: 'Mensajes que requieren decisión: usa un diálogo.',
  },
  {
    slug: 'tooltip', file: 'Tooltip', name: 'Tooltip', category: 'Respuesta', tier: 'gratis', Component: Tooltip,
    desc: 'Tooltip con espera inicial que desaparece al pasar de un botón a otro.',
    controls: [c('delayMs', 'Espera inicial', 0, 900, 50, 350, 'ms'), c('offset', 'Separación', 2, 20, 1, 8, 'px')], sounds: [],
    motion: 'Aparece con escala 0.9→1 desde su base. Tras el primero, los siguientes se muestran sin espera durante 400 ms.',
    a11y: 'Se abre con foco y se cierra con Escape. Usa role="tooltip" y aria-describedby.',
    ai: 'No pongas acciones dentro del tooltip; solo texto y atajo.',
    use: 'Botones de solo icono.', avoid: 'Información imprescindible o pantallas táctiles.',
  },
  {
    slug: 'empty-state', file: 'EmptyState', name: 'Estado vacío', category: 'Respuesta', tier: 'pro', Component: EmptyState,
    desc: 'Estado vacío con ilustración que flota y que da paso a la lista al crear el primer elemento.',
    controls: [c('float', 'Flotación', 0, 14, 1, 6, 'px'), c('seconds', 'Ciclo', 1.5, 6, 0.1, 3.2, 's')], sounds: ['pop', 'off'],
    motion: 'Tres hojas flotan desfasadas. Al crear, el vacío se encoge y la lista sube 10 px.',
    a11y: 'La ilustración es decorativa. Cada fila tiene su botón de borrar con etiqueta.',
    ai: 'Mantén una sola acción principal en el estado vacío.',
    use: 'Listas sin datos todavía.', avoid: 'Errores de carga: explica el fallo.',
  },
  {
    slug: 'typing-dots', file: 'TypingDots', name: 'Burbuja escribiendo', category: 'Respuesta', tier: 'gratis', Component: TypingDots,
    desc: 'Burbuja de chat con tres puntos que se convierte en el mensaje al llegar.',
    controls: [c('bounce', 'Salto', 2, 12, 1, 5, 'px'), c('typeMs', 'Tiempo escribiendo', 600, 4000, 100, 1700, 'ms')], sounds: ['pop'],
    motion: 'Los puntos saltan con 140 ms de desfase. La burbuja crece desde su esquina inferior izquierda.',
    a11y: 'Los puntos tienen role="status" con texto alternativo.',
    ai: 'Muestra los puntos solo mientras no llega el primer token.',
    use: 'Chats mientras se espera la primera respuesta.', avoid: 'Esperas de más de unos segundos sin otro indicador.',
  },
  {
    slug: 'chat-thread', file: 'ChatThread', name: 'Hilo de chat', category: 'Agentes', tier: 'gratis', Component: ChatThread,
    desc: 'Conversación completa: escribe, envía y la respuesta llega palabra por palabra.',
    controls: [c('thinkMs', 'Espera antes de responder', 200, 3000, 100, 900, 'ms'), c('wordMs', 'Ritmo por palabra', 15, 150, 5, 45, 'ms')], sounds: ['send', 'pop'],
    motion: 'Cada burbuja crece desde la esquina de quien habla. La lista baja sola hasta el último mensaje.',
    a11y: 'La lista es un role="log" con aria-live; el formulario envía con Enter.',
    ai: 'Reemplaza `answers` por tu flujo de streaming y conserva los `id` estables.',
    use: 'Asistentes y paneles de agente.', avoid: 'Comentarios o foros con hilos anidados.',
  },
  {
    slug: 'reasoning', file: 'Reasoning', name: 'Razonamiento plegable', category: 'Agentes', tier: 'gratis', Component: Reasoning,
    desc: 'Bloque "Pensando…" que muestra los pasos mientras llegan y se pliega solo al terminar.',
    controls: [c('stepMs', 'Tiempo por paso', 300, 2500, 100, 900, 'ms')], sounds: ['on', 'off', 'tick'],
    motion: 'Cada paso entra 8 px desde la izquierda. Al terminar, la lista se pliega con el resorte global y aparece la respuesta.',
    a11y: 'El encabezado es un botón con aria-expanded; el tiempo pensado queda como texto.',
    ai: 'Pliega al terminar, pero deja que el usuario lo reabra.',
    use: 'Modelos que exponen su razonamiento.', avoid: 'Respuestas inmediatas sin pasos intermedios.',
  },
  {
    slug: 'code-block', file: 'CodeBlock', name: 'Bloque de código', category: 'Agentes', tier: 'gratis', Component: CodeBlock,
    desc: 'Código con pestañas por archivo, líneas destacadas y botón de copiar.',
    controls: [c('holdMs', 'Tiempo de confirmación', 600, 3000, 100, 1500, 'ms')], sounds: ['tick', 'pop'],
    motion: 'El subrayado de la pestaña viaja con layoutId. El código cambia con un fundido de 140 ms.',
    a11y: 'Pestañas con role="tab"; los números de línea no se seleccionan al copiar.',
    ai: 'El coloreado es mínimo a propósito: cámbialo por tu resaltador si lo necesitas.',
    use: 'Respuestas con uno o varios archivos.', avoid: 'Diffs: usa la revisión de cambios.',
  },
  {
    slug: 'model-picker', file: 'ModelPicker', name: 'Selector de modelo', category: 'Agentes', tier: 'pro', Component: ModelPicker,
    desc: 'Lista desplegable de modelos con descripción, resaltado que viaja y teclado completo.',
    controls: [c('rise', 'Desplazamiento', 0, 24, 1, 8, 'px')], sounds: ['tick', 'pop'],
    motion: 'La lista crece desde arriba. El resaltado se mueve entre opciones con un resorte firme.',
    a11y: 'role="listbox" con flechas, Enter y Escape; se cierra al pulsar fuera.',
    ai: 'No pongas más de seis opciones; agrupa si hay más.',
    use: 'Elegir modelo, modo o entorno.', avoid: 'Listas largas: usa el buscador con lista.',
  },
  {
    slug: 'feedback-bar', file: 'FeedbackBar', name: 'Acciones de respuesta', category: 'Agentes', tier: 'gratis', Component: FeedbackBar,
    desc: 'Copiar, valorar y regenerar bajo una respuesta, con motivos al votar en contra.',
    controls: [c('lift', 'Salto del pulgar', 0, 12, 1, 5, 'px')], sounds: ['pop', 'success', 'tick', 'whoosh'],
    motion: 'El pulgar salta y gira 14°. Regenerar da una vuelta completa. Los motivos aparecen escalonados.',
    a11y: 'Los votos son botones con aria-pressed dentro de un role="toolbar".',
    ai: 'Envía el voto al instante; el motivo es opcional.',
    use: 'Debajo de cada respuesta del asistente.', avoid: 'Contenido que no generó el modelo.',
  },
  {
    slug: 'response-pager', file: 'ResponsePager', name: 'Versiones de respuesta', category: 'Agentes', tier: 'pro', Component: ResponsePager,
    desc: 'Navegación entre respuestas regeneradas, con contador y puntos.',
    controls: [c('travel', 'Recorrido', 0, 60, 2, 24, 'px')], sounds: ['tick'],
    motion: 'El texto entra desde el lado hacia el que avanzas y la burbuja ajusta su alto con layout.',
    a11y: 'Flechas izquierda y derecha; el contador se anuncia con aria-live.',
    ai: 'Conserva todas las versiones: no descartes la anterior al regenerar.',
    use: 'Respuestas regeneradas o ramas de conversación.', avoid: 'Paginación de listas.',
  },
  {
    slug: 'dialog', file: 'Dialog', name: 'Diálogo de confirmación', category: 'Navegación', tier: 'gratis', Component: Dialog,
    desc: 'Diálogo modal con fondo desenfocado, foco atrapado y cierre con Escape.',
    controls: [c('scale', 'Escala inicial', 70, 100, 1, 92, '%'), c('blur', 'Desenfoque', 0, 10, 1, 3, 'px')], sounds: ['on', 'off', 'success'],
    motion: 'El panel entra con escala y 14 px de subida usando el resorte global; sale en 120 ms.',
    a11y: 'role="alertdialog", foco inicial en Cancelar, Tab circular y retorno del foco al botón.',
    ai: 'La acción destructiva nunca recibe el foco inicial.',
    use: 'Confirmar acciones irreversibles.', avoid: 'Avisos informativos: usa un aviso en línea.',
  },
  {
    slug: 'drawer', file: 'Drawer', name: 'Hoja inferior', category: 'Navegación', tier: 'pro', Component: Drawer,
    desc: 'Hoja que sube desde abajo y se cierra arrastrando, con la velocidad del gesto.',
    controls: [c('closeAt', 'Distancia para cerrar', 20, 160, 5, 70, 'px')], sounds: ['on', 'off'],
    motion: 'Sube con el resorte global. Al soltar, se cierra si pasó el umbral o si la velocidad supera 500 px/s.',
    a11y: 'role="dialog"; Escape y el asa la cierran. El foco entra en la primera acción.',
    ai: 'Arrastra solo desde el asa para no bloquear el scroll interno.',
    use: 'Acciones contextuales en móvil.', avoid: 'Formularios largos en escritorio.',
  },
  {
    slug: 'dropdown-menu', file: 'DropdownMenu', name: 'Menú de acciones', category: 'Navegación', tier: 'gratis', Component: DropdownMenu,
    desc: 'Menú contextual con atajos, entrada escalonada y acción destructiva separada.',
    controls: [c('stagger', 'Escalonado', 0, 80, 5, 30, 'ms')], sounds: ['tick', 'pop', 'error'],
    motion: 'El menú crece desde la esquina del botón. Las filas entran 8 px desde la derecha, una tras otra.',
    a11y: 'role="menu" con flechas, Enter, Escape y atajos de una tecla.',
    ai: 'Deja la acción destructiva al final y separada.',
    use: 'Acciones secundarias de una fila o tarjeta.', avoid: 'Navegación principal.',
  },
  {
    slug: 'pagination', file: 'Pagination', name: 'Paginación', category: 'Navegación', tier: 'gratis', Component: Pagination,
    desc: 'Paginación compacta con indicador que se desliza y puntos suspensivos.',
    controls: [c('pages', 'Páginas', 3, 30, 1, 9)], sounds: ['tick'],
    motion: 'El indicador viaja entre casillas con layoutId y el resorte global.',
    a11y: 'aria-current marca la página; flechas izquierda y derecha la cambian.',
    ai: 'Mantén siempre visibles la primera y la última página.',
    use: 'Tablas y resultados con muchas páginas.', avoid: 'Feeds con scroll infinito.',
  },
  {
    slug: 'sidebar', file: 'Sidebar', name: 'Barra lateral plegable', category: 'Navegación', tier: 'pro', Component: Sidebar,
    desc: 'Barra lateral que se contrae a iconos, con indicador activo y contadores.',
    controls: [c('wide', 'Ancho abierto', 150, 240, 5, 190, 'px'), c('narrow', 'Ancho cerrado', 44, 72, 2, 52, 'px')], sounds: ['on', 'off', 'tick'],
    motion: 'El ancho anima con el resorte global. Las etiquetas entran 6 px y salen al instante para no cortarse.',
    a11y: 'El botón expone aria-expanded; contraída, cada icono conserva su título.',
    ai: 'Guarda el estado abierto/cerrado en la preferencia del usuario.',
    use: 'Aplicaciones con varias secciones.', avoid: 'Sitios de una sola página.',
  },
  {
    slug: 'range-slider', file: 'RangeSlider', name: 'Rango doble', category: 'Entradas', tier: 'pro', Component: RangeSlider,
    desc: 'Deslizador con dos extremos que no se cruzan, para elegir un intervalo.',
    controls: [c('max', 'Máximo', 20, 200, 10, 100), c('gap', 'Separación mínima', 0, 40, 1, 10)], sounds: ['lift', 'tick', 'drop'],
    motion: 'El extremo activo crece a 1.25. Se mueve el más cercano al punto pulsado.',
    a11y: 'Dos role="slider" con flechas y valores anunciados.',
    ai: 'Respeta `gap` para que el intervalo nunca quede vacío.',
    use: 'Filtros de precio, fechas o presupuesto.', avoid: 'Un solo valor: usa el deslizador elástico.',
  },
  {
    slug: 'date-picker', file: 'DatePicker', name: 'Calendario', category: 'Entradas', tier: 'pro', Component: DatePicker,
    desc: 'Calendario mensual con meses que entran de lado y selección que viaja entre días.',
    controls: [c('travel', 'Recorrido', 0, 60, 2, 22, 'px')], sounds: ['tick', 'pop'],
    motion: 'El mes entra desde el lado hacia el que avanzas. El círculo de selección se desliza con layoutId.',
    a11y: 'Cada día es un botón con fecha completa en su etiqueta; hoy se marca con color y peso.',
    ai: 'La semana empieza en lunes; ajusta `lead` si tu región usa domingo.',
    use: 'Elegir una fecha cercana.', avoid: 'Fechas lejanas como nacimiento: usa campos de texto.',
  },
  {
    slug: 'combobox', file: 'Combobox', name: 'Buscador con lista', category: 'Entradas', tier: 'gratis', Component: Combobox,
    desc: 'Campo que filtra una lista mientras escribes, con teclado y estado sin resultados.',
    controls: [c('rows', 'Filas visibles', 2, 7, 1, 4)], sounds: ['tick', 'pop'],
    motion: 'La lista baja 6 px al abrir; las filas se reacomodan con layout al filtrar.',
    a11y: 'role="combobox" con aria-expanded y aria-controls; flechas, Enter y Escape.',
    ai: 'Filtra en el servidor si hay más de unos cientos de opciones.',
    use: 'Elegir entre muchas opciones conocidas.', avoid: 'Menos de cinco opciones: usa un selector simple.',
  },
  {
    slug: 'password-field', file: 'PasswordField', name: 'Contraseña con medidor', category: 'Entradas', tier: 'gratis', Component: PasswordField,
    desc: 'Campo de contraseña con ojo, medidor de fuerza y reglas que se marcan al cumplirse.',
    controls: [c('min', 'Largo mínimo', 6, 20, 1, 10)], sounds: ['tick'],
    motion: 'Las barras se llenan de izquierda a derecha con 40 ms de desfase. Cada check crece con el resorte global.',
    a11y: 'El botón del ojo usa aria-pressed; la fuerza se anuncia con aria-live.',
    ai: 'No bloquees pegar ni gestores de contraseñas.',
    use: 'Registro y cambio de contraseña.', avoid: 'Inicio de sesión: ahí no muestres reglas.',
  },
  {
    slug: 'checklist', file: 'Checklist', name: 'Lista de verificación', category: 'Entradas', tier: 'gratis', Component: Checklist,
    desc: 'Casillas con check que se dibuja y texto que se tacha de izquierda a derecha.',
    controls: [c('drawMs', 'Dibujo del check', 80, 600, 10, 220, 'ms')], sounds: ['on', 'off', 'success'],
    motion: 'El check se dibuja con pathLength; la caja se encoge a 0.82 y vuelve. La línea de tachado crece con el resorte global.',
    a11y: 'Son checkbox nativos ocultos visualmente, con foco visible en la caja.',
    ai: 'El sonido de éxito suena solo al completar la última.',
    use: 'Pasos previos a una acción.', avoid: 'Selección de filas en tablas.',
  },
  {
    slug: 'donut-chart', file: 'DonutChart', name: 'Gráfico de anillo', category: 'Datos', tier: 'gratis', Component: DonutChart,
    desc: 'Anillo por segmentos que se dibuja al entrar y destaca el segmento bajo el cursor.',
    controls: [c('thickness', 'Grosor', 6, 24, 1, 14), c('gap', 'Separación', 0, 8, 1, 3)], sounds: ['tick'],
    motion: 'Los segmentos se dibujan en 700 ms con 80 ms de desfase. El activo engrosa 4 px y los demás bajan a 35%.',
    a11y: 'El SVG lleva un resumen en aria-label y la leyenda es navegable con teclado.',
    ai: 'No uses más de cinco segmentos.',
    use: 'Partes de un total.', avoid: 'Comparar valores cercanos: usa barras.',
  },
  {
    slug: 'rank-bars', file: 'RankBars', name: 'Ranking en vivo', category: 'Datos', tier: 'pro', Component: RankBars,
    desc: 'Barras horizontales que cambian de valor y se reordenan solas.',
    controls: [c('everyMs', 'Actualización', 800, 6000, 100, 2200, 'ms'), c('rows', 'Filas', 3, 6, 1, 5)], sounds: [],
    motion: 'Las filas cambian de posición con layout y el resorte global; el ancho de cada barra anima a su nuevo valor.',
    a11y: 'Lista ordenada con valores en texto. Con movimiento reducido no se actualiza sola.',
    ai: 'Conecta `values` a tu fuente de datos y conserva el `key` por nombre.',
    use: 'Clasificaciones que cambian en tiempo real.', avoid: 'Datos estáticos.',
  },
  {
    slug: 'timeline', file: 'Timeline', name: 'Línea de tiempo', category: 'Datos', tier: 'gratis', Component: Timeline,
    desc: 'Eventos que aparecen en orden mientras la línea que los une se dibuja.',
    controls: [c('stagger', 'Escalonado', 60, 600, 10, 220, 'ms')], sounds: ['tick'],
    motion: 'Cada punto crece con resorte; el tramo siguiente se dibuja lineal antes del próximo punto.',
    a11y: 'Lista ordenada con hora en elemento time.',
    ai: 'El último evento lleva el color de acento.',
    use: 'Historial de una tarea o despliegue.', avoid: 'Más de ocho eventos sin agrupar.',
  },
  {
    slug: 'section-hero', file: 'SectionHero', name: 'Portada', category: 'Secciones', tier: 'gratis', Component: SectionHero, wide: true,
    desc: 'Portada completa con píldora, titular por palabras, acciones y cifras de respaldo.',
    controls: [c('stagger', 'Escalonado', 20, 200, 5, 70, 'ms'), c('rise', 'Subida', 0, 60, 2, 22, 'px')], sounds: ['success', 'whoosh'],
    motion: 'Cada elemento entra con subida, desenfoque de 6 px y 550 ms, escalonado.',
    a11y: 'Un solo h2 con el titular completo; el brillo es decorativo.',
    ai: 'Cambia los textos; conserva un solo botón principal.',
    use: 'Página de inicio de un producto.', avoid: 'Páginas internas de la aplicación.',
  },
  {
    slug: 'section-features', file: 'SectionFeatures', name: 'Funciones en mosaico', category: 'Secciones', tier: 'pro', Component: SectionFeatures, wide: true,
    desc: 'Mosaico de tres funciones con ilustraciones que se dibujan al entrar en pantalla.',
    controls: [c('lift', 'Elevación al pasar', 0, 12, 1, 4, 'px')], sounds: [],
    motion: 'La rama se dibuja en 1.2 s; las barras crecen desde la base con 50 ms de desfase. Las tarjetas suben al pasar el cursor.',
    a11y: 'Las ilustraciones son decorativas; el contenido está en títulos y párrafos.',
    ai: 'Usa consultas de contenedor: se adapta al ancho donde lo pongas.',
    use: 'Explicar tres ventajas del producto.', avoid: 'Listas largas de funciones.',
  },
  {
    slug: 'section-testimonials', file: 'SectionTestimonials', name: 'Testimonios', category: 'Secciones', tier: 'pro', Component: SectionTestimonials, wide: true,
    desc: 'Testimonios que rotan solos con barra de tiempo y se detienen al pasar el cursor.',
    controls: [c('everyMs', 'Tiempo por cita', 1500, 9000, 100, 4200, 'ms')], sounds: ['tick'],
    motion: 'La cita cambia con fundido, 14 px y desenfoque. La barra del activo se llena lineal.',
    a11y: 'Se detiene con cursor o foco; con movimiento reducido no rota. Selección con role="tab".',
    ai: 'Los nombres y citas son de ejemplo: reemplázalos por testimonios reales.',
    use: 'Prueba social en la página de inicio.', avoid: 'Reseñas largas.',
  },
  {
    slug: 'section-stats', file: 'SectionStats', name: 'Franja de cifras', category: 'Secciones', tier: 'gratis', Component: SectionStats, wide: true,
    desc: 'Cuatro cifras que cuentan desde cero al entrar en pantalla.',
    controls: [c('seconds', 'Duración', 0.5, 4, 0.1, 1.6, 's')], sounds: ['tick'],
    motion: 'Cada cifra cuenta con curva de salida rápida y 120 ms de desfase.',
    a11y: 'Con movimiento reducido muestra el valor final sin contar.',
    ai: 'El número se escribe directo en el DOM para no re-renderizar en cada cuadro.',
    use: 'Resumen de resultados.', avoid: 'Cifras que cambian en vivo: usa el contador rodante.',
  },
  {
    slug: 'section-logos', file: 'SectionLogos', name: 'Franja de logos', category: 'Secciones', tier: 'gratis', Component: SectionLogos, wide: true,
    desc: 'Fila de marcas que aparecen escalonadas al entrar en pantalla.',
    controls: [c('stagger', 'Escalonado', 0, 200, 5, 60, 'ms')], sounds: [],
    motion: 'Cada marca entra con 12 px de subida y desenfoque de 4 px.',
    a11y: 'Lista con el nombre de cada marca en texto.',
    ai: 'Las marcas son ficticias: sustitúyelas por las de tus clientes.',
    use: 'Prueba social breve.', avoid: 'Si aún no tienes clientes que mostrar.',
  },
  {
    slug: 'section-cta', file: 'SectionCta', name: 'Llamado final', category: 'Secciones', tier: 'gratis', Component: SectionCta, wide: true,
    desc: 'Cierre oscuro con brillos que se mueven, campo de correo con validación y confirmación.',
    controls: [c('seconds', 'Ciclo de los brillos', 3, 24, 1, 9, 's')], sounds: ['success', 'error'],
    motion: 'Dos brillos derivan en sentidos opuestos. El formulario tiembla si el correo no es válido.',
    a11y: 'El error se anuncia con role="alert" y aria-invalid; la confirmación con role="status".',
    ai: 'Conecta `send` a tu servicio de correo.',
    use: 'Final de una página de inicio.', avoid: 'En medio de un flujo de compra.',
  },
  {
    slug: 'section-footer', file: 'SectionFooter', name: 'Pie de página', category: 'Secciones', tier: 'gratis', Component: SectionFooter, wide: true,
    desc: 'Pie con columnas de enlaces y la marca en gran tamaño que reacciona al cursor.',
    controls: [c('shift', 'Desplazamiento del enlace', 0, 12, 1, 4, 'px')], sounds: ['tick'],
    motion: 'Cada enlace se desplaza y muestra una flecha. Las letras de la marca suben 8 px al pasar.',
    a11y: 'Cada columna es un nav con etiqueta; la marca grande es decorativa.',
    ai: 'Cambia "marca" por tu nombre; el tamaño se ajusta al contenedor.',
    use: 'Cierre de cualquier sitio.', avoid: 'Aplicaciones sin navegación pública.',
  },
]
