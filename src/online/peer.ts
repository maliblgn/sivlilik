import { Peer, type DataConnection } from 'peerjs'

// The two devices talk directly; the public PeerJS broker only introduces them.
const prefix = 'sivlilik-gokyuzu-'
const ping = 'ping'
type Events = { onMessage: (message: unknown) => void, onPeer: (here: boolean) => void }

export function connect(code: string, host: boolean, { onMessage, onPeer }: Events) {
  let peer: Peer | undefined, link: DataConnection | undefined
  let closed = false, seen = 0, retry = 0

  function drop(connection: DataConnection) {
    if (link !== connection) return
    link = undefined
    connection.close()
    onPeer(false)
    if (!host) later(dial)
  }

  function adopt(connection: DataConnection) {
    link = connection
    seen = Date.now()
    connection.on('open', () => { seen = Date.now(); onPeer(true) })
    connection.on('data', message => {
      seen = Date.now()
      if (message !== ping) onMessage(message)
    })
    connection.on('close', () => drop(connection))
    connection.on('error', () => drop(connection))
  }

  function later(run: () => void) {
    clearTimeout(retry)
    retry = window.setTimeout(() => { if (!closed) run() }, 2000)
  }

  function dial() {
    if (peer && !peer.destroyed && !peer.disconnected && !link) adopt(peer.connect(prefix + code, { reliable: true }))
  }

  function start() {
    peer = host ? new Peer(prefix + code) : new Peer()
    peer.on('open', () => { if (!host) dial() })
    peer.on('connection', connection => {
      // A room holds two players; a third caller is turned away.
      if (link?.open && Date.now() - seen < 6000) connection.on('open', () => connection.close())
      else {
        const old = link
        adopt(connection)
        old?.close()
      }
    })
    peer.on('disconnected', () => later(() => { if (peer?.disconnected && !peer.destroyed) peer.reconnect() }))
    peer.on('error', error => {
      if (error.type === 'peer-unavailable') {
        if (link) drop(link)
        else later(dial)
        // After a reload the broker holds the old id for a moment.
      } else if (error.type === 'unavailable-id' || error.type === 'network' || error.type === 'server-error') {
        peer?.destroy()
        later(start)
      }
    })
  }

  // A closed tab does not always close the channel, so silence counts as gone.
  const beat = window.setInterval(() => {
    if (link?.open) link.send(ping)
    if (link && Date.now() - seen > 8000) drop(link)
  }, 2000)
  start()

  return {
    send(message: unknown) {
      if (link?.open) link.send(message)
    },
    close() {
      closed = true
      clearTimeout(retry)
      clearInterval(beat)
      peer?.destroy()
    },
  }
}
