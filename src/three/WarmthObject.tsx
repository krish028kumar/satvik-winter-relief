/**
 * SATVIK – WarmthObject
 * Floating 3D object: glowing amber orb + folded blanket (boxes) + scarf.
 * Built from Three.js primitives.
 */

import { useRef } from "react";
import { Float } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

interface WarmthObjectProps {
  rotationSpeed?: number;
  floatSpeed?: number;
}

export function WarmthObject({ rotationSpeed = 0.2, floatSpeed = 1 }: WarmthObjectProps) {
  const groupRef = useRef<THREE.Group>(null);

  useFrame((state, delta) => {
    if (groupRef.current) {
      groupRef.current.rotation.y += delta * rotationSpeed;
      const t = state.clock.elapsedTime;
      groupRef.current.rotation.z = Math.sin(t * floatSpeed) * 0.05;
    }
  });

  return (
    <Float speed={1} rotationIntensity={0.5} floatIntensity={0.2}>
      <group ref={groupRef}>
        {/* Ambient glow sphere (outer) */}
        <mesh>
          <sphereGeometry args={[1.6, 32, 32]} />
          <meshBasicMaterial color={0xe8833a} transparent opacity={0.15} />
        </mesh>

        {/* Core amber orb */}
        <mesh>
          <sphereGeometry args={[0.9, 32, 32]} />
          <meshStandardMaterial
            color={0xf6b26b}
            emissive={0xe8833a}
            emissiveIntensity={1.5}
            roughness={0.1}
            metalness={0.4}
          />
        </mesh>

        {/* Folded blanket - stack of boxes */}
        <group position={[0, -0.4, 0]}>
          {/* Base blanket layer */}
          <mesh position={[0, 0.15, 0]}>
            <boxGeometry args={[1.1, 0.1, 0.9]} />
            <meshStandardMaterial color={0xe8833a} roughness={0.4} metalness={0.1} />
          </mesh>
          {/* Second fold */}
          <mesh position={[0, 0.22, -0.05]}>
            <boxGeometry args={[0.9, 0.08, 0.7]} />
            <meshStandardMaterial color={0xf6b26b} roughness={0.4} metalness={0.1} />
          </mesh>
          {/* Top fold */}
          <mesh position={[0, 0.28, -0.12]}>
            <boxGeometry args={[0.7, 0.06, 0.5]} />
            <meshStandardMaterial color={0xe8833a} roughness={0.4} metalness={0.1} />
          </mesh>
          {/* Side fold left */}
          <mesh position={[-0.45, 0.18, 0]}>
            <boxGeometry args={[0.1, 0.15, 0.9]} />
            <meshStandardMaterial color={0xf6b26b} roughness={0.4} metalness={0.1} />
          </mesh>
          {/* Side fold right */}
          <mesh position={[0.45, 0.18, 0]}>
            <boxGeometry args={[0.1, 0.15, 0.9]} />
            <meshStandardMaterial color={0xe8833a} roughness={0.4} metalness={0.1} />
          </mesh>
        </group>

        {/* Scarf - thin wrapped box around orb */}
        <group position={[0, 0, 0.85]}>
          <mesh>
            <boxGeometry args={[0.5, 0.5, 0.15]} />
            <meshStandardMaterial color={0x1f3a5f} roughness={0.5} metalness={0.2} />
          </mesh>
          <mesh position={[0, 0, 0.08]}>
            <boxGeometry args={[0.55, 0.55, 0.02]} />
            <meshStandardMaterial color={0xe8833a} roughness={0.4} metalness={0.1} />
          </mesh>
        </group>

        {/* Small light inside orb */}
        <pointLight color={0xf6b26b} intensity={2} distance={5} decay={1.5} position={[0, 0, 0]} />
      </group>
    </Float>
  );
}
