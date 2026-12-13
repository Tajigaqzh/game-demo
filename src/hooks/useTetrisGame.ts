import {useEffect, useRef, useState, type RefObject} from 'react'
import {Leafer, Rect} from 'leafer'
import 'leafer-game'
import {
    BOARD_WIDTH,
    COLORS,
    canPlace,
    cellsOf,
    clearLines,
    createBoard,
    mergePiece,
    randomPiece,
    type Board,
    type Piece
} from '../game/tetris'
import {isMuted, playClearSound, playDropSound, playMoveSound, playRotateSound, setMuted, startMusic, stopMusic} from '../audio/tetrisAudio'
import {analyzeBotMoves} from '../game/tetrisBot'
import {chooseBotMoveWithWasm} from '../game/tetrisWasm'
import {logTetrisEvent} from '../game/tetrisLogger'

export function useTetrisGame(viewRef: RefObject<HTMLDivElement | null>) {
    const [board, setBoard] = useState<Board>(createBoard)
    const [piece, setPiece] = useState<Piece>(randomPiece)
    const [score, setScore] = useState(0)
    const [lines, setLines] = useState(0)
    const [paused, setPaused] = useState(false)
    const [gameOver, setGameOver] = useState(false)
    const [clearFlash, setClearFlash] = useState(false)
    const [autoPlay, setAutoPlay] = useState(false)
    const pieceRef = useRef(piece);
    pieceRef.current = piece
    const pieceVersion = useRef(0)
    const botVersion = useRef(-1)
    const botReplanVersion = useRef(-1)
    const boardRef = useRef(board);
    boardRef.current = board
    const move = (dx: number, dy: number, rotation = pieceRef.current.rotation) => {
        const next = {...pieceRef.current, x: pieceRef.current.x + dx, y: pieceRef.current.y + dy, rotation};
        if (canPlace(boardRef.current, next)) {
            pieceRef.current = next;
            setPiece(next);
            return true
        }
        return false
    }
    const lock = () => {
        const merged = mergePiece(boardRef.current, pieceRef.current);
        const result = clearLines(merged);
        if (autoPlay) logTetrisEvent({event: 'lock', board: boardRef.current, piece: pieceRef.current, details: {lines: result.lines, score: [0, 100, 300, 500, 800][result.lines], boardBefore: boardRef.current, boardAfter: result.board, mergedBoard: merged}})
        playDropSound();
        if (result.lines > 0) playClearSound(result.lines);
        if (result.lines > 0) { setClearFlash(true); window.setTimeout(() => setClearFlash(false), 260) }
        boardRef.current = result.board;
        setBoard(result.board);
        setLines((value) => value + result.lines);
        setScore((value) => value + [0, 100, 300, 500, 800][result.lines]);
        const next = randomPiece();
        pieceVersion.current += 1
        botReplanVersion.current = -1
        if (!canPlace(result.board, next)) { setGameOver(true); stopMusic() } else {
            pieceRef.current = next;
            setPiece(next)
        }
    }
    const hardDrop = () => {
        while (move(0, 1)) {
        }
        lock()
    }
    const rotate = () => {
        const nextRotation = (pieceRef.current.rotation + 1) % 4;
        for (const offset of [0, -1, 1, -2, 2]) {
            const next = {...pieceRef.current, x: pieceRef.current.x + offset, rotation: nextRotation};
            if (canPlace(boardRef.current, next)) {
                pieceRef.current = next;
                setPiece(next);
                playRotateSound();
                return true
            }
        }
        return false
    }
    const executeBotPlan = (plan: { rotation: number; x: number }) => {
        const turns = (plan.rotation - pieceRef.current.rotation + 4) % 4
        for (let index = 0; index < turns; index += 1) rotate()
        const distance = plan.x - pieceRef.current.x
        const direction = distance < 0 ? -1 : 1
        for (let index = 0; index < Math.abs(distance); index += 1) move(direction, 0)
    }
    const restart = () => {
        const next = randomPiece();
        const empty = createBoard();
        setBoard(empty);
        boardRef.current = empty;
        setPiece(next);
        pieceRef.current = next;
        pieceVersion.current += 1
        botReplanVersion.current = -1
        setScore(0);
        setLines(0);
        setPaused(false);
        setGameOver(false);
        startMusic()
    }
    const holdTimer = useRef<number | null>(null)
    const startHold = () => {
        startMusic()
        holdTimer.current = window.setInterval(() => {
            if (!paused && !gameOver) {
                if (!move(0, 1)) lock()
            }
        }, 90)
    }
    const stopHold = () => {
        if (holdTimer.current !== null) {
            window.clearInterval(holdTimer.current);
            holdTimer.current = null
        }
    }
    useEffect(() => () => stopMusic(), [])
    useEffect(() => {
        if (!viewRef.current) return;
        const leafer = new Leafer({view: viewRef.current});
        const render = () => {
            leafer.removeAll();
            const width = viewRef.current?.clientWidth ?? 320;
            const height = viewRef.current?.clientHeight ?? 640;
            const size = Math.floor(Math.min(width / BOARD_WIDTH, height / 20));
            const boardWidth = size * BOARD_WIDTH;
            const boardHeight = size * 20;
            const offsetX = Math.floor((width - boardWidth) / 2);
            const offsetY = Math.floor((height - boardHeight) / 2);
            const accent = ['#22d3ee', '#a855f7', '#facc15', '#4ade80'];
            [0, 1, 2, 3].forEach((index) => {
                const x = index % 2 === 0 ? offsetX - 18 : offsetX + boardWidth + 10;
                const y = offsetY + 36 + index * 64;
                leafer.add(new Rect({
                    x,
                    y,
                    width: 8 + (index % 2) * 5,
                    height: 8 + (index % 2) * 5,
                    fill: accent[index],
                    cornerRadius: 3,
                    opacity: 0.45
                }))
            });
            leafer.add(new Rect({
                x: offsetX,
                y: offsetY,
                width: boardWidth,
                height: boardHeight,
                fill: '#0f172a',
                stroke: 'rgba(148,163,184,0.45)',
                strokeWidth: 1
            }));
            if (clearFlash) leafer.add(new Rect({ x: offsetX, y: offsetY, width: boardWidth, height: boardHeight, fill: '#ffffff', opacity: 0.45, animation: { keyframes: [{ opacity: 0.45, scaleX: 1.03 }, { opacity: 0, scaleX: 1 }], duration: 0.24 } }));
            boardRef.current.forEach((row, y) => row.forEach((cell, x) => cell && leafer.add(new Rect({
                x: offsetX + x * size + 1,
                y: offsetY + y * size + 1,
                width: size - 2,
                height: size - 2,
                fill: COLORS[cell],
                cornerRadius: 3
            }))));
            cellsOf(pieceRef.current).forEach(({x, y}) => leafer.add(new Rect({
                x: offsetX + x * size + 1,
                y: offsetY + y * size + 1,
                width: size - 2,
                height: size - 2,
                fill: COLORS[pieceRef.current.type],
                cornerRadius: 3
            })))
            if (clearFlash) leafer.add(new Rect({ x: offsetX, y: offsetY, width: boardWidth, height: boardHeight, fill: '#ffffff', opacity: 0.32, animation: { keyframes: [{ opacity: 0.32, scaleX: 1.02 }, { opacity: 0, scaleX: 1 }], duration: 0.24 } }))
            if (clearFlash) [0, 1, 2, 3, 4, 5, 6, 7].forEach((index) => { const x = offsetX + ((index * 37) % Math.max(1, boardWidth - 12)); const y = offsetY + boardHeight - 30 - ((index * 19) % 80); leafer.add(new Rect({ x, y, width: 8, height: 8, fill: ['#22d3ee', '#a855f7', '#facc15', '#ffffff'][index % 4], cornerRadius: 2, animation: { keyframes: [{ opacity: 1, scale: 1, x, y }, { opacity: 0, scale: 0.2, x: x + (index % 2 ? 26 : -26), y: y - 34 }], duration: 0.32, easing: 'ease-out' } })) })
        };
        render();
        const timer = window.setInterval(render, 80);
        return () => {
            window.clearInterval(timer);
            leafer.destroy()
        }
    }, [viewRef, clearFlash])
    useEffect(() => {
        if (paused || gameOver) return;
        const timer = window.setInterval(() => {
            if (!move(0, 1)) lock()
        }, Math.max(180, 800 - Math.floor(lines / 10) * 60));
        return () => window.clearInterval(timer)
    }, [paused, gameOver, lines, autoPlay])
    useEffect(() => {
        if (!autoPlay || paused || gameOver) return
        const timer = window.setInterval(async () => {
            if (botVersion.current === pieceVersion.current) return
            const plan = await chooseBotMoveWithWasm(boardRef.current, pieceRef.current)
            if (!plan) return
            logTetrisEvent({event: 'bot_plan', board: boardRef.current, piece: pieceRef.current, details: {rotation: plan.rotation, x: plan.x, score: plan.score, commands: plan.commands, candidates: analyzeBotMoves(boardRef.current, pieceRef.current)}})
            botVersion.current = pieceVersion.current
            plan.commands.forEach((command, index) => logTetrisEvent({event: 'bot_command', board: boardRef.current, piece: pieceRef.current, details: {command, index}}))
            executeBotPlan(plan)
        }, 700)
        return () => window.clearInterval(timer)
    }, [autoPlay, paused, gameOver])
    useEffect(() => {
        if (!autoPlay || paused || gameOver) return
        const timer = window.setInterval(async () => {
            if (botReplanVersion.current === pieceVersion.current || botVersion.current !== pieceVersion.current) return
            let distance = 0
            while (canPlace(boardRef.current, {...pieceRef.current, y: pieceRef.current.y + distance + 1})) distance += 1
            if (distance > 3) return
            const plan = await chooseBotMoveWithWasm(boardRef.current, pieceRef.current)
            if (!plan) return
            botReplanVersion.current = pieceVersion.current
            plan.commands.forEach((command, index) => logTetrisEvent({event: 'bot_replan_command', board: boardRef.current, piece: pieceRef.current, details: {command, index, distanceToLock: distance}}))
            executeBotPlan(plan)
        }, 120)
        return () => window.clearInterval(timer)
    }, [autoPlay, paused, gameOver])
    useEffect(() => {
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.code === 'ArrowLeft') { move(-1, 0); playMoveSound('left') };
            if (event.code === 'ArrowRight') { move(1, 0); playMoveSound('right') };
            if (event.code === 'ArrowDown') {
                event.preventDefault();
                if (!move(0, 1)) lock()
            }
            ;
            if (event.code === 'ArrowUp') rotate();
            if (event.code === 'Space') {
                event.preventDefault();
                hardDrop()
            }
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown)
    }, [])
    return {
        viewRef,
        score,
        lines,
        paused,
        gameOver,
        muted: isMuted(),
        toggleMute: () => { const next = !isMuted(); setMuted(next); if (!next) startMusic() },
        autoPlay,
        toggleAutoPlay: () => setAutoPlay((value) => !value),
        moveLeft: () => { move(-1, 0); playMoveSound('left') },
        moveRight: () => { move(1, 0); playMoveSound('right') },
        rotate,
        softDrop: () => {
            if (!move(0, 1)) lock()
        },
        hardDrop,
        startHold,
        stopHold,
        togglePause: () => setPaused((value) => !value),
        restart
    }
}
