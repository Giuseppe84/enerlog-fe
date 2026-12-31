import {
  Cloud, CloudDrizzle, CloudFog, CloudLightning, CloudMoon, CloudRain, CloudSnow, CloudSun, Moon, Sun,
  type LucideIcon,
} from "lucide-react";

// Cambia la località: serve solo per il meteo mostrato nella dashboard
export const WEATHER_LOCATION = { name: "Gagliano del Capo", latitude: 39.8452, longitude: 18.3703 };

export interface Weather {
  temperature: number;
  feelsLike: number;
  min: number;
  max: number;
  label: string;
  Icon: LucideIcon;
}

// Codici meteo WMO usati da Open-Meteo
function describe(code: number, isDay: boolean): { label: string; Icon: LucideIcon } {
  if (code === 0) return { label: "Sereno", Icon: isDay ? Sun : Moon };
  if (code <= 2) return { label: code === 1 ? "Prevalentemente sereno" : "Parzialmente nuvoloso", Icon: isDay ? CloudSun : CloudMoon };
  if (code === 3) return { label: "Coperto", Icon: Cloud };
  if (code === 45 || code === 48) return { label: "Nebbia", Icon: CloudFog };
  if (code >= 51 && code <= 57) return { label: "Pioviggine", Icon: CloudDrizzle };
  if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) return { label: code >= 80 ? "Rovesci" : "Pioggia", Icon: CloudRain };
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return { label: "Neve", Icon: CloudSnow };
  if (code >= 95) return { label: "Temporale", Icon: CloudLightning };
  return { label: "Variabile", Icon: Cloud };
}

// Open-Meteo: gratuito e senza chiave
export async function fetchWeather(): Promise<Weather> {
  const { latitude, longitude } = WEATHER_LOCATION;
  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}` +
    `&current=temperature_2m,apparent_temperature,weather_code,is_day` +
    `&daily=temperature_2m_max,temperature_2m_min&timezone=Europe%2FRome&forecast_days=1`;
  const res = await fetch(url);
  if (!res.ok) throw new Error("Meteo non disponibile");
  const data = await res.json();
  return {
    temperature: Math.round(data.current.temperature_2m),
    feelsLike: Math.round(data.current.apparent_temperature),
    min: Math.round(data.daily.temperature_2m_min[0]),
    max: Math.round(data.daily.temperature_2m_max[0]),
    ...describe(data.current.weather_code, data.current.is_day === 1),
  };
}