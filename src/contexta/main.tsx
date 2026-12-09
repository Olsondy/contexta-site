import { StrictMode } from 'react'
import { hydrateRoot } from 'react-dom/client'
import '../shared/fonts.css'
import '../shared/site.css'
import './deck.css'
import './contexta.css'
import { App } from './App'

const root = document.getElementById('root')
if (root)
  hydrateRoot(
    root,
    <StrictMode>
      <App />
    </StrictMode>,
  )
