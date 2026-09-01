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
 * cards and other panels share the same room glyphs.
 *
 * `snow` intentionally overrides the shared weather snowflake inside React V2.
 * The legacy room-control code uses the snow token for Air Conditioner; the
 * visual language is now an indoor HVAC unit instead of a weather symbol.
 */
const v2IconBodies: Record<string, string> = {
  itRoom: '<rect x="3" y="4" width="18" height="12" rx="2.2"/><path d="M7 8h4M7 11h7"/><circle cx="17.5" cy="8.5" r=".8"/><path d="M8 20h8M10 16v4M14 16v4"/>',
  makerspace: '<path d="m14.5 4 5.5 5.5-3 3L11.5 7l3-3Z"/><path d="m12 8.5-7.8 7.8a2.1 2.1 0 1 0 3 3L15 11.5"/><path d="M16.5 3.5 20.5 7.5"/>',
  hvac: '<rect x="3" y="5" width="18" height="9" rx="2"/><path d="M7 9h10M6 17c1.2-1.6 2.6-1.6 3.8 0s2.6 1.6 3.8 0 2.6-1.6 3.8 0"/><path d="M6 12h12"/>',
  snow: '<rect x="3" y="5" width="18" height="9" rx="2"/><path d="M7 9h10M6 17c1.2-1.6 2.6-1.6 3.8 0s2.6 1.6 3.8 0 2.6-1.6 3.8 0"/><path d="M6 12h12"/>',
  manualHold: '<path d="M8 11V6.5a1.5 1.5 0 0 1 3 0V10M11 10V5.5a1.5 1.5 0 0 1 3 0V10M14 10V7a1.5 1.5 0 0 1 3 0v6"/><path d="M8 10.5 6.7 9.2a1.6 1.6 0 0 0-2.4 2.1l3.4 5.2A6 6 0 0 0 12.7 19H14a6 6 0 0 0 6-6v-2a1.5 1.5 0 0 0-3 0v2"/>',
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
