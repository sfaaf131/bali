import { StrictMode } from 'react'
import '@fontsource-variable/bricolage-grotesque'
import '@fontsource-variable/geist'
import '@fontsource-variable/geist-mono'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { FeelProvider } from './lib/feel'
import { reloadOnceForStaleChunk } from './lib/chunkReload'
import App from './App'
import './blocks/tacto-tokens.css'
import './styles.css'
import './bench.css'

window.addEventListener('vite:preloadError', (event) => {
  if (reloadOnceForStaleChunk()) event.preventDefault()
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <FeelProvider>
        <App />
      </FeelProvider>
    </BrowserRouter>
  </StrictMode>,
)
