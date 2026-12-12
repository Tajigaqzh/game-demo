import type { Board, Piece } from './tetris'

type LogPayload = { event: string; board?: Board; piece?: Piece; details?: Record<string, unknown> }
const sessionId = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`

export function logTetrisEvent(payload: LogPayload) {
  if (import.meta.env.PROD) return
  void fetch('/__mock/tetris-log', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ time: new Date().toISOString(), sessionId, ...payload }) }).catch(() => undefined)
}
