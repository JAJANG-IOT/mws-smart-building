import type { ImgHTMLAttributes, JSX } from 'react'

declare module 'mws-ui-kit' {
  export type MwsLogoProps = ImgHTMLAttributes<HTMLImageElement> & {
    variant?: 'crest' | 'horizontal' | 'vertical'
    title?: string
  }

  export function MwsLogo(props: MwsLogoProps): JSX.Element
}
