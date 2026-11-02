const brandRoot = import.meta.env.MODE === 'panel'
  ? '/local/mws-building/brand'
  : `${import.meta.env.BASE_URL}mws-building/brand`

export const brandAssets = {
  horizontal: `${brandRoot}/mws-logo-horizontal.png`,
  crest: `${brandRoot}/mws-logo-crest.png`,
} as const
