import { AnimatedWeatherIcon } from './AnimatedWeatherIcon'

type WeatherPillProps = {
  condition: string
  conditionLabel?: string
  temperature?: number
  humidity?: number
  onClick?: () => void
  compact?: boolean
}

function prettyCondition(condition: string) {
  const label = condition
    .replaceAll('_', ' ')
    .replaceAll('-', ' ')
    .replace(/([a-z])([A-Z])/g, '$1 $2')

  const sentenceCase = label === label.toUpperCase() ? label.toLowerCase() : label
  return sentenceCase.replace(/^./, (character) => character.toUpperCase())
}

export function WeatherPill({
  condition,
  conditionLabel,
  temperature,
  humidity,
  onClick,
  compact = false,
}: WeatherPillProps) {
  const label = prettyCondition(conditionLabel || condition)
  const temperatureLabel = typeof temperature === 'number' && Number.isFinite(temperature)
    ? `${temperature.toFixed(1)}°C`
    : 'Unavailable'

  return (
    <button
      className={`mws-weather-pill ${compact ? 'is-compact' : ''}`.trim()}
      type="button"
      onClick={onClick}
      aria-label={`Weather: ${temperatureLabel}, ${label}`}
    >
      <AnimatedWeatherIcon condition={condition} size={compact ? 28 : 34} />
      <span className="mws-weather-pill-copy">
        <strong>{temperatureLabel}</strong>
        <span className="mws-weather-pill-detail">
          {label}{typeof humidity === 'number' ? ` · ${Math.round(humidity)}% RH` : ''}
        </span>
      </span>
    </button>
  )
}
