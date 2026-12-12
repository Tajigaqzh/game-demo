import { useEffect } from 'react'

export function useGameGuards() {
  useEffect(() => {
    const preventContextMenu = (event: MouseEvent) => event.preventDefault()
    const preventDevTools = (event: KeyboardEvent) => {
      const blocked = event.key === 'F12' || (event.ctrlKey && event.shiftKey && ['I', 'J', 'C'].includes(event.key.toUpperCase())) || (event.ctrlKey && event.key.toUpperCase() === 'U')
      if (blocked) { event.preventDefault(); event.stopPropagation() }
    }
    document.addEventListener('contextmenu', preventContextMenu)
    document.addEventListener('keydown', preventDevTools)
    return () => { document.removeEventListener('contextmenu', preventContextMenu); document.removeEventListener('keydown', preventDevTools) }
  }, [])
}
