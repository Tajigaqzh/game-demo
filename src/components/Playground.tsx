import { usePlaygroundStore } from '../store/playgroundStore'

export function Playground() {
  const count = usePlaygroundStore((state) => state.count)
  const increment = usePlaygroundStore((state) => state.increment)

  return (
    <section className="mx-auto w-full max-w-2xl rounded-2xl border border-slate-200 bg-white p-6 text-left shadow-sm sm:p-8">
      <p className="text-sm font-semibold uppercase tracking-[0.2em] text-violet-600">
        Playground
      </p>
      <h2 className="mt-2 text-2xl font-bold text-slate-900 sm:text-3xl">
        Tailwind + rem 组件示例
      </h2>
      <p className="mt-3 text-base leading-7 text-slate-600">
        使用 Tailwind 工具类布局，尺寸会随根字体大小一起按 rem 缩放。
      </p>
      <button
        type="button"
        className="mt-6 rounded-lg bg-violet-600 px-5 py-3 text-base font-semibold text-white transition hover:bg-violet-700 focus:outline-2 focus:outline-offset-2 focus:outline-violet-600"
        onClick={increment}
      >
        点击次数：{count}
      </button>
    </section>
  )
}

export default Playground
