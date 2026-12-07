import { StrictMode } from 'react'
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
