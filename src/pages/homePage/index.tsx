import { useRef, useState } from 'react'
import { useTetrisGame } from '../../hooks/useTetrisGame'
import { useGameGuards } from '../../hooks/useGameGuards'

export default function HomePage() {
  const canvasRef = useRef<HTMLDivElement>(null)
  const game = useTetrisGame(canvasRef)
  useGameGuards()
  const [showSettings, setShowSettings] = useState(false)
  const [showIntro, setShowIntro] = useState(false)
  const controls = [['←', game.moveLeft], ['↻', game.rotate], ['→', game.moveRight]] as const

  return (
    <main className="h-svh overflow-hidden bg-slate-950 px-4 py-3 text-white sm:px-8 sm:py-4">
      <div className="mx-auto flex h-full w-full max-w-md flex-col items-center gap-2 sm:gap-3">
        <header className="flex w-full items-center justify-end pr-14 text-xs text-slate-300"><div className="flex gap-4"><span>分数 {game.score}</span><span>消除 {game.lines} 行</span></div></header>
        <div ref={canvasRef} className="min-h-0 w-full flex-1 touch-none overflow-hidden rounded-xl bg-[radial-gradient(circle_at_20%_20%,rgba(34,211,238,0.12),transparent_25%),radial-gradient(circle_at_80%_80%,rgba(168,85,247,0.14),transparent_28%),#0b1220] shadow-2xl shadow-cyan-950/30" aria-label="俄罗斯方块棋盘" onPointerDown={(event) => { event.currentTarget.setPointerCapture(event.pointerId); game.startHold() }} onPointerUp={game.stopHold} onPointerCancel={game.stopHold} />
        <button className="fixed right-4 top-3 z-10 flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-slate-800/90 text-lg text-slate-200 shadow-lg shadow-black/20 backdrop-blur transition hover:bg-slate-700 active:scale-95" onClick={() => setShowSettings((value) => !value)} aria-label="打开设置">⚙</button>
        {showSettings && <div className="fixed inset-0 z-10" onClick={() => setShowSettings(false)}><div className="absolute right-2 top-14 w-32 overflow-hidden rounded-2xl border border-white/10 bg-slate-900/95 p-1 text-white shadow-2xl shadow-black/40 backdrop-blur-xl" onClick={(event) => event.stopPropagation()}><button className="flex w-full items-center gap-2 rounded-xl px-1.5 py-2 text-left text-xs font-semibold text-slate-200 transition hover:bg-white/10 active:scale-[.98]" onClick={() => { game.togglePause(); setShowSettings(false) }}><span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-cyan-400/15 text-xs text-cyan-300">{game.paused ? '▶' : 'Ⅱ'}</span><span>{game.paused ? '继续游戏' : '暂停游戏'}</span></button><button className="flex w-full items-center gap-2 rounded-xl px-1.5 py-2 text-left text-xs font-semibold text-slate-200 transition hover:bg-white/10 active:scale-[.98]" onClick={() => { game.restart(); setShowSettings(false) }}><span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-violet-400/15 text-xs text-violet-300">↻</span><span>重新开始</span></button><button className="flex w-full items-center gap-2 rounded-xl px-1.5 py-2 text-left text-xs font-semibold text-slate-200 transition hover:bg-white/10 active:scale-[.98]" onClick={() => { game.toggleMute(); setShowSettings(false) }}><span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-400/15 text-xs text-emerald-300">{game.muted ? '×' : '♪'}</span><span>{game.muted ? '开启声音' : '静音'}</span></button><div className="my-1 border-t border-white/10" /><button className="flex w-full items-center gap-2 rounded-xl px-1.5 py-2 text-left text-xs font-semibold text-slate-400 transition hover:bg-white/10 active:scale-[.98]" onClick={() => { setShowIntro(true); setShowSettings(false) }}><span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-amber-400/15 text-xs text-amber-300">?</span><span>游戏介绍</span></button></div></div>}
        {showIntro && <div className="fixed inset-0 z-20 flex items-center justify-center bg-slate-950/70 px-6" onClick={() => setShowIntro(false)}><div className="w-full max-w-sm rounded-2xl bg-white p-6 text-slate-900 shadow-2xl" onClick={(event) => event.stopPropagation()}><h2 className="text-xl font-black">游戏介绍</h2><p className="mt-3 text-sm leading-6 text-slate-600">移动和旋转方块，让方块填满一整行即可消除并获得分数。</p><ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-slate-600"><li>点击棋盘旋转方块</li><li>长按棋盘快速下落</li><li>左右滑动或使用方向按钮移动</li><li>上滑或按空格键直接落到底部</li></ul><button className="mt-5 w-full rounded-xl bg-cyan-500 px-4 py-3 font-bold" onClick={() => setShowIntro(false)}>知道了</button></div></div>}
        {game.gameOver && <div className="fixed inset-0 z-20 flex items-center justify-center bg-slate-950/70 px-6"><div className="w-full max-w-xs rounded-2xl bg-white p-6 text-center text-slate-900 shadow-2xl"><h2 className="text-2xl font-black">游戏结束</h2><p className="mt-2 text-sm text-slate-500">本局得分：{game.score}</p><button className="mt-5 w-full rounded-xl bg-cyan-500 px-4 py-3 font-bold text-slate-950" onClick={game.restart}>重新开始</button></div></div>}
        <div className="grid w-full max-w-xs grid-cols-3 gap-2">{controls.map(([label, action]) => <button key={label} className="h-14 rounded-xl bg-slate-800 text-2xl font-bold active:scale-95" onClick={action} aria-label={label}>{label}</button>)}</div>
      </div>
    </main>
  )
}
