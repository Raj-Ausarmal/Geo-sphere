export interface CountryEncyclopedia {
  name: string;
  officialName: string;
  capital: string;
  region: string;
  subregion: string;
  population: number;
  area: number;
  flag: string;
  currency: string;
  currencyCode: string;
  languages: string[];
  timezones: string[];
  borders: string[];
}

type RestCountry = {
  name?: {
    common?: string;
    official?: string;
  };
  capital?: string[];
  region?: string;
  subregion?: string;
  population?: number;
  area?: number;
  flags?: {
    png?: string;
    svg?: string;
  };
  currencies?: Record<
    string,
    {
      name?: string;
      symbol?: string;
    }
  >;
  languages?: Record<string, string>;
  timezones?: string[];
  borders?: string[];
};

type RestCountryName = {
  cca3?: string;
  name?: {
    common?: string;
  };
};

async function request(url:string) {
  const controller = new AbortController();
  const timer = setTimeout(()=>controller.abort(),4500);
  try { return await fetch(url,{signal:controller.signal}); }
  finally { clearTimeout(timer); }
}
const API = 'https://restcountries.com/v3.1';

let borderNamesPromise: Promise<Map<string, string>> | null = null;

async function getBorderNames(): Promise<Map<string, string>> {
  if (!borderNamesPromise) {
    borderNamesPromise = request(
      `${API}/all?fields=cca3,name`
    )
      .then(async response => {
        if (!response.ok) {
          throw new Error('Unable to load neighbouring countries.');
        }

        const data: RestCountryName[] = await response.json();

        return new Map(
          data
            .filter(
              country =>
                country.cca3 && country.name?.common
            )
            .map(country => [
              country.cca3!,
              country.name!.common!,
            ])
        );
      })
      .catch(error => {
        borderNamesPromise = null;
        throw error;
      });
  }

  return borderNamesPromise;
}

export async function getCountryDetails(
  numericCode: number
): Promise<CountryEncyclopedia> {
  const response = await request(
    `${API}/alpha/${String(numericCode).padStart(3,'0')}?fields=name,capital,region,subregion,population,area,flags,currencies,languages,timezones,borders`
  );

  if (!response.ok) {
    throw new Error('Country information could not be found.');
  }

  const result: RestCountry[] = await response.json();

  const country = Array.isArray(result)
    ? result[0]
    : result as unknown as RestCountry;

  if (!country?.name?.common) {
    throw new Error('Invalid country information received.');
  }

  const currencies = Object.entries(
    country.currencies ?? {}
  );

  const currency = currencies[0];

  const borderMap = await getBorderNames().catch(() => new Map<string,string>());

  const borders = (country.borders ?? []).map(
    code => borderMap.get(code) ?? code
  );

  return {
    name: country.name.common,
    officialName:
      country.name.official ?? country.name.common,
    capital: country.capital?.join(', ') ?? 'Not available',
    region: country.region ?? 'Not available',
    subregion: country.subregion ?? 'Not available',
    population: country.population ?? 0,
    area: country.area ?? 0,
    flag: country.flags?.svg ?? country.flags?.png ?? '',
    currency: currency?.[1].name ?? 'Not available',
    currencyCode: currency?.[0] ?? '',
    languages: Object.values(country.languages ?? {}),
    timezones: country.timezones ?? [],
    borders,
  };
}
