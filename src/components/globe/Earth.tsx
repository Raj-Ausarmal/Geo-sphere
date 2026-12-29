import { Canvas, useThree } from '@react-three/fiber';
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

  const camera = useThree(state => state.camera);
  const canvas = useThree(state => state.gl.domElement);
  const handler = useRef(onCountry);
  useLayoutEffect(() => { handler.current = onCountry; }, [onCountry]);

  const enabled = !!onCountry;
  useLayoutEffect(() => {
    if (!enabled) return;
    const raycaster = new THREE.Raycaster();
    let tap: { pointer: number; x: number; y: number; limit: number; id: number } | undefined;
    const cancel = () => { tap = undefined; };
    const down = (event: PointerEvent) => {
      cancel();
      if (!event.isPrimary || event.button !== 0) return;
      // Pick the displayed frame before OrbitControls starts rotating the camera.
      const rect = canvas.getBoundingClientRect();
      const screen = new THREE.Vector2(
        2 * (event.clientX - rect.left) / rect.width - 1,
        1 - 2 * (event.clientY - rect.top) / rect.height
      );
      raycaster.setFromCamera(screen, camera);
      const point = raycaster.ray.intersectSphere(sphere, new THREE.Vector3());
      if (!point) return;
      point.normalize();
      const country = featureAt(
        THREE.MathUtils.radToDeg(Math.atan2(-point.z, point.x)),
        THREE.MathUtils.radToDeg(Math.asin(THREE.MathUtils.clamp(point.y, -1, 1)))
      );
      const id = Number(country?.id);
      if (Number.isFinite(id)) {
        tap = {pointer:event.pointerId, x:event.clientX, y:event.clientY,
          limit:event.pointerType === 'touch' ? 5 : 2, id};
      }
    };
    const move = (event: PointerEvent) => {
      if (tap && (event.pointerId !== tap.pointer ||
          Math.hypot(event.clientX - tap.x, event.clientY - tap.y) > tap.limit)) cancel();
    };
    const up = (event: PointerEvent) => {
      move(event);
      if (!tap) return;
      const id = tap.id;
      cancel();
      if (handler.current) {
        playCountryClick();
        handler.current(id);
      }
    };
    canvas.addEventListener('pointerdown', down, true);
    canvas.addEventListener('pointermove', move, true);
    canvas.addEventListener('pointerup', up, true);
    canvas.addEventListener('pointercancel', cancel);
    canvas.addEventListener('lostpointercapture', cancel);
    canvas.addEventListener('wheel', cancel);
    return () => {
      canvas.removeEventListener('pointerdown', down, true);
      canvas.removeEventListener('pointermove', move, true);
      canvas.removeEventListener('pointerup', up, true);
      canvas.removeEventListener('pointercancel', cancel);
      canvas.removeEventListener('lostpointercapture', cancel);
      canvas.removeEventListener('wheel', cancel);
    };
  }, [camera, canvas, enabled]);

  return (
    <>
      <color attach="background" args={['#183b55']} />

      <mesh>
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
