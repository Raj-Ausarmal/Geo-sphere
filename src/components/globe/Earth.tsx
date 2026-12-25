import { Canvas, useThree, type ThreeEvent } from '@react-three/fiber';
import {
  forwardRef,
  useLayoutEffect, useRef,
  useMemo,

} from 'react';
import * as THREE from 'three';

import {
  features,
  featureAt,
  lonLatToVector,
} from './geo';

import {
  createGeoTexture,
  vertexShader, fragmentShader,
} from './geoTexture';

import {
  GlobeControls,
  type GlobeControlsHandle,
} from './GlobeControls';

import { playCountryClick } from '../../utils/sounds';

type EarthProps = {
  missed?: number;
  highlight?: number;
  onCountry?: (id: number) => void;
  reset: number;
};

let borders: THREE.BufferGeometry | undefined;
function CountryBorders() {
  if (!borders) {
    const positions: number[] = [];

    for (const country of features) {
      const geo = country.geometry;

      const polygons: number[][][][] =
        geo.type === 'Polygon'
          ? [geo.coordinates as number[][][]]
          : geo.type === 'MultiPolygon'
            ? geo.coordinates as number[][][][]
            : [];

      for (const polygon of polygons) {
        for (const ring of polygon) {
          for (let i = 0; i < ring.length - 1; i++) {
            const start = lonLatToVector(
              ring[i][0],
              ring[i][1],
              2.0008
            );

            const end = lonLatToVector(
              ring[i + 1][0],
              ring[i + 1][1],
              2.0008
            );

            positions.push(
              start.x, start.y, start.z,
              end.x, end.y, end.z
            );
          }
        }
      }
    }

    const result = new THREE.BufferGeometry();

    result.setAttribute(
      'position',
      new THREE.Float32BufferAttribute(positions, 3)
    );

    borders = result;
  }
  return (
    <lineSegments geometry={borders} dispose={null} renderOrder={2}>
      <lineBasicMaterial
        color="#315b4e"
        transparent
        opacity={0.85}
        depthWrite={false}
      />
    </lineSegments>
  );
}

const sphere = new THREE.Sphere(new THREE.Vector3(),2);
const pickSphere: THREE.Mesh['raycast'] = function(this: THREE.Mesh,raycaster,hits) {
  const point = raycaster.ray.intersectSphere(sphere,new THREE.Vector3());
  if (point) hits.push({point,distance:point.distanceTo(raycaster.ray.origin),object:this});
};

function GlobeScene({highlight, missed, onCountry, reset, controlsRef}: EarthProps & {
  controlsRef: React.Ref<GlobeControlsHandle>;
}) {
  const maxSize = useThree(state => state.gl.capabilities.maxTextureSize);
  const invalidate = useThree(state => state.invalidate);
  const uniforms = useMemo(()=>({
    atlas: {value:createGeoTexture(Math.min(maxSize,window.matchMedia('(max-width: 700px)').matches?4096:8192))},
    selected: {value:-1}, missed: {value:-1}
  }),[maxSize]);
  const material = useRef<THREE.ShaderMaterial>(null);
  useLayoutEffect(()=>{
    if (!material.current) return;
    material.current.uniforms.selected.value = highlight ?? -1;
    material.current.uniforms.missed.value = missed ?? -1;
    invalidate();
  },[highlight,missed,uniforms,invalidate]);

  const getCountry = (
    e: ThreeEvent<MouseEvent | PointerEvent>
  ) => {
    const p = e.point.clone().normalize();

    const lat = THREE.MathUtils.radToDeg(
      Math.asin(p.y)
    );

    const lon =
      THREE.MathUtils.radToDeg(
        Math.atan2(p.z, -p.x)
      ) - 180;

    return featureAt(
      ((lon + 540) % 360) - 180,
      lat
    );
  };

  const click = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();

    // Ignore mouse movements that were actually drags.
    if (!onCountry || e.delta > 5) {
      return;
    }

    const country = getCountry(e);

    if (country && Number.isFinite(Number(country.id))) {
      playCountryClick();
      onCountry?.(Number(country.id));
    }
  };

  return (
    <>
      <color attach="background" args={['#183b55']} />

      <mesh onClick={click} raycast={pickSphere}>
        <sphereGeometry args={[2, 256, 160]} />
        <shaderMaterial ref={material} uniforms={uniforms} vertexShader={vertexShader} fragmentShader={fragmentShader} />
      </mesh>
      <CountryBorders />
      <GlobeControls
        ref={controlsRef}
        reset={reset}
      />
    </>
  );
}

export const Earth = forwardRef<GlobeControlsHandle, EarthProps>(
  function Earth({ missed, highlight, onCountry, reset }, ref) {
    return (
      <Canvas
        camera={{
          position: [0, 0, 6],
          fov: 42,
          near: 0.006,
          far: 100,
        }}
        frameloop="demand" dpr={[1, 2]}
        gl={{
          antialias: true,
          alpha: false,
          powerPreference: 'high-performance',
        }}
      >
        <GlobeScene
          missed={missed} highlight={highlight}
          onCountry={onCountry}
          reset={reset}
          controlsRef={ref}
        />
      </Canvas>
    );
  }
);
