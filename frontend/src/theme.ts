import { useEffect, useState } from 'react'

export type MwsTheme = 'light' | 'dark'
export const MWS_SPACE = 'learn' as const

const isPanelBuild = import.meta.env.MODE === 'panel'

export function useMwsTheme() {
  const [theme, setTheme] = useState<MwsTheme>('light')

  useEffect(() => {
    if (isPanelBuild) return
    document.documentElement.dataset.theme = theme
    document.documentElement.dataset.space = MWS_SPACE
    document.documentElement.style.colorScheme = theme
  }, [theme])

  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark'
    setTheme(next)
  }

  return { theme, toggleTheme }
}
