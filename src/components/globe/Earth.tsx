import { Canvas, type ThreeEvent } from '@react-three/fiber';

import {
  forwardRef,
  useEffect,
  useRef,
  useState,
} from 'react';

import * as THREE from 'three';

import { featureAt } from './geo';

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

export const Earth = forwardRef<GlobeControlsHandle, EarthProps>(
  function Earth({ highlight, onCountry, reset }, ref) {
    const [hovered, setHovered] = useState<number | undefined>();

    const textureRef = useRef<THREE.CanvasTexture | null>(null);

    const activeRef = useRef<number | undefined>(undefined);

    useEffect(() => {
      const texture = createGeoTexture(highlight);

      textureRef.current = texture;
      activeRef.current = highlight;

      return () => {
        texture.dispose();
        textureRef.current = null;
      };
    }, []);

    useEffect(() => {
      const texture = textureRef.current;

      if (!texture) return;

      updateGeoTexture(
        texture,
        activeRef.current,
        highlight
      );

      activeRef.current = highlight;
    }, [highlight]);

    useEffect(() => {
      const texture = textureRef.current;

      if (!texture) return;

      updateGeoTexture(
        texture,
        activeRef.current,
        hovered
      );

      activeRef.current = hovered;
    }, [hovered]);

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

      const country = getCountry(e);

      if (country) {
        playCountryClick();

        onCountry?.(Number(country.id));
      }
    };

    const move = (e: ThreeEvent<PointerEvent>) => {
      const country = getCountry(e);

      const countryId = country
        ? Number(country.id)
        : undefined;

      setHovered(previous =>
        previous === countryId
          ? previous
          : countryId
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
        <color attach="background" args={['#020b18']} />

        {/* Ambient lighting */}
        <ambientLight intensity={0.85} />

        {/* Main sunlight */}
        <directionalLight
          position={[-4, 3, 5]}
          intensity={2.4}
          color="#eaf6ff"
        />

        {/* Blue atmospheric lighting */}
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

        {/* Main Earth */}
        <mesh
          onClick={click}
          onPointerMove={move}
          onPointerOut={leave}
        >
          <sphereGeometry args={[2, 128, 128]} />

          <meshStandardMaterial
            ref={(material) => {
              if (material && textureRef.current) {
                material.map = textureRef.current;
                material.needsUpdate = true;
              }
            }}
            roughness={0.82}
            metalness={0.02}
          />
        </mesh>

        {/* Inner atmospheric halo */}
        <mesh>
          <sphereGeometry args={[2.055, 128, 128]} />

          <meshBasicMaterial
            color="#38bdf8"
            transparent
            opacity={0.15}
            side={THREE.BackSide}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>

        {/* Outer atmospheric glow */}
        <mesh>
          <sphereGeometry args={[2.13, 128, 128]} />

          <meshBasicMaterial
            color="#087dff"
            transparent
            opacity={0.12}
            side={THREE.BackSide}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>

        <GlobeControls
          ref={ref}
          reset={reset}
        />
      </Canvas>
    );
  }
);