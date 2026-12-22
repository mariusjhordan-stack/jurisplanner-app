export interface Station {
  id: string;
  name: string;
  url: string;
  place: string;
}

const SERVERS = ['https://de1.api.radio-browser.info', 'https://fi1.api.radio-browser.info'];

async function request(path: string, signal: AbortSignal): Promise<Record<string, unknown>[]> {
  let failure: unknown;
  for (const server of SERVERS) {
    try {
      const response = await fetch(`${server}${path}`, { signal });
      if (!response.ok) throw new Error(`El directorio respondió ${response.status}`);
      const data: unknown = await response.json();
      return Array.isArray(data) ? data : [];
    } catch (error) {
      if (signal.aborted) throw error;
      failure = error;
    }
  }
  throw failure;
}

const countries = new Intl.DisplayNames('es', { type: 'region' });

function getPlace(code: string): string {
  return /^[A-Z]{2}$/.test(code) ? countries.of(code) ?? '' : '';
}

/** Busca emisoras por nombre y por estilo en el directorio libre Radio Browser. */
export async function searchStations(text: string, signal: AbortSignal): Promise<Station[]> {
  const options = 'hidebroken=true&is_https=true&order=clickcount&reverse=true&limit=12';
  const query = encodeURIComponent(text.trim().toLocaleLowerCase('es'));
  const results = (await Promise.all([
    request(`/json/stations/search?tag=${query}&${options}`, signal),
    request(`/json/stations/search?name=${query}&${options}`, signal),
  ])).flat();
  const seen = new Set<string>();
  return results.flatMap((item): Station[] => {
    const url = String(item.url_resolved || item.url || '');
    if (!url.startsWith('https://') || item.hls === 1 || seen.has(url)) return [];
    seen.add(url);
    return [{ id: String(item.stationuuid), name: String(item.name).trim().slice(0, 80) || 'Radio', url, place: getPlace(String(item.countrycode ?? '')) }];
  }).slice(0, 16);
}
