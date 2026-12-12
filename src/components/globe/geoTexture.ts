import {
  geoEquirectangular,
  geoPath,
  geoGraticule,
} from 'd3-geo';

import * as THREE from 'three';
import { features, type GeoFeature } from './geo';

const width = 3072;
const height = 1536;

const countryMap = new Map(
  features.map(country => [Number(country.id), country])
);

type TextureData = {
  context: CanvasRenderingContext2D;
  path: ReturnType<typeof geoPath>;
};

const textureData = new WeakMap<THREE.CanvasTexture, TextureData>();

function drawCountry(
  context: CanvasRenderingContext2D,
  path: ReturnType<typeof geoPath>,
  country: GeoFeature,
  active: boolean
) {
  context.beginPath();
  path(country as any);

  if (active) {
    const gradient = context.createLinearGradient(0, 0, 0, height);

    gradient.addColorStop(0, '#ffe7a3');
    gradient.addColorStop(1, '#d99b36');

    context.fillStyle = gradient;
  } else {
    context.fillStyle = '#dce9e5';
  }

  context.fill();

  context.strokeStyle = active
    ? '#fff4c4'
    : '#315f73';

  context.lineWidth = active ? 2.5 : 1.15;
  context.lineJoin = 'round';
  context.stroke();

  if (active) {
    context.save();

    context.shadowColor = '#ffd66b';
    context.shadowBlur = 12;
    context.strokeStyle = '#fff3bd';
    context.lineWidth = 1.2;

    context.beginPath();
    path(country as any);
    context.stroke();

    context.restore();
  }
}

export function createGeoTexture(activeCountryId?: number) {
  const canvas = document.createElement('canvas');

  canvas.width = width;
  canvas.height = height;

  const context = canvas.getContext('2d');

  if (!context) {
    throw new Error('Unable to create globe texture canvas.');
  }

  // Ocean background
  const ocean = context.createLinearGradient(0, 0, 0, height);

  ocean.addColorStop(0, '#041b32');
  ocean.addColorStop(0.25, '#075078');
  ocean.addColorStop(0.5, '#087fa5');
  ocean.addColorStop(0.75, '#075078');
  ocean.addColorStop(1, '#041b32');

  context.fillStyle = ocean;
  context.fillRect(0, 0, width, height);

  // Subtle ocean lighting
  const oceanGlow = context.createRadialGradient(
    width * 0.5,
    height * 0.45,
    50,
    width * 0.5,
    height * 0.45,
    width * 0.55
  );

  oceanGlow.addColorStop(0, 'rgba(44, 167, 201, 0.16)');
  oceanGlow.addColorStop(1, 'rgba(0, 15, 35, 0)');

  context.fillStyle = oceanGlow;
  context.fillRect(0, 0, width, height);

  const projection = geoEquirectangular()
    .scale(width / (2 * Math.PI))
    .translate([width / 2, height / 2])
    .precision(0.25);

  const path = geoPath(projection, context);

  // Geographical grid
  const graticule = geoGraticule()
    .step([15, 15]);

  context.beginPath();
  path(graticule());

  context.strokeStyle = 'rgba(160, 220, 235, 0.17)';
  context.lineWidth = 1;
  context.stroke();

  // Countries
  for (const country of features) {
    drawCountry(
      context,
      path,
      country,
      Number(country.id) === activeCountryId
    );
  }

  const texture = new THREE.CanvasTexture(canvas);

  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  texture.needsUpdate = true;

  textureData.set(texture, { context, path });

  return texture;
}

export function updateGeoTexture(
  texture: THREE.CanvasTexture,
  previousId?: number,
  nextId?: number
) {
  if (previousId === nextId) return;

  const data = textureData.get(texture);

  if (!data) return;

  const { context, path } = data;

  if (previousId !== undefined) {
    const previousCountry = countryMap.get(previousId);

    if (previousCountry) {
      drawCountry(context, path, previousCountry, false);
    }
  }

  if (nextId !== undefined) {
    const nextCountry = countryMap.get(nextId);

    if (nextCountry) {
      drawCountry(context, path, nextCountry, true);
    }
  }

  texture.needsUpdate = true;
}