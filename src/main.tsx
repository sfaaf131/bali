import { StrictMode } from 'react'
import '@fontsource-variable/bricolage-grotesque'
import '@fontsource-variable/geist'
import '@fontsource-variable/geist-mono'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { FeelProvider } from './lib/feel'
import App from './App'
import './styles.css'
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
