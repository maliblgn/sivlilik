// What the match receives once both devices are connected. Side 0 created the room.
export type Link = {
  roomId?: string
  side: 0 | 1
  names: [string, string]
  send: (message: unknown) => void
  listen: (handler: (message: unknown) => void) => () => void
  report: (round: number, winner: 0 | 1) => void
}
