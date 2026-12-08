import { StrictMode } from 'react'
import '@fontsource-variable/plus-jakarta-sans'
import '@fontsource-variable/geist'
import '@fontsource-variable/geist-mono'
import '@fontsource/inter/latin-400.css'
import '@fontsource/inter/latin-500.css'
import '@fontsource/inter/latin-600.css'
import '@fontsource/inter/latin-700.css'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { FeelProvider } from './lib/feel'
import App from './App'
import './styles.css'
import './blocks/blocks.css'
import './studio.css'
import './site.css'
import './bench.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <FeelProvider>
        <App />
      </FeelProvider>
    </BrowserRouter>
  </StrictMode>,
)
