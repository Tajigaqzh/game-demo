import { create } from 'zustand'

type PlaygroundStore = {
  count: number
  increment: () => void
}

export const usePlaygroundStore = create<PlaygroundStore>((set) => ({
  count: 0,
  increment: () => set((state) => ({ count: state.count + 1 })),
}))
