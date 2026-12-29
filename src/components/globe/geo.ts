import * as THREE from 'three';
import {
  geoArea,
  geoBounds,
  geoCentroid,
  geoContains,
} from 'd3-geo';
import { feature, neighbors } from 'topojson-client';
import world from 'world-atlas/countries-10m.json';

type Geo = {
  type: string;
  coordinates: unknown;
};

export type GeoFeature = {
  id: string | number;
  properties?: {
    name?: string;
  };
  geometry: Geo;
};

export const features = (
  feature(
    world as any,
    (world as any).objects.countries
  ) as unknown as {
    features: GeoFeature[];
  }
).features;

// A reversed island ring describes the rest of the globe to d3-geo.
// Normalize each polygon before computing bounds, centroids or hits.
// No individual country polygon in this atlas covers over a hemisphere.
for (const country of features) {
  for (const coordinates of polygonsFor(country)) {
    if (geoArea({type: 'Polygon', coordinates}) > 2 * Math.PI) {
      for (const ring of coordinates) ring.reverse();
    }
  }
}

const GRID_SIZE = 10;
const LON_CELLS = 36;
const LAT_CELLS = 18;

type CountryBounds = {
  country: GeoFeature;
  west: number;
  east: number;
  south: number;
  north: number;
};

const spatialGrid = new Map<number, GeoFeature[]>();

const gridKey = (lon: number, lat: number) =>
  lat * LON_CELLS + lon;

const countryBounds: CountryBounds[] = features.map(country => {
  const [[west, south], [east, north]] =
    geoBounds(country as any);

  return { country, west, east, south, north };
});

for (const bounds of countryBounds) {
  const minLat = Math.max(
    0,
    Math.floor((bounds.south + 90) / GRID_SIZE)
  );

  const maxLat = Math.min(
    LAT_CELLS - 1,
    Math.floor((bounds.north + 90) / GRID_SIZE)
  );

  for (let lonIndex = 0; lonIndex < LON_CELLS; lonIndex++) {
    const west = -180 + lonIndex * GRID_SIZE;
    const east = west + GRID_SIZE;

    const intersects =
      bounds.west <= bounds.east
        ? east >= bounds.west && west <= bounds.east
        : east >= bounds.west || west <= bounds.east;

    if (!intersects) continue;

    for (let latIndex = minLat; latIndex <= maxLat; latIndex++) {
      const key = gridKey(lonIndex, latIndex);
      const existing = spatialGrid.get(key);

      if (existing) {
        existing.push(bounds.country);
      } else {
        spatialGrid.set(key, [bounds.country]);
      }
    }
  }
}

const normalizeLongitude = (lon: number) =>
  ((lon + 180) % 360 + 360) % 360 - 180;

export const lonLatToVector = (
  lon: number,
  lat: number,
  radius = 2.015
) => {
  const p = THREE.MathUtils.degToRad(90 - lat);
  const t = THREE.MathUtils.degToRad(lon + 180);

  return new THREE.Vector3(
    -radius * Math.sin(p) * Math.cos(t),
    radius * Math.cos(p),
    radius * Math.sin(p) * Math.sin(t)
  );
};

export function featureAt(lon: number, lat: number) {
  if (lat < -90 || lat > 90) return undefined;

  const normalizedLon = normalizeLongitude(lon);

  const lonIndex = Math.min(
    LON_CELLS - 1,
    Math.floor((normalizedLon + 180) / GRID_SIZE)
  );

  const latIndex = Math.min(
    LAT_CELLS - 1,
    Math.floor((lat + 90) / GRID_SIZE)
  );

  const candidates =
    spatialGrid.get(gridKey(lonIndex, latIndex)) ?? [];

  return candidates.find(country =>
    geoContains(country as any, [normalizedLon, lat])
  );
}

export function countryName(country: GeoFeature): string {
  return country.properties?.name ?? `Country ${country.id}`;
}

const centerCache = new Map<number, [number,number]>();
export function featureCenter(id:number): [number,number] | undefined {
  const cached=centerCache.get(id);
  if(cached) return cached;
  const country=features.find(item=>Number(item.id)===id);
  if(!country) return undefined;
  const center=geoCentroid(country as any) as [number,number];
  centerCache.set(id,center);
  return center;
}

export function linesFor(feature: GeoFeature): number[][][] {
  const geometry = feature.geometry;

  const polygons: number[][][][] =
    geometry.type === 'Polygon'
      ? [geometry.coordinates as number[][][]]
      : geometry.type === 'MultiPolygon'
        ? geometry.coordinates as number[][][][]
        : [];

  return polygons.flatMap(polygon => polygon);
}

export function polygonsFor(feature: GeoFeature): number[][][][] {
  const geometry = feature.geometry;

  return geometry.type === 'Polygon'
    ? [geometry.coordinates as number[][][]]
    : geometry.type === 'MultiPolygon'
      ? geometry.coordinates as number[][][][]
      : [];
}
const topologicalCountries = (world as any).objects.countries.geometries;
const adjacent = neighbors(topologicalCountries);
const byNumericId = new Map<number, number>(topologicalCountries.map((g:any,i:number)=>[Number(g.id),i]));
export function adjacentCountryIds(id:number):number[] {
  const i = byNumericId.get(id);
  return i === undefined ? [] : adjacent[i].map(j=>Number(topologicalCountries[j].id)).filter(Number.isFinite);
}
