import { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import Game from './games/sivlilik'
import Room from './Room'
import './style.css'

function App() {
  const [route, setRoute] = useState(location.hash)
  useEffect(() => {
    const navigate = () => setRoute(location.hash)
    window.addEventListener('hashchange', navigate)
    return () => window.removeEventListener('hashchange', navigate)
  }, [])
  const room = route.match(/^#\/oda(?:\/([A-Z0-9]{5}))?$/)
  return room ? <Room code={room[1]}/> : <Game/>
}

createRoot(document.getElementById('root')!).render(<App/>)
