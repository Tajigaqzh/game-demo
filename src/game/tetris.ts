export const BOARD_WIDTH = 10
export const BOARD_HEIGHT = 20
export type PieceType = 'I' | 'O' | 'T' | 'S' | 'Z' | 'J' | 'L'
export const PIECE_TYPES: PieceType[] = ['I', 'O', 'T', 'S', 'Z', 'J', 'L']
export type Cell = PieceType | null
export type Point = { x: number; y: number }
export type Piece = { type: PieceType; x: number; y: number; rotation: number }
export type Board = Cell[][]

export const COLORS: Record<PieceType, string> = {
    I: '#22d3ee',
    O: '#facc15',
    T: '#a855f7',
    S: '#4ade80',
    Z: '#f87171',
    J: '#60a5fa',
    L: '#fb923c'
}
const SHAPES: Record<PieceType, Point[]> = {
    I: [{x: 0, y: 1}, {x: 1, y: 1}, {x: 2, y: 1}, {x: 3, y: 1}],
    O: [{x: 1, y: 0}, {x: 2, y: 0}, {x: 1, y: 1}, {x: 2, y: 1}],
    T: [{x: 1, y: 0}, {x: 0, y: 1}, {x: 1, y: 1}, {x: 2, y: 1}],
    S: [{x: 1, y: 0}, {x: 2, y: 0}, {x: 0, y: 1}, {x: 1, y: 1}],
    Z: [{x: 0, y: 0}, {x: 1, y: 0}, {x: 1, y: 1}, {x: 2, y: 1}],
    J: [{x: 0, y: 0}, {x: 0, y: 1}, {x: 1, y: 1}, {x: 2, y: 1}],
    L: [{x: 2, y: 0}, {x: 0, y: 1}, {x: 1, y: 1}, {x: 2, y: 1}],
}

export const createBoard = (): Board => Array.from({length: BOARD_HEIGHT}, () => Array<Cell>(BOARD_WIDTH).fill(null))
export const cellsOf = (piece: Piece): Point[] => {
    let cells = SHAPES[piece.type]
    for (let i = 0; i < piece.rotation; i += 1) cells = cells.map(({x, y}) => ({x: 3 - y, y: x}))
    const minX = Math.min(...cells.map(({x}) => x))
    const minY = Math.min(...cells.map(({y}) => y))
    return cells.map(({x, y}) => ({x: x - minX + piece.x, y: y - minY + piece.y}))
}
export const canPlace = (board: Board, piece: Piece): boolean => cellsOf(piece).every(({
                                                                                           x,
                                                                                           y
                                                                                       }) => x >= 0 && x < BOARD_WIDTH && y >= 0 && y < BOARD_HEIGHT && board[y][x] === null)
export const mergePiece = (board: Board, piece: Piece): Board => {
    const next = board.map((row) => [...row]);
    cellsOf(piece).forEach(({x, y}) => {
        if (y >= 0) next[y][x] = piece.type
    });
    return next
}
export const clearLines = (board: Board): { board: Board; lines: number } => {
    const kept = board.filter((row) => row.some((cell) => cell === null));
    const lines = BOARD_HEIGHT - kept.length;
    return {board: [...Array.from({length: lines}, () => Array<Cell>(BOARD_WIDTH).fill(null)), ...kept], lines}
}
export const randomType = (): PieceType => ['I', 'O', 'T', 'S', 'Z', 'J', 'L'][Math.floor(Math.random() * 7)] as PieceType
export const randomPiece = (): Piece => {
    const type = randomType();
    const rotation = type === 'O' ? 0 : Math.floor(Math.random() * 4);
    let cells = SHAPES[type];
    for (let i = 0; i < rotation; i += 1) cells = cells.map(({x, y}) => ({x: 3 - y, y: x}));
    const minX = Math.min(...cells.map(({x}) => x));
    const maxX = Math.max(...cells.map(({x}) => x));
    const width = maxX - minX + 1;
    return {type, x: Math.floor(Math.random() * (BOARD_WIDTH - width + 1)), y: 0, rotation}
}
