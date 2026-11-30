/**
 * Météo via Open-Meteo (gratuit, sans clé). Optionnel : désactivable via WEATHER_ENABLED=false.
 * Toute erreur renvoie null (l'utilisateur saisit alors la météo à la main).
 */
import { cached, getCache } from "../fragrance-data-provider/cache";
import type { Weather } from "../domain/recommendation";

export interface CurrentWeather {
  city: string;
  temperatureC: number;
  weather: Weather;
}

/** Conversion des codes WMO → catégorie simplifiée */
export function wmoToWeather(code: number, windKmh = 0): Weather {
  if ([71, 73, 75, 77, 85, 86].includes(code)) return "snowy";
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82) || code >= 95) return "rainy";
  if (windKmh >= 40) return "windy";
  if (code <= 1) return "sunny";
  return "cloudy";
}

export async function getCurrentWeather(city: string): Promise<CurrentWeather | null> {
  if (process.env.WEATHER_ENABLED === "false" || !city.trim()) return null;
  try {
    return await cached(getCache(), `weather:${city.toLowerCase()}`, 30 * 60, async () => {
      const signal = AbortSignal.timeout(5000);
      const geo = await fetch(
        `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=fr`,
        { signal },
      ).then((r) => r.json());
      const loc = geo?.results?.[0];
      if (!loc) throw new Error("Ville introuvable");
      const w = await fetch(
        `https://api.open-meteo.com/v1/forecast?latitude=${loc.latitude}&longitude=${loc.longitude}&current=temperature_2m,weather_code,wind_speed_10m`,
        { signal },
      ).then((r) => r.json());
      return {
        city: loc.name as string,
        temperatureC: Math.round(w.current.temperature_2m),
        weather: wmoToWeather(w.current.weather_code, w.current.wind_speed_10m),
      };
    });
  } catch {
    return null;
  }
}
