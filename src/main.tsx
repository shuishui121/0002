import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import './index.css'
import './utils/acceptanceTest'
import 'konva/lib/shapes/Circle'
import 'konva/lib/shapes/RegularPolygon'
import 'konva/lib/shapes/Wedge'
import 'konva/lib/shapes/Rect'
import 'konva/lib/shapes/Line'
import 'konva/lib/shapes/Text'
import 'konva/lib/Group'
import 'konva/lib/Layer'
import 'konva/lib/Stage'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
