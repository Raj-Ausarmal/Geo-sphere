
import { geoEquirectangular, geoPath } from 'd3-geo';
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

  context.fillStyle = active ? '#f3c66a' : '#f1f5ed';
  context.fill();

  context.strokeStyle = active ? '#fff6b0' : '#3c7188';
  context.lineWidth = active ? 2.1 : 0.85;
  context.stroke();
}

export function createGeoTexture(activeCountryId?: number) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  const context = canvas.getContext('2d');

  if (!context) {
    throw new Error('Unable to create globe texture canvas.');
  }

  const ocean = context.createLinearGradient(0, 0, 0, height);
  ocean.addColorStop(0, '#083b5e');
  ocean.addColorStop(0.48, '#0873a2');
  ocean.addColorStop(1, '#052945');

  context.fillStyle = ocean;
  context.fillRect(0, 0, width, height);

  const projection = geoEquirectangular()
    .scale(width / (2 * Math.PI))
    .translate([width / 2, height / 2])
    .precision(0.25);

  const path = geoPath(projection, context);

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
