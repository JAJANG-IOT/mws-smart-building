type MwsGlobalApi = {
  iconBody?: (name: string) => string
}

declare global {
  interface Window {
    MWS?: MwsGlobalApi
  }
}

type MwsIconProps = {
  name: string
  size?: number
  className?: string
  title?: string
  strokeWidth?: number
}

const fallbackBody = '<circle cx="12" cy="12" r="8"/><path d="M12 8v4M12 16h.01"/>'

export function MwsIcon({
  name,
  size = 20,
  className = '',
  title,
  strokeWidth = 1.8,
}: MwsIconProps) {
  const body = typeof window !== 'undefined' ? window.MWS?.iconBody?.(name) : undefined

  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      className={`mws-icon ${className}`.trim()}
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      dangerouslySetInnerHTML={{ __html: body || fallbackBody }}
    />
  )
}
