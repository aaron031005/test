import { useEffect } from 'react'

/**
 * Sur mobile, le clavier réduit la zone visible sans redimensionner la page.
 * On expose la hauteur réellement visible dans --app-h pour que la zone de saisie
 * reste toujours au-dessus du clavier.
 */
export function useVisualViewport() {
  useEffect(() => {
    const vv = window.visualViewport
    if (!vv) return
    const update = () => {
      document.documentElement.style.setProperty('--app-h', `${vv.height}px`)
      if (vv.offsetTop > 0) window.scrollTo(0, 0)
    }
    update()
    vv.addEventListener('resize', update)
    vv.addEventListener('scroll', update)
    return () => {
      vv.removeEventListener('resize', update)
      vv.removeEventListener('scroll', update)
      document.documentElement.style.removeProperty('--app-h')
    }
  }, [])
}
