// Build-time only: renders each page to HTML so the static files carry their full content.
import { renderToString } from 'react-dom/server'
import { App as ContextaApp } from './contexta/App'
import { App as HomeApp } from './home/App'
import { App as StudioApp } from './studio/App'

export const pages = {
  'index.html': () => renderToString(<HomeApp />),
  'learn/index.html': () => renderToString(<ContextaApp />),
  'studio/index.html': () => renderToString(<StudioApp />),
}
