import './app.css'
import App from './App.svelte'

const app = new App({
  target: document.getElementById('app'),
})

document.getElementById('startup-status')?.remove()

export default app
