/**
 * SATVIK – SnowParticles
 * Lightweight softly falling snow particles using THREE.Points + pointsMaterial.
 */

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

interface SnowParticlesProps {
  count?: number;
}

export function SnowParticles({ count = 160 }: SnowParticlesProps) {
  const pointsRef = useRef<THREE.Points>(null);

  const positions = useMemo(() => {
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      arr[i * 3] = (Math.random() - 0.5) * 18;
      arr[i * 3 + 1] = Math.random() * 10 - 5;
      arr[i * 3 + 2] = (Math.random() - 0.5) * 14;
    }
    return arr;
  }, [count]);

  useFrame((state, delta) => {
    const points = pointsRef.current;
    if (!points) return;

    const attr = points.geometry.attributes.position as THREE.BufferAttribute;
    const arr = attr.array as Float32Array;
    const t = state.clock.elapsedTime;
    const step = Math.min(delta, 0.05) * 1.1;

    for (let i = 0; i < count; i++) {
      const idx = i * 3;
      arr[idx + 1] -= step;
      arr[idx] += Math.sin(t + i * 0.35) * 0.002;
      if (arr[idx + 1] < -5) {
        arr[idx + 1] = 5;
      }
    }
    attr.needsUpdate = true;
    points.rotation.y += delta * 0.02;
  });

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial
        color="#ffffff"
        size={0.075}
        sizeAttenuation
        transparent
        opacity={0.75}
        depthWrite={false}
      />
    </points>
  );
}
