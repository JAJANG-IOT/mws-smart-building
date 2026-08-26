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

/* V2 room identity candidates live here while the dashboard design is being
 * validated. Once approved, they can be promoted into MWS Global so Lovelace
 * cards and other panels share the same room glyphs. */
const v2IconBodies: Record<string, string> = {
  itRoom: '<rect x="3" y="4" width="18" height="12" rx="2.2"/><path d="M7 8h4M7 11h7"/><circle cx="17.5" cy="8.5" r=".8"/><path d="M8 20h8M10 16v4M14 16v4"/>',
  makerspace: '<path d="m14.5 4 5.5 5.5-3 3L11.5 7l3-3Z"/><path d="m12 8.5-7.8 7.8a2.1 2.1 0 1 0 3 3L15 11.5"/><path d="M16.5 3.5 20.5 7.5"/>',
}

const fallbackBody = '<circle cx="12" cy="12" r="8"/><path d="M12 8v4M12 16h.01"/>'

export function MwsIcon({
  name,
  size = 20,
  className = '',
  title,
  strokeWidth = 1.8,
}: MwsIconProps) {
  const globalBody = typeof window !== 'undefined' ? window.MWS?.iconBody?.(name) : undefined
  const body = v2IconBodies[name] || globalBody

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
