import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Provider } from 'react-redux'
import { BrowserRouter } from 'react-router'
import { AppRoutes } from './App'
import { store } from './app/store'
import './styles/tokens.css'
import './styles/app.css'

const root = document.getElementById('root')
if (!root) throw new Error('Falta el contenedor de la aplicación')
createRoot(root).render(<StrictMode><Provider store={store}><BrowserRouter basename="/admin"><AppRoutes /></BrowserRouter></Provider></StrictMode>)
