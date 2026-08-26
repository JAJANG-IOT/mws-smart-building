import { AnimatedWeatherIcon } from './AnimatedWeatherIcon'

type WeatherPillProps = {
  condition: string
  temperature: number
  humidity?: number
  onClick?: () => void
  compact?: boolean
}

function prettyCondition(condition: string) {
  return condition
    .replaceAll('_', ' ')
    .replaceAll('-', ' ')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/^./, (character) => character.toUpperCase())
}

export function WeatherPill({
  condition,
  temperature,
  humidity,
  onClick,
  compact = false,
}: WeatherPillProps) {
  const label = prettyCondition(condition)

  return (
    <button
      className={`mws-weather-pill ${compact ? 'is-compact' : ''}`.trim()}
      type="button"
      onClick={onClick}
      aria-label={`Weather: ${temperature.toFixed(1)} degrees Celsius, ${label}`}
    >
      <AnimatedWeatherIcon condition={condition} size={compact ? 28 : 34} />
      <span className="mws-weather-pill-copy">
        <strong>{temperature.toFixed(1)}°C</strong>
        <span className="mws-weather-pill-detail">
          {label}{typeof humidity === 'number' ? ` · ${Math.round(humidity)}% RH` : ''}
        </span>
      </span>
    </button>
  )
}
