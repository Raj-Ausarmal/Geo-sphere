import { Canvas, type ThreeEvent } from '@react-three/fiber';
import {
  forwardRef,
  useEffect,
  useMemo,
  useState,
} from 'react';
import * as THREE from 'three';

import {
  features,
  featureAt,
  lonLatToVector,
} from './geo';

import {
  createGeoTexture,
  updateGeoTexture,
} from './geoTexture';

import {
  GlobeControls,
  type GlobeControlsHandle,
} from './GlobeControls';

import { playCountryClick } from '../../utils/sounds';

type EarthProps = {
  highlight?: number;
  onCountry?: (id: number) => void;
  reset: number;
};

function CountryBorders() {
  const geometry = useMemo(() => {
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
              2.006
            );

            const end = lonLatToVector(
              ring[i + 1][0],
              ring[i + 1][1],
              2.006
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

    return result;
  }, []);

  useEffect(() => {
    return () => geometry.dispose();
  }, [geometry]);

  return (
    <lineSegments geometry={geometry} renderOrder={2}>
      <lineBasicMaterial
        color="#315b70"
        transparent
        opacity={0.85}
        depthWrite={false}
      />
    </lineSegments>
  );
}

function GlobeScene({
  highlight,
  hovered,
  onCountry,
  reset,
  controlsRef,
}: {
  highlight?: number;
  hovered?: number;
  onCountry?: (id: number) => void;
  reset: number;
  controlsRef: React.Ref<GlobeControlsHandle>;
}) {
  const activeCountry = hovered ?? highlight;

  const texture = useMemo(
    () => createGeoTexture(activeCountry),
    []
  );

  useEffect(() => {
    return () => texture.dispose();
  }, [texture]);

  const previousActive = useMemo(
    () => ({ current: activeCountry }),
    []
  );

  useEffect(() => {
    updateGeoTexture(
      texture,
      previousActive.current,
      activeCountry
    );

    previousActive.current = activeCountry;
  }, [activeCountry, texture]);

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
    if (e.delta > 5) {
      return;
    }

    const country = getCountry(e);

    if (country) {
      playCountryClick();
      onCountry?.(Number(country.id));
    }
  };

  return (
    <>
      <color attach="background" args={['#020b18']} />

      <ambientLight intensity={0.85} />

      <directionalLight
        position={[-4, 3, 5]}
        intensity={2.4}
        color="#eaf6ff"
      />

      <pointLight
        position={[3, 1, -4]}
        intensity={1.5}
        color="#168bff"
      />

      <pointLight
        position={[-4, -2, 3]}
        intensity={0.45}
        color="#38bdf8"
      />

      <mesh onClick={click}>
        <sphereGeometry args={[2, 256, 256]} />

        <meshStandardMaterial
          map={texture}
          roughness={0.82}
          metalness={0.02}
        />
      </mesh>

      <CountryBorders />

      <mesh>
        <sphereGeometry args={[2.055, 128, 128]} />

        <meshBasicMaterial
          color="#38bdf8"
          transparent
          opacity={0.12}
          side={THREE.BackSide}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>

      <mesh>
        <sphereGeometry args={[2.13, 128, 128]} />

        <meshBasicMaterial
          color="#087dff"
          transparent
          opacity={0.08}
          side={THREE.BackSide}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>

      <GlobeControls
        ref={controlsRef}
        reset={reset}
      />
    </>
  );
}

export const Earth = forwardRef<GlobeControlsHandle, EarthProps>(
  function Earth({ highlight, onCountry, reset }, ref) {
    const [hovered, setHovered] = useState<number | undefined>();

    const move = (e: ThreeEvent<PointerEvent>) => {
      const p = e.point.clone().normalize();

      const lat = THREE.MathUtils.radToDeg(
        Math.asin(p.y)
      );

      const lon =
        THREE.MathUtils.radToDeg(
          Math.atan2(p.z, -p.x)
        ) - 180;

      const country = featureAt(
        ((lon + 540) % 360) - 180,
        lat
      );

      const countryId = country
        ? Number(country.id)
        : undefined;

      setHovered(previous =>
        previous === countryId ? previous : countryId
      );

      document.body.style.cursor = country
        ? 'pointer'
        : 'default';
    };

    const leave = () => {
      setHovered(undefined);
      document.body.style.cursor = 'default';
    };

    return (
      <Canvas
        camera={{
          position: [0, 0, 6],
          fov: 42,
          near: 0.1,
          far: 100,
        }}
        dpr={[1, 2]}
        gl={{
          antialias: true,
          alpha: false,
          powerPreference: 'high-performance',
        }}
      >
        <GlobeScene
          highlight={highlight}
          hovered={hovered}
          onCountry={onCountry}
          reset={reset}
          controlsRef={ref}
        />

        <mesh
          visible={false}
          onPointerMove={move}
          onPointerOut={leave}
        >
          <sphereGeometry args={[2.01, 128, 128]} />
          <meshBasicMaterial />
        </mesh>
      </Canvas>
    );
  }
);