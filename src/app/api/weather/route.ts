import { NextResponse } from 'next/server'

// Phnom Penh, Cambodia coordinates
const PHNOM_PENH_LAT = 11.5564
const PHNOM_PENH_LON = 104.9282

// Weather code mapping (WMO codes from Open-Meteo)
const WEATHER_CODES: Record<number, { label: string; icon: string }> = {
  0: { label: 'Clear sky', icon: 'sun' },
  1: { label: 'Mainly clear', icon: 'sun' },
  2: { label: 'Partly cloudy', icon: 'cloud-sun' },
  3: { label: 'Overcast', icon: 'cloud' },
  45: { label: 'Foggy', icon: 'fog' },
  48: { label: 'Rime fog', icon: 'fog' },
  51: { label: 'Light drizzle', icon: 'cloud-drizzle' },
  53: { label: 'Drizzle', icon: 'cloud-drizzle' },
  55: { label: 'Heavy drizzle', icon: 'cloud-drizzle' },
  56: { label: 'Freezing drizzle', icon: 'cloud-drizzle' },
  57: { label: 'Freezing drizzle', icon: 'cloud-drizzle' },
  61: { label: 'Light rain', icon: 'cloud-rain' },
  63: { label: 'Rain', icon: 'cloud-rain' },
  65: { label: 'Heavy rain', icon: 'cloud-rain' },
  66: { label: 'Freezing rain', icon: 'cloud-rain' },
  67: { label: 'Freezing rain', icon: 'cloud-rain' },
  71: { label: 'Light snow', icon: 'cloud-snow' },
  73: { label: 'Snow', icon: 'cloud-snow' },
  75: { label: 'Heavy snow', icon: 'cloud-snow' },
  77: { label: 'Snow grains', icon: 'cloud-snow' },
  80: { label: 'Light showers', icon: 'cloud-rain' },
  81: { label: 'Showers', icon: 'cloud-rain' },
  82: { label: 'Violent showers', icon: 'cloud-rain' },
  85: { label: 'Snow showers', icon: 'cloud-snow' },
  86: { label: 'Snow showers', icon: 'cloud-snow' },
  95: { label: 'Thunderstorm', icon: 'cloud-lightning' },
  96: { label: 'Thunderstorm + hail', icon: 'cloud-lightning' },
  99: { label: 'Thunderstorm + hail', icon: 'cloud-lightning' },
}

export async function GET() {
  try {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${PHNOM_PENH_LAT}&longitude=${PHNOM_PENH_LON}&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m&daily=temperature_2m_max,temperature_2m_min,weather_code&timezone=Asia/Bangkok&forecast_days=1`

    const res = await fetch(url, { next: { revalidate: 600 } }) // cache 10 min
    if (!res.ok) throw new Error('Weather API error')
    const data = await res.json()

    const code = data.current?.weather_code ?? 0
    const weatherInfo = WEATHER_CODES[code] || { label: 'Unknown', icon: 'cloud' }

    return NextResponse.json({
      city: 'Phnom Penh',
      country: 'Cambodia',
      temperature: Math.round(data.current?.temperature_2m ?? 0),
      feelsLike: Math.round(data.current?.apparent_temperature ?? 0),
      humidity: data.current?.relative_humidity_2m ?? 0,
      windSpeed: Math.round(data.current?.wind_speed_10m ?? 0),
      condition: weatherInfo.label,
      icon: weatherInfo.icon,
      high: Math.round(data.daily?.temperature_2m_max?.[0] ?? 0),
      low: Math.round(data.daily?.temperature_2m_min?.[0] ?? 0),
      updatedAt: new Date().toISOString(),
    })
  } catch (error) {
    console.error('[weather] error:', error)
    return NextResponse.json({
      city: 'Phnom Penh',
      country: 'Cambodia',
      temperature: 28,
      feelsLike: 32,
      humidity: 65,
      windSpeed: 8,
      condition: 'Partly cloudy',
      icon: 'cloud-sun',
      high: 33,
      low: 25,
      updatedAt: new Date().toISOString(),
      fallback: true,
    })
  }
}
