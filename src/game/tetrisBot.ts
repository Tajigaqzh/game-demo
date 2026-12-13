import { BOARD_HEIGHT, BOARD_WIDTH, canPlace, cellsOf, clearLines, mergePiece, PIECE_TYPES, type Board, type Piece, type PieceType } from './tetris'

export type BotCommand = 'rotate' | 'left' | 'right'
export type BotPlan = { rotation: number; x: number; commands: BotCommand[]; score: number }
export type BotAnalysis = BotPlan & { metrics: { lines: number; holes: number; maxHeight: number; aggregateHeight: number; bumpiness: number; sealedHoles: number } }

type Metrics = { aggregateHeight: number; holes: number; bumpiness: number; lines: number; maxHeight: number; localHeight: number; coveredWells: number; sealedHoles: number; deepestWell: number; unsupported: number; support: number }

function localLandingHeight(board: Board, piece: Piece): number {
  const merged = mergePiece(board, piece)
  const columns = new Set(cellsOf(piece).map(({x}) => x))
  let highest = 0
  for (const x of columns) {
    for (let y = 0; y < BOARD_HEIGHT; y += 1) {
      if (merged[y][x]) { highest = Math.max(highest, BOARD_HEIGHT - y); break }
    }
  }
  return highest
}

function metrics(board: Board): Metrics {
  const heights = Array<number>(BOARD_WIDTH).fill(0)
  let holes = 0
  let coveredWells = 0
  let deepestWell = 0
  let unsupported = 0
  let support = 0
  for (let x = 0; x < BOARD_WIDTH; x += 1) {
    let foundBlock = false
    for (let y = 0; y < BOARD_HEIGHT; y += 1) {
      if (board[y][x]) {
        if (!foundBlock) heights[x] = BOARD_HEIGHT - y
        foundBlock = true
      } else if (foundBlock) holes += 1
    }
  }
  const reachable = Array.from({ length: BOARD_HEIGHT }, () => Array(BOARD_WIDTH).fill(false))
  const queue: Array<{ x: number; y: number }> = []
  for (let x = 0; x < BOARD_WIDTH; x += 1) if (!board[0][x]) { reachable[0][x] = true; queue.push({ x, y: 0 }) }
  for (let index = 0; index < queue.length; index += 1) {
    const point = queue[index]
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const x = point.x + dx
      const y = point.y + dy
      if (x >= 0 && x < BOARD_WIDTH && y >= 0 && y < BOARD_HEIGHT && !board[y][x] && !reachable[y][x]) { reachable[y][x] = true; queue.push({ x, y }) }
    }
  }
  const sealedHoles = board.reduce((sum, row, y) => sum + row.reduce((count, cell, x) => count + (!cell && !reachable[y][x] ? 1 : 0), 0), 0)
  for (let y = 0; y < BOARD_HEIGHT - 1; y += 1) for (let x = 0; x < BOARD_WIDTH; x += 1) if (board[y][x] && !board[y + 1][x]) unsupported += 1
  for (let y = 0; y < BOARD_HEIGHT; y += 1) for (let x = 0; x < BOARD_WIDTH; x += 1) if (board[y][x]) {
    if (y === BOARD_HEIGHT - 1 || board[y + 1][x]) support += 1
    if (x > 0 && board[y][x - 1]) support += 0.25
    if (x < BOARD_WIDTH - 1 && board[y][x + 1]) support += 0.25
  }
  for (let x = 0; x < BOARD_WIDTH; x += 1) {
    const left = x === 0 ? BOARD_HEIGHT : heights[x - 1]
    const right = x === BOARD_WIDTH - 1 ? BOARD_HEIGHT : heights[x + 1]
    if (heights[x] + 2 < Math.min(left, right)) {
      const depth = Math.min(left, right) - heights[x]
      coveredWells += depth
      deepestWell = Math.max(deepestWell, depth)
    }
  }
  return {
    aggregateHeight: heights.reduce((sum, height) => sum + height, 0),
    holes,
    bumpiness: heights.slice(1).reduce((sum, height, index) => sum + Math.abs(height - heights[index]), 0),
    lines: 0,
    maxHeight: Math.max(...heights),
    localHeight: 0,
    coveredWells,
    sealedHoles,
    deepestWell,
    unsupported,
    support,
  }
}

function evaluate(board: Board, piece: Piece): number {
  const merged = mergePiece(board, piece)
  const result = clearLines(merged)
  const value = metrics(result.board)
  value.lines = result.lines
  if (value.maxHeight >= BOARD_HEIGHT - 1 || value.sealedHoles > 0 && value.maxHeight >= BOARD_HEIGHT - 3) return -100000
  const danger = Math.max(0, value.maxHeight - 7)
  const heightWeight = 0.85 + danger * 0.55
  const maxHeightWeight = 2 + danger * 1.6
  const holeWeight = 320 + danger * 80
  const wellWeight = 72 + danger * 18
  const lineReward = [0, 120, 420, 900, 1800][result.lines] * Math.max(0.55, 1 - danger * 0.05)
  return lineReward + value.support * 16 - value.sealedHoles * (260 + danger * 70) - value.holes * holeWeight - value.unsupported * 28 - value.coveredWells * wellWeight - value.deepestWell * (45 + danger * 12) - value.aggregateHeight * heightWeight - value.bumpiness * 0.9 - value.maxHeight * maxHeightWeight
}

export function analyzeBotMoves(board: Board, activePiece: Piece): BotAnalysis[] {
  const candidates: BotAnalysis[] = []
  for (let rotation = 0; rotation < 4; rotation += 1) for (let x = -2; x < BOARD_WIDTH + 2; x += 1) {
    let candidate = { ...activePiece, rotation, x, y: 0 }
    if (!canPlace(board, candidate)) continue
    while (canPlace(board, { ...candidate, y: candidate.y + 1 })) candidate = { ...candidate, y: candidate.y + 1 }
    const result = clearLines(mergePiece(board, candidate))
    const value = metrics(result.board)
    const commands: BotCommand[] = Array.from({ length: (rotation - activePiece.rotation + 4) % 4 }, () => 'rotate' as BotCommand)
    if (x < activePiece.x) commands.push(...Array.from({ length: activePiece.x - x }, () => 'left' as BotCommand))
    if (x > activePiece.x) commands.push(...Array.from({ length: x - activePiece.x }, () => 'right' as BotCommand))
    candidates.push({ rotation, x, commands, score: evaluate(board, candidate), metrics: { lines: result.lines, holes: value.holes, maxHeight: value.maxHeight, aggregateHeight: value.aggregateHeight, bumpiness: value.bumpiness, sealedHoles: value.sealedHoles } })
  }
  return candidates.sort((a, b) => b.score - a.score).slice(0, 5)
}

function bestFutureScore(board: Board, type: PieceType): number {
  let best = -Infinity
  for (let rotation = 0; rotation < 4; rotation += 1) {
    for (let x = -2; x < BOARD_WIDTH + 2; x += 1) {
      let candidate = { type, rotation, x, y: 0 }
      if (!canPlace(board, candidate)) continue
      while (canPlace(board, { ...candidate, y: candidate.y + 1 })) candidate = { ...candidate, y: candidate.y + 1 }
      best = Math.max(best, evaluate(board, candidate))
    }
  }
  return best
}

export function chooseBotMove(board: Board, activePiece: Piece): BotPlan | null {
  const before = metrics(board)
  const repairMode = before.holes > 0 || before.sealedHoles > 0
  const heightDanger = before.maxHeight >= 7
  const repairPiece = ['L', 'J', 'I', 'T', 'S', 'Z'].includes(activePiece.type)
  let best: (BotPlan & { metrics: Metrics; futureScore: number; safe: boolean }) | null = null
  for (let rotation = 0; rotation < 4; rotation += 1) {
    for (let x = -2; x < BOARD_WIDTH + 2; x += 1) {
      let candidate = { ...activePiece, rotation, x, y: 0 }
      if (!canPlace(board, candidate)) continue
      while (canPlace(board, { ...candidate, y: candidate.y + 1 })) candidate = { ...candidate, y: candidate.y + 1 }
      const merged = mergePiece(board, candidate)
      const result = clearLines(merged)
      const value = metrics(result.board)
      const immediateScore = evaluate(board, candidate)
      const futureBoard = clearLines(mergePiece(board, candidate)).board
      const futureScores = PIECE_TYPES.map((type) => bestFutureScore(futureBoard, type))
      const survivableScores = futureScores.filter((score) => Number.isFinite(score))
      const futureScore = survivableScores.length === 0 ? -100000 : survivableScores.reduce((sum, score) => sum + score, 0) / survivableScores.length
      const danger = Math.max(0, before.maxHeight - 6)
      const futureWeight = Math.max(0.04, 0.28 - danger * 0.04)
      const heightPriority = danger > 0 ? 900 + danger * 450 : 0
      const localHeight = localLandingHeight(board, candidate)
      const localHeightPriority = danger > 0 ? 1100 + danger * 500 : 0
      const holeRepairBonus = danger > 0 ? (before.holes - value.holes) * 900 + (before.sealedHoles - value.sealedHoles) * 1400 : 0
      const score = immediateScore * (1 - futureWeight) + futureScore * futureWeight - value.maxHeight * heightPriority - localHeight * localHeightPriority + holeRepairBonus
      const commands: BotCommand[] = Array.from({ length: (rotation - activePiece.rotation + 4) % 4 }, () => 'rotate' as BotCommand)
      if (x < activePiece.x) commands.push(...Array.from({ length: activePiece.x - x }, () => 'left' as BotCommand))
      if (x > activePiece.x) commands.push(...Array.from({ length: x - activePiece.x }, () => 'right' as BotCommand))
      const addsSealedHole = value.sealedHoles > before.sealedHoles && result.lines === 0
      const lowersHeightWithLine = before.maxHeight >= 7 && result.lines > 0 && value.maxHeight < before.maxHeight
      const heightSafe = before.maxHeight >= 7
        ? value.maxHeight <= before.maxHeight
        : value.maxHeight < 12
      const safe = lowersHeightWithLine || (heightSafe && !addsSealedHole)
      const candidatePlan = { rotation, x, commands, score, metrics: { ...value, lines: result.lines, localHeight }, futureScore, safe }
      const repairsHole = repairMode && (value.holes < before.holes || value.sealedHoles < before.sealedHoles)
      const bestRepairsHole = best && repairMode && (best.metrics.holes < before.holes || best.metrics.sealedHoles < before.sealedHoles)
      if (!best) best = candidatePlan
      else {
        const bestRisk = best.safe ? 0 : 1
        const risk = safe ? 0 : 1
        const heightMode = before.maxHeight >= 7
        const linePriority = heightMode && result.lines > 0
        const bestLinePriority = heightMode && best.metrics.lines > 0
        const heightDelta = value.maxHeight - before.maxHeight
        const bestHeightDelta = best.metrics.maxHeight - before.maxHeight
        const bestLowersHeight = best.metrics.lines > 0 && best.metrics.maxHeight < before.maxHeight
        const bestLocalHeight = best.metrics.localHeight
        const bestSealedDelta = best.metrics.sealedHoles - before.sealedHoles
        const sealedDelta = value.sealedHoles - before.sealedHoles
        const bestHoleDelta = best.metrics.holes - before.holes
        const holeDelta = value.holes - before.holes
        const holeRepairBetter = repairMode && repairPiece && (sealedDelta < bestSealedDelta || (sealedDelta === bestSealedDelta && holeDelta < bestHoleDelta))
        const repairLinesBetter = repairMode && result.lines > best.metrics.lines && sealedDelta <= bestSealedDelta && holeDelta <= bestHoleDelta
        const better = (linePriority && !bestLinePriority) ||
          (linePriority && bestLinePriority && result.lines > best.metrics.lines) ||
          (heightMode && !linePriority && !bestLinePriority && heightDelta < bestHeightDelta) ||
          (lowersHeightWithLine && !bestLowersHeight) ||
          (repairsHole && bestRepairsHole && value.sealedHoles < best.metrics.sealedHoles) ||
          (risk < bestRisk) ||
          (risk === bestRisk && heightDanger && value.maxHeight < best.metrics.maxHeight) ||
          (risk === bestRisk && heightDanger && value.maxHeight === best.metrics.maxHeight && localHeight < bestLocalHeight) ||
          (risk === bestRisk && heightDanger && value.maxHeight === best.metrics.maxHeight && localHeight === bestLocalHeight && repairsHole && !bestRepairsHole) ||
          (risk === bestRisk && holeRepairBetter) ||
          (risk === bestRisk && !repairMode && sealedDelta === bestSealedDelta && result.lines > best.metrics.lines) ||
          (risk === bestRisk && repairMode && repairLinesBetter) ||
          (risk === bestRisk && sealedDelta === bestSealedDelta && result.lines === best.metrics.lines && holeDelta < bestHoleDelta) ||
          (risk === bestRisk && sealedDelta === bestSealedDelta && result.lines === best.metrics.lines && holeDelta === bestHoleDelta && value.maxHeight < best.metrics.maxHeight) ||
          (risk === bestRisk && sealedDelta === bestSealedDelta && result.lines === best.metrics.lines && holeDelta === bestHoleDelta && value.maxHeight === best.metrics.maxHeight && score > best.score)
        if (better) best = candidatePlan
      }
    }
  }
  if (!best) return null
  return { rotation: best.rotation, x: best.x, commands: best.commands, score: best.score }
}
