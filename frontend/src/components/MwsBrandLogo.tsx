import { useState } from 'react'
import { MwsLogo } from 'mws-ui-kit'
import { brandAssets } from '../config/brand'

type MwsBrandLogoProps = {
  variant?: 'horizontal' | 'crest'
  className?: string
}

export function MwsBrandLogo({ variant = 'horizontal', className }: MwsBrandLogoProps) {
  const [failed, setFailed] = useState(false)

  if (failed) return <span className={className}>Millennia World School</span>

  return (
    <MwsLogo
      variant={variant}
      src={brandAssets[variant]}
      title="Millennia World School"
      className={className}
      loading="eager"
      onError={() => setFailed(true)}
    />
  )
}
