import { OrbitControls } from '@react-three/drei';

import {
  useEffect,
  useRef,
  useImperativeHandle,
  forwardRef,
} from 'react';

import * as THREE from 'three';

import { lonLatToVector } from './geo';

export type GlobeControlsHandle = {
  zoomIn: () => void;
  zoomOut: () => void;
  reset: () => void;
  focusOn: (lon: number, lat: number) => void;
};

type GlobeControlsProps = {
  reset: number;
};

export const GlobeControls = forwardRef<
  GlobeControlsHandle,
  GlobeControlsProps
>(function GlobeControls({ reset }, externalRef) {
  const ref = useRef<any>(null);

  const zoom = (factor: number) => {
    if (!ref.current) return;

    const controls = ref.current;
    const camera = controls.object;

    const direction = camera.position
      .clone()
      .sub(controls.target);

    direction.multiplyScalar(factor);

    const distance = direction.length();

    const clampedDistance = Math.max(
      2.075,
      Math.min(10, distance)
    );

    direction.setLength(clampedDistance);

    camera.position.copy(controls.target).add(direction);

    controls.update();
  };

  const resetGlobe = () => {
    if (!ref.current) return;

    const controls = ref.current;

    controls.reset();

    controls.target.set(0, 0, 0);

    controls.object.position.set(0, 0, 6);

    controls.object.up.set(0, 1, 0);

    controls.update();
  };

  const focusOn = (lon: number, lat: number) => {
    if (!ref.current) return;

    const controls = ref.current;

    const distance = controls.object.position
      .clone()
      .sub(controls.target)
      .length();

    const position = lonLatToVector(
      lon,
      lat,
      distance
    );

    controls.target.set(0, 0, 0);

    controls.object.position.copy(position);

    controls.object.up.copy(
      new THREE.Vector3(0, 1, 0)
    );

    controls.update();
  };

  useImperativeHandle(externalRef, () => ({
    zoomIn: () => zoom(0.85),
    zoomOut: () => zoom(1.18),
    reset: resetGlobe,
    focusOn,
  }));

  useEffect(() => {
    resetGlobe();
  }, [reset]);

  return (
    <OrbitControls
      ref={ref}
      enablePan={false}
      enableRotate
      enableZoom
      enableDamping
      dampingFactor={0.06}
      rotateSpeed={0.65}
      zoomSpeed={0.65}
      minDistance={2.075}
      maxDistance={10}
      minPolarAngle={0.08}
      maxPolarAngle={Math.PI - 0.08}
      autoRotate={false}
    />
  );
});
