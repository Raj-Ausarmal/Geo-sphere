
import * as THREE from 'three';

import {
  geoBounds,
  geoCentroid,
  geoContains,
} from 'd3-geo';

import { feature } from 'topojson-client';

import world from 'world-atlas/countries-110m.json';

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

const countryBounds = features.map(country => {
  const [[west, south], [east, north]] =
    geoBounds(country as any);

  return {
    country,
    west,
    south,
    east,
    north,
  };
});

let lastCountry: GeoFeature | undefined;

const normalizeLongitude = (lon: number) =>
  ((lon + 180) % 360 + 360) % 360 - 180;

const isInsideBounds = (
  lon: number,
  lat: number,
  bounds: (typeof countryBounds)[number]
) => {
  const longitudeInside =
    bounds.west <= bounds.east
      ? lon >= bounds.west && lon <= bounds.east
      : lon >= bounds.west || lon <= bounds.east;

  return (
    longitudeInside &&
    lat >= bounds.south &&
    lat <= bounds.north
  );
};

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

export function featureAt(
  lon: number,
  lat: number
) {
  const normalizedLon = normalizeLongitude(lon);

  if (
    lastCountry &&
    geoContains(lastCountry as any, [
      normalizedLon,
      lat,
    ])
  ) {
    return lastCountry;
  }

  const candidates = countryBounds.filter(bounds =>
    isInsideBounds(normalizedLon, lat, bounds)
  );

  const found = candidates.find(({ country }) =>
    geoContains(country as any, [
      normalizedLon,
      lat,
    ])
  )?.country;

  lastCountry = found;

  return found;
}

export function countryName(
  country: GeoFeature
): string {
  return (
    country.properties?.name ??
    `Country ${country.id}`
  );
}

export function featureCenter(
  id: number
): [number, number] | undefined {
  const country = features.find(
    item => Number(item.id) === id
  );

  return country
    ? geoCentroid(country as any) as [number, number]
    : undefined;
}

export function linesFor(
  feature: GeoFeature
): number[][][] {
  const geometry = feature.geometry;

  const polygons: number[][][][] =
    geometry.type === 'Polygon'
      ? [geometry.coordinates as number[][][]]
      : geometry.type === 'MultiPolygon'
        ? geometry.coordinates as number[][][][]
        : [];

  return polygons.flatMap(polygon => polygon);
}

export function polygonsFor(
  feature: GeoFeature
): number[][][][] {
  const geometry = feature.geometry;

  return geometry.type === 'Polygon'
    ? [geometry.coordinates as number[][][]]
    : geometry.type === 'MultiPolygon'
      ? geometry.coordinates as number[][][][]
      : [];
}
