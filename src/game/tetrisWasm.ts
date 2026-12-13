import type {Board, Piece} from './tetris'
type WasmCandidate = {rotation: number; x: number; score: number}
type WasmPlan = {rotation: number; x: number; commands: ('rotate' | 'left' | 'right')[]; score: number} | null
type WasmModule = {default: () => Promise<unknown>; analyze_candidates: (input: unknown) => WasmCandidate[]; choose_bot_move: (input: unknown) => WasmPlan}

let modulePromise: Promise<WasmModule> | null = null

function input(board: Board, piece: Piece) { return {board, piece: {kind: piece.type, x: piece.x, rotation: piece.rotation}} }
export async function analyzeCandidatesWithWasm(board: Board, piece: Piece) {
  modulePromise ??= import('../wasm/tetris_wasm.js') as unknown as Promise<WasmModule>
  const module = await modulePromise
  await module.default()
  return module.analyze_candidates(input(board, piece))
}
export async function chooseBotMoveWithWasm(board: Board, piece: Piece): Promise<WasmPlan> {
  modulePromise ??= import('../wasm/tetris_wasm.js') as unknown as Promise<WasmModule>
  const module = await modulePromise
  await module.default()
  return module.choose_bot_move(input(board, piece))
}
