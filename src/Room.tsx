import { type FormEvent, useEffect, useRef, useState } from 'react'
import { ArrowLeft, Copy } from 'lucide-react'
import { Online } from './games/sivlilik'
import type { Link } from './online/link'
import { connect } from './online/peer'
import './room.css'

const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const hostKey = 'sivlilik:host'
const newCode = () => Array.from(crypto.getRandomValues(new Uint8Array(5)), n => alphabet[n % alphabet.length]).join('')

export default function Room({ code }: { code?: string }) {
  const [typed, setTyped] = useState('')

  function create() {
    const next = newCode()
    sessionStorage.setItem(hostKey, next)
    location.hash = '/oda/' + next
  }

  function join(event: FormEvent) {
    event.preventDefault()
    if (typed.length === 5) location.hash = '/oda/' + typed
  }

  if (code) return <Table key={code} code={code}/>

  return <main className="room">
    <a href="#/"><ArrowLeft size={18}/> Ana menü</a>
    <h1>Şivlilik <em>Gökyüzü</em></h1>
    <p>İki ayrı cihazdan oynayın: biri oda kursun, öteki kodu girsin.</p>
    <button className="primary" onClick={create}>Oda kur</button>
    <form onSubmit={join}>
      <input aria-label="Oda kodu" placeholder="Oda kodu" value={typed} maxLength={5} spellCheck={false}
        autoCapitalize="characters" onChange={e => setTyped(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}/>
      <button disabled={typed.length !== 5}>Katıl</button>
    </form>
  </main>
}

function Table({ code }: { code: string }) {
  const [side] = useState<0 | 1>(() => sessionStorage.getItem(hostKey) === code ? 0 : 1)
  const [met, setMet] = useState(false)
  const [here, setHere] = useState(false)
  const [copied, setCopied] = useState(false)
  const handlers = useRef(new Set<(message: unknown) => void>())
  const channel = useRef<ReturnType<typeof connect> | null>(null)
  const [link] = useState<Link>(() => ({
    roomId: code,
    side,
    names: ['1. oyuncu', '2. oyuncu'],
    send: message => channel.current?.send(message),
    listen(handler) {
      handlers.current.add(handler)
      return () => { handlers.current.delete(handler) }
    },
    // Nothing is stored anywhere, so there is no match history to report to.
    report: () => {},
  }))

  useEffect(() => {
    channel.current = connect(code, !side, {
      onMessage: message => handlers.current.forEach(handler => handler(message)),
      onPeer(present) {
        setHere(present)
        if (present) setMet(true)
      },
    })
    return () => channel.current?.close()
  }, [code, side])

  const exit = () => { location.hash = '/' }
  const invite = `${location.origin}/#/oda/${code}`

  if (!met) return <main className="room">
    <h1>Şivlilik <em>Gökyüzü</em></h1>
    <p>Oda kodu</p>
    <strong className="room-code">{code}</strong>
    <button onClick={() => navigator.clipboard.writeText(invite).then(() => setCopied(true), () => setCopied(false))}>
      <Copy size={16}/> {copied ? 'Kopyalandı' : 'Davet linkini kopyala'}
    </button>
    <p className="hint">{invite}</p>
    <p role="status">{side ? 'Odaya bağlanılıyor… Kodu kontrol et, oda sahibinin sayfası açık olmalı.' : 'Rakip bekleniyor…'}</p>
    <button onClick={exit}>Vazgeç</button>
  </main>

  return <>
    <Online link={link} onExit={exit}/>
    {!here && <p className="room-lost" role="status">Rakibin bağlantısı koptu, bekleniyor…</p>}
  </>
}
