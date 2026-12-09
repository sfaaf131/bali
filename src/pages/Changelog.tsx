import { soundNames } from '../lib/sound'

const entries = [
  { v: '2.0.0', iso: '2026-12-09', date: '9 de diciembre de 2026', title: 'Tacto 2.0: 122 bloques MIT de alta calidad', items: [
    'El catálogo queda en 122 bloques MIT pulidos uno a uno: propios, importados de Bencho y adaptados de SmoothUI, Motion Primitives y Magic UI, todos con licencia y atribución en /licencias.txt.',
    'Tipografía editorial Bricolage Grotesque para titulares y Geist para el texto, con héroe asimétrico alineado a la izquierda y una jerarquía de radios intencional.',
    'Desplazamiento suave con Lenis, View Transitions al alternar tema claro y oscuro e iconos geométricos propios en la interfaz del sitio.',
    '/docs rediseñado con índice adhesivo y sección #privacidad: 0 cookies, 0 telemetría y borrado de datos locales con un botón.',
    'Escáner automático de seguridad del registro en las pruebas: sin eval, sin código ofuscado, sin llamadas de red y sin rutas de escape en los 123 paquetes instalables.',
    'MCP blindado por HTTP y stdio: límite de 32 KB, defensa contra contaminación de prototipos y bombas de anidamiento, orígenes restringidos y CSP en las respuestas de la API.',
    'Verificación continua en navegador real de los 122 bloques: accesibilidad WCAG, desbordes, errores de consola, CSP estricta y ausencia de cookies.',
  ] },
  { v: '2.0.0-rc.1', iso: '2026-12-08', date: '8 de diciembre de 2026', title: 'Tacto 2.0: identidad de diseño y servidor MCP', items: [
    'Sistema de diseño de precisión: paleta alabastro y obsidiana, bordes de 1 px y radios de 14 px, con contraste WCAG AA en las cinco pieles.',
    'El catálogo crece con bloques propios, 43 importados de Bencho y adaptaciones de SmoothUI y Motion Primitives, todo bajo licencia MIT.',
    'Manifiesto estructurado en /r/catalog.json y una guía para agentes en AGENTS.md.',
    'Tacto DNA: identidad de diseño portable en W3C DTCG 2025.10, con validador de contraste WCAG y de resorte, recetas de disposición y exportación a CSS, Tailwind v4 y AGENTS.md.',
    'Tacto Connect: servidor MCP de solo lectura con nueve herramientas, por stdio (scripts/mcp-server.mjs) y por HTTP (/api/mcp).',
    'Compilador de diseño (TactoSpec v1): de la intención a archivos reales, disponible por MCP y en src/platform.',
    'Tacto Upgrade (npm run upgrade-audit), api/engine.mjs con compilación determinista y estimación de costes, y billing.ts con la economía por unidad modelada (sin procesador de pagos activo).',
    'Tacto Vision: auditor determinista de calidad visual con navegador real (npm run vision).',
    'Tema y piel aplicados antes del primer pintado con un script externo (public/theme-init.js), sin JavaScript en línea y compatible con la CSP estricta.',
    'Límites comerciales honestos: la economía por unidad y la frontera del proveedor de pagos están modeladas, pero Stripe y los pagos en vivo siguen diferidos (docs/STRIPE_CHECKLIST.md).',
  ] },
  { v: '1.0.0-rc.1', iso: '2026-12-08', date: '8 de diciembre de 2026', title: 'Lanzamiento open source MIT', items: ['Distribución open source bajo licencia MIT para los 116 bloques.', 'Tipografías autoalojadas, sin peticiones a terceros.', 'Encabezados CSP y de seguridad, y metadatos sociales Open Graph.', 'Navegación móvil, foco dentro de los modales y contraste WCAG AA.', 'Inferencia exacta de dependencias en el registro y resaltado de código sin dangerouslySetInnerHTML.'] },
  { v: '0.4.0', iso: '2026-12-07', date: '7 de diciembre de 2026', title: 'De 84 a 116 bloques y nueva línea visual', items: ['Importación de 43 bloques MIT de Bencho, retirando los equivalentes propios.', 'Línea visual clara con ficha tipo banco de trabajo.', 'Carga bajo demanda del código y de los demos.'] },
  { v: '0.3.0', iso: '2026-12-07', date: '7 de diciembre de 2026', title: 'De 50 a 84 bloques', items: ['Categoría nueva, Secciones: portada, funciones, testimonios, cifras, logos, llamado final y pie de página.', 'Respuesta pasa de 3 a 11 bloques: botón con progreso, esqueleto, aviso, tooltip, estado vacío, confeti y más.', 'Agentes suma hilo de chat, razonamiento plegable, bloque de código, selector de modelo, acciones y versiones de respuesta.', 'Navegación suma diálogo, hoja inferior, menú, paginación y barra lateral; Entradas suma rango doble, calendario, buscador, contraseña y lista.', 'Datos suma anillo, ranking en vivo y línea de tiempo.'] },
  { v: '0.2.0', iso: '2026-12-07', date: '7 de diciembre de 2026', title: 'De 15 a 50 bloques', items: ['35 bloques nuevos y cuatro categorías más: Datos, Texto, Fondos y Efectos.', 'Gráficos de barras y de línea, indicador de aguja, tarjeta de métrica, tabla ordenable y mapa de actividad.', 'Revisión de cambios, árbol de archivos, terminal, fuentes citadas y sugerencias para interfaces de agentes.', 'Cinco pieles que cambian acento, radios, tipografía y fondo de todo el sitio.', 'Registro compatible con shadcn en /r y llms-full.txt con la ficha completa de cada bloque.', 'Catálogo agrupado por categoría; los demos se montan al acercarse a la pantalla.'] },
  { v: '0.1.0', iso: '2026-12-07', date: '7 de diciembre de 2026', title: 'Primera versión', items: [`15 bloques en cuatro categorías: Agentes, Entradas, Respuesta y Navegación.`, 'Sistema de movimiento con tres ajustes globales: Calma, Elástico y Seco.', `${soundNames.length} sonidos de interfaz sintetizados con Web Audio.`, 'Ficha por bloque con movimiento, accesibilidad y notas para el agente.', 'Tema claro y oscuro, buscador con Ctrl K y llms.txt.'] },
]
const next = ['Skill de diseño instalable', 'Variantes de cada bloque en Tailwind']

export default function Changelog() {
  return (
    <section className="resource-page">
      <header className="hero hero-sm resource-hero">
        <span className="eyebrow-label">Novedades</span>
        <h1 className="display">Lo que cambió y lo que viene</h1>
        <p className="lead">Nuevos bloques, mejoras de la librería y lo que está en desarrollo.</p>
      </header>
      <div className="wrap narrow release-list">
        {entries.map((e) => (
          <article key={e.v} className="log">
            <header><span className="tag">v{e.v}</span><time dateTime={e.iso}>{e.date}</time></header>
            <h2 className="h3">{e.title}</h2>
            <ul>{e.items.map((i) => <li key={i}>{i}</li>)}</ul>
          </article>
        ))}
        <article className="log">
          <header><span className="tag" data-tier="soon">En desarrollo</span></header>
          <h2 className="h3">Próximamente</h2>
          <ul>{next.map((i) => <li key={i}>{i}</li>)}</ul>
        </article>
      </div>
    </section>
  )
}
