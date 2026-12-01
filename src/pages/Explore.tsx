
import { useMemo, useRef, useState } from 'react';

import {
  ArrowLeft,
  Compass,
  RotateCcw,
  Search,
  ZoomIn,
  ZoomOut,
  X,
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

  const selectedDetails = countries.find(
    item => item.id === selectedId
  );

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

  const chooseCountry = (country: GeoFeature) => {
    const id = Number(country.id);

    setSelectedId(id);
    setQuery(countryName(country));
    setSearchOpen(false);

    const center = featureCenter(id);

    if (center) {
      globeRef.current?.focusOn(
        center[0],
        center[1]
      );
    }
  };

  const clearSelection = () => {
    setSelectedId(undefined);
    setQuery('');
    setSearchOpen(false);
  };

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
          WORLD EXPLORER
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
                chooseCountry(country);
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

              <h1>World explorer</h1>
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
                {selectedDetails?.code ? (
                  <img
                    src={`https://flagcdn.com/w160/${selectedDetails.code}.png`}
                    alt={`${selectedName} flag`}
                  />
                ) : (
                  <div className="flag-placeholder">
                    <Compass size={24} />
                  </div>
                )}

                <div>
                  <span className="explore-kicker">
                    COUNTRY SELECTED
                  </span>

                  <h2>{selectedName}</h2>

                  <span className="country-id">
                    ISO NUMERIC CODE ·{' '}
                    {String(selectedId).padStart(3, '0')}
                  </span>
                </div>
              </div>

              <div className="country-facts">
                <div className="country-fact">
                  <span>Capital</span>
                  <strong>
                    {selectedDetails?.capital ??
                      'Not available yet'}
                  </strong>
                </div>

                <div className="country-fact">
                  <span>Region</span>
                  <strong>
                    {selectedDetails?.region ??
                      'Not available yet'}
                  </strong>
                </div>
              </div>

              <div className="data-note">
                <strong>More country facts coming soon</strong>

                <p>
                  Population, area, currency, languages
                  and neighbouring countries are not
                  included in the current project data yet.
                  They will be added from a verified
                  country dataset in a later update.
                </p>
              </div>

              <button
                className="country-focus-button"
                onClick={() => {
                  const center = featureCenter(selectedId!);

                  if (center) {
                    globeRef.current?.focusOn(
                      center[0],
                      center[1]
                    );
                  }
                }}
              >
                Focus on {selectedName}
              </button>
            </div>
          ) : (
            <div className="explore-empty">
              <div className="explore-empty-icon">
                <Compass size={28} />
              </div>

              <h2>Choose a country</h2>

              <p>
                Click any country on the globe or search
                by name to see its details here.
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
                Use search to jump to a country
              </div>
            </div>
          )}

          <div className="explore-panel-footer">
            <span>GEOSPHERE · LEARN MODE</span>
            <span>{features.length} COUNTRIES ON GLOBE</span>
          </div>
        </aside>
      </div>
    </main>
  );
}