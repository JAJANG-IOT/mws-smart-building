type AnimatedWeatherIconProps = {
  condition: string
  size?: number
}

function normaliseCondition(condition: string) {
  return condition.toLowerCase().replaceAll('_', '-').replaceAll(' ', '-')
}

export function AnimatedWeatherIcon({ condition, size = 34 }: AnimatedWeatherIconProps) {
  const state = normaliseCondition(condition)
  const isNight = state.includes('night') || state === 'clear-night'
  const isRain = state.includes('rain') || state.includes('pour') || state.includes('drizzle')
  const isStorm = state.includes('lightning') || state.includes('thunder')
  const isCloudy = state.includes('cloud')
    || state.includes('overcast')
    || state.includes('fog')
    || state === 'unknown'
    || state === 'unavailable'
  const isPartlyCloudy = state.includes('partly')
  const isSunny = state.includes('sunny') || state.includes('clear')

  return (
    <span
      className={`mws-weather-icon ${isRain ? 'is-rain' : ''} ${isStorm ? 'is-storm' : ''}`.trim()}
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <svg viewBox="0 0 48 48" width={size} height={size} focusable="false">
        {!isNight && (isSunny || isPartlyCloudy || (!isCloudy && !isRain && !isStorm)) && (
          <g className="mws-weather-sun">
            <circle cx="18" cy="17" r="7" className="mws-weather-sun-core" />
            <g className="mws-weather-sun-rays">
              <path d="M18 5v4M18 25v4M6 17h4M26 17h4M9.5 8.5l2.8 2.8M23.7 22.7l2.8 2.8M26.5 8.5l-2.8 2.8M12.3 22.7l-2.8 2.8" />
            </g>
          </g>
        )}

        {isNight && (
          <path
            className="mws-weather-moon"
            d="M28.5 7.5c-7.2 1.3-11.3 8.9-8.1 15.6 2.9 6.1 10.7 8.4 16.4 4.8-1.8 6.3-8.7 10.1-15.1 7.6C14.3 32.6 11 24 14.6 17.1c2.8-5.4 8.3-8.7 13.9-9.6Z"
          />
        )}

        {(isCloudy || isRain || isStorm || isPartlyCloudy) && (
          <g className="mws-weather-cloud">
            <path d="M15.5 34.5h18.8a7 7 0 0 0 .5-14A10 10 0 0 0 16 18.4a8 8 0 0 0-.5 16.1Z" />
          </g>
        )}

        {(isRain || isStorm) && (
          <g className="mws-weather-rain">
            <path d="M20 37.5l-2 5M28 37.5l-2 5M36 37.5l-2 5" />
          </g>
        )}

        {isStorm && <path className="mws-weather-lightning" d="m29 29-5 8h4l-2 7 8-10h-4l3-5Z" />}
      </svg>
    </span>
  )
}
