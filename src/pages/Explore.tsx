import {localProfile} from '../data/localProfile';
import { useEffect, useMemo, useRef, useState } from 'react';

import {
  ArrowLeft,
  Compass,
  RotateCcw,
  Search,
  ZoomIn,
  ZoomOut,
  X,
  Users,
  Ruler,
  Coins,
  Languages,
  Clock3,
  MapPin,
  Globe2,


  Map,
} from 'lucide-react';

import { Earth } from '../components/globe/Earth';

import type {
  GlobeControlsHandle,
} from '../components/globe/GlobeControls';

import { countries } from '../data/countries';

import {
  countryName,
  featureCenter,
  features,
  type GeoFeature,
} from '../components/globe/geo';

import {
  getCountryDetails,
  type CountryEncyclopedia,
} from '../data/countryDetails';

export function Explore({
  onHome,
}: {
  onHome: () => void;
}) {
  const globeRef = useRef<GlobeControlsHandle>(null);

  const [selectedId, setSelectedId] =
    useState<number | undefined>();

  const [query, setQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);

  const [details, setDetails] =
    useState<CountryEncyclopedia | null>(null);

  const [loading, setLoading] = useState(false);


  const requestId = useRef(0);
  const [retry, setRetry] = useState(0);

  const selectedFeature = useMemo(
    () =>
      features.find(
        item => Number(item.id) === selectedId
      ),
    [selectedId]
  );

  const selectedName = selectedFeature
    ? countryName(selectedFeature)
    : undefined;

  const selectedDetails = useMemo(()=>selectedId === undefined ? undefined : localProfile(selectedId),[selectedId]);

  useEffect(() => {
    if (selectedId === undefined) {
      setDetails(null);

      setLoading(false);
      return;
    }

    const currentRequest = ++requestId.current;

    setDetails(null);

    setLoading(true);

    getCountryDetails(selectedId)
      .then(data => {
        if (requestId.current === currentRequest) {
          setDetails(data);
        }
      })
      .catch(() => { /* Keep the built-in profile visible. */ })
      .finally(() => {
        if (requestId.current === currentRequest) {
          setLoading(false);
        }
      });

    return () => {
      requestId.current++;
    };
  }, [selectedId, retry]);

  const results = useMemo(() => {
    const value = query.trim().toLowerCase();

    if (!value) return [];

    return features
      .filter(item =>
        countryName(item).toLowerCase().includes(value)
      )
      .sort((a, b) =>
        countryName(a).localeCompare(countryName(b))
      )
      .slice(0, 7);
  }, [query]);

  const chooseCountry = (country: GeoFeature, focus = true) => {
    const id = Number(country.id);

    setDetails(null);
    setSelectedId(id);
    if (focus) { const center = featureCenter(id); if (center) globeRef.current?.focusOn(...center); }
    setQuery(countryName(country));
    setSearchOpen(false);
  };

  const clearSelection = () => {
    setSelectedId(undefined);
    setQuery('');
    setSearchOpen(false);
  };

  const formatNumber = (value: number) =>
    new Intl.NumberFormat('en-US').format(value);

  const formatArea = (value: number) =>
    `${formatNumber(Math.round(value))} km²`;

  return (
    <main className="explore-page">
      <header className="explore-header">
        <button
          className="explore-back"
          onClick={onHome}
          aria-label="Back to home"
        >
          <ArrowLeft size={17} />
          <span>GeoSphere</span>
        </button>

        <div className="explore-heading">
          <Compass size={17} />
          WORLD EXPLORER · 2.1.3
        </div>

        <span className="explore-hint">
          SELECT A COUNTRY TO DISCOVER IT
        </span>
      </header>

      <div className="explore-layout">
        <section
          className="explore-globe"
          aria-label="Interactive 3D globe"
        >
          <Earth
            ref={globeRef}
            highlight={selectedId}
            onCountry={id => {
              const country = features.find(
                item => Number(item.id) === id
              );

              if (country) {
                chooseCountry(country, false);
              }
            }}
            reset={0}
          />

          <div className="globe-tools explore-globe-tools">
            <button
              aria-label="Reset globe"
              title="Reset globe"
              onClick={() =>
                globeRef.current?.reset()
              }
            >
              <RotateCcw />
            </button>

            <button
              aria-label="Zoom in"
              title="Zoom in"
              onClick={() =>
                globeRef.current?.zoomIn()
              }
            >
              <ZoomIn />
            </button>

            <button
              aria-label="Zoom out"
              title="Zoom out"
              onClick={() =>
                globeRef.current?.zoomOut()
              }
            >
              <ZoomOut />
            </button>
          </div>

          <div className="globe-caption">
            DRAG TO ROTATE · SCROLL TO ZOOM · CLICK A COUNTRY
          </div>
        </section>

        <aside className="explore-panel">
          <div className="explore-panel-title">
            <div>
              <span className="explore-kicker">
                DISCOVER THE PLANET
              </span>

              <h1>Country encyclopedia</h1>
            </div>

            {selectedId !== undefined && (
              <button
                className="clear-country"
                onClick={clearSelection}
                aria-label="Clear selected country"
              >
                <X size={17} />
              </button>
            )}
          </div>

          <div className="explore-search-wrap">
            <div className="explore-search">
              <Search size={18} />

              <input
                value={query}
                placeholder="Search any country..."
                aria-label="Search countries"
                autoComplete="off"
                onChange={event => {
                  setQuery(event.target.value);
                  setSearchOpen(true);
                }}
                onFocus={() => setSearchOpen(true)}
                onKeyDown={event => {
                  if (event.key === 'Enter' && results[0]) {
                    chooseCountry(results[0]);
                  }

                  if (event.key === 'Escape') {
                    setSearchOpen(false);
                  }
                }}
              />

              {query && (
                <button
                  onClick={clearSelection}
                  aria-label="Clear search"
                >
                  <X size={15} />
                </button>
              )}
            </div>

            {searchOpen && query.trim() && (
              <div
                className="explore-search-results"
                role="listbox"
              >
                {results.length ? (
                  results.map(country => (
                    <button
                      key={country.id}
                      role="option"
                      aria-selected={
                        Number(country.id) === selectedId
                      }
                      onMouseDown={event =>
                        event.preventDefault()
                      }
                      onClick={() =>
                        chooseCountry(country)
                      }
                    >
                      <span>{countryName(country)}</span>

                      <small>
                        {countries.find(
                          item =>
                            item.id === Number(country.id)
                        )?.region ?? 'Explore'}
                      </small>
                    </button>
                  ))
                ) : (
                  <div className="explore-no-results">
                    No matching country found.
                  </div>
                )}
              </div>
            )}
          </div>

          {selectedFeature && selectedName ? (
            <div className="country-detail">

              <div className="country-identity">
                {(details?.flag || selectedDetails?.code) ? (
                  <img
                    src={details?.flag || "https://flagcdn.com/w320/"+selectedDetails?.code+".png"}
                    alt={`${selectedName} flag`}
                  />
                ) : (
                  <div className="flag-placeholder">
                    <Compass size={24} />
                  </div>
                )}

                <div>
                  <span className="explore-kicker">
                    COUNTRY PROFILE
                  </span>

                  <h2>{selectedName}</h2>

                  <span className="country-id">
                    ISO NUMERIC CODE ·{' '}
                    {String(selectedId).padStart(3, '0')}
                  </span>
                </div>
              </div>

              {!details && selectedDetails && <>
                <div className="country-section-heading"><Globe2 size={15}/> ATLAS OVERVIEW</div>
                <div className="country-facts">
                  {selectedDetails.capital && <div className="country-fact"><span>Capital</span><strong>{selectedDetails.capital}</strong></div>}
                  {selectedDetails.region && <div className="country-fact"><span>Region</span><strong>{selectedDetails.region}</strong></div>}
                  {selectedDetails.extra.map(([label,value])=><div key={label} className="country-fact"><span>{label}</span><strong>{value}</strong></div>)}
                  {selectedDetails.center && <div className="country-fact"><span>Geographic centre</span><strong>{selectedDetails.center}</strong></div>}
                </div>
                <div className="country-information"><div className="country-info-row"><MapPin size={17}/><div><span>Mapped land neighbours</span><strong>{selectedDetails.borders.join(', ') || 'None on this map'}</strong></div></div></div>
                <div className="atlas-source">Built-in atlas {loading ? '· Checking for extra details…' : <button onClick={()=>setRetry(n=>n+1)}>Retry online details</button>}</div>
              </>}
              {details && !loading && (
                <>
                  <div className="country-section-heading">
                    <Globe2 size={15} />
                    COUNTRY OVERVIEW
                  </div>

                  <div className="country-facts">
                    <div className="country-fact">
                      <span>Capital</span>
                      <strong>{details.capital}</strong>
                    </div>

                    <div className="country-fact">
                      <span>Region</span>
                      <strong>{details.region}</strong>
                    </div>

                    <div className="country-fact">
                      <span>Subregion</span>
                      <strong>{details.subregion}</strong>
                    </div>

                    <div className="country-fact">
                      <span>Official name</span>
                      <strong>{details.officialName}</strong>
                    </div>
                  </div>

                  <div className="country-section-heading">
                    COUNTRY STATISTICS
                  </div>

                  <div className="country-stat-grid">
                    <div className="country-stat">
                      <Users size={18} />
                      <span>Population</span>
                      <strong>
                        {formatNumber(details.population)}
                      </strong>
                    </div>

                    <div className="country-stat">
                      <Ruler size={18} />
                      <span>Total area</span>
                      <strong>
                        {formatArea(details.area)}
                      </strong>
                    </div>
                  </div>

                  <div className="country-information">
                    <div className="country-info-row">
                      <Coins size={17} />

                      <div>
                        <span>Currency</span>
                        <strong>
                          {details.currency}
                          {details.currencyCode
                            ? ` (${details.currencyCode})`
                            : ''}
                        </strong>
                      </div>
                    </div>

                    <div className="country-info-row">
                      <Languages size={17} />

                      <div>
                        <span>Languages</span>
                        <strong>
                          {details.languages.length
                            ? details.languages.join(', ')
                            : 'Not available'}
                        </strong>
                      </div>
                    </div>

                    <div className="country-info-row">
                      <Clock3 size={17} />

                      <div>
                        <span>Time zones</span>
                        <strong>
                          {details.timezones.join(', ') ||
                            'Not available'}
                        </strong>
                      </div>
                    </div>

                    <div className="country-info-row">
                      <MapPin size={17} />

                      <div>
                        <span>Neighbouring countries</span>

                        <strong>
                          {details.borders.length
                            ? details.borders.join(', ')
                            : 'No land borders'}
                        </strong>
                      </div>
                    </div>
                  </div>

                  <div className="country-data-source">
                    <Map size={14} />
                    DATA SOURCE · REST COUNTRIES API
                  </div>
                </>
              )}
            </div>
          ) : (
            <div className="explore-empty">
              <div className="explore-empty-icon">
                <Compass size={28} />
              </div>

              <h2>Choose a country</h2>

              <p>
                Click any country on the globe or search
                by name to explore its geography,
                population, economy and more.
              </p>

              <div className="explore-tip">
                <span>01</span>
                Rotate the globe to explore the world
              </div>

              <div className="explore-tip">
                <span>02</span>
                Select a country to reveal its information
              </div>

              <div className="explore-tip">
                <span>03</span>
                Discover population, currency and borders
              </div>
            </div>
          )}

          <div className="explore-panel-footer">
            <span>GEOSPHERE · COUNTRY ENCYCLOPEDIA</span>
            <span>{features.length} COUNTRIES ON GLOBE</span>
          </div>
        </aside>
      </div>
    </main>
  );
}
