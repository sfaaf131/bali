import type { Block, BlockModule } from '.'

// Bloques MIT adaptados de SmoothUI (© 2024 Eduardo Calvo) y Motion Primitives (© Ibelick).
// Cada uno vive en src/blocks/curated/<slug> con su propio CSS y conserva el aviso de licencia en su cabecera.
const mods = import.meta.glob<BlockModule>('./curated/*/*.tsx')

const rows: [slug: string, name: string, title: string, category: Block['category'], desc: string, motion: string, a11y: string, use: string, avoid: string][] = [
  ['dynamic-island', 'DynamicIsland', 'Isla dinámica', 'Agentes', 'Píldora que cambia de forma con resorte entre reposo, llamada, temporizador y música.', 'El ancho y el alto de la píldora siguen un resorte; el contenido entra con un fundido corto y el ecualizador late en bucle.', 'Los modos son un grupo de radio con teclado; el botón de colgar tiene nombre. Con movimiento reducido no hay ecualizador animado.', 'Estado en vivo de un agente, una llamada o un reproductor.', 'Información que el usuario debe leer con calma.'],
  ['unlock-face-id', 'UnlockFaceId', 'Desbloqueo Face ID', 'Respuesta', 'Botón biométrico: escanea con un arco giratorio y el rostro se convierte en un visto verde.', 'Un arco gira mientras escanea y el visto se dibuja con pathLength al verificar.', 'El estado se anuncia en una región de estado y el botón se desactiva mientras escanea.', 'Confirmaciones de identidad o desbloqueos.', 'Autenticación real: solo muestra el patrón visual.'],
  ['wallet-card', 'WalletCard', 'Cartera de tarjetas', 'Datos', 'Tres tarjetas apiladas; elige una y pasa al frente con un resorte.', 'Cada tarjeta se desplaza en vertical y escala según su profundidad con un resorte.', 'Cada tarjeta es un botón con nombre y aria-pressed para la que está al frente.', 'Selector de métodos de pago o cuentas.', 'Listas largas de tarjetas.'],
  ['holographic-foil', 'HolographicFoil', 'Tarjeta holográfica', 'Efectos', 'Tarjeta con inclinación 3D y un brillo prismático que sigue al puntero.', 'La inclinación y el brillo siguen al puntero con resortes amortiguados y vuelven al centro al salir.', 'Es decorativa (role img con nombre); el texto de la tarjeta mantiene contraste AA.', 'Tarjetas de edición limitada, logros o regalos.', 'Contenido que debe ser interactivo con teclado.'],
  ['siri-orb', 'SiriOrb', 'Orbe fluido IA', 'Agentes', 'Orbe de capas cromáticas cuyo giro, brillo y escala cambian con el estado.', 'Las capas giran en bucle más rápido o más lento según el modo y la escala usa un resorte.', 'Los estados son un grupo de radio y el orbe tiene un nombre con el estado actual.', 'Asistentes de voz y agentes que escuchan o piensan.', 'Pantallas con mucho texto.'],
  ['figma-comment', 'FigmaComment', 'Comentario contextual', 'Agentes', 'Pin con avatar que se despliega en un hilo donde puedes escribir una respuesta.', 'El pin y la tarjeta cambian de tamaño con un resorte y un fundido corto.', 'El botón expone aria-expanded; Escape y clic fuera cierran; el campo tiene etiqueta.', 'Comentarios sobre un diseño o una página.', 'Conversaciones largas.'],
  ['price-flow', 'PriceFlow', 'Tarifa animada', 'Datos', 'Interruptor mensual y anual con dígitos que ruedan en vertical.', 'Cada dígito sale y entra en vertical con un resorte según la dirección del cambio.', 'El interruptor tiene role switch y el precio se anuncia en texto accesible.', 'Páginas de precios.', 'Cifras que cambian varias veces por segundo.'],
  ['toolbar-dynamic', 'ToolbarDynamic', 'Barra elástica', 'Navegación', 'Barra flotante que se ensancha en un campo de búsqueda con un resorte y se pliega de nuevo.', 'El ancho y la posición de los botones se animan con layout y un resorte.', 'Es un toolbar con botones con nombre; Escape pliega la búsqueda.', 'Barras de acciones compactas.', 'Navegación principal con muchas secciones.'],
]

export const curated: Block[] = rows.map(([slug, name, title, category, desc, motion, a11y, use, avoid]) => ({
  slug, file: name, name: title, category, desc, tier: 'gratis', origin: 'MIT', dir: slug, exportName: name,
  load: mods[`./curated/${slug}/${name}.tsx`],
  controls: [], sounds: [], motion, a11y, ai: 'Cópialo tal cual: es autocontenido, usa motion y lucide-react y toma sus colores de las variables del tema.', use, avoid,
}))
