/**
 * SATVIK – HeroCanvas
 * Full-screen 3D hero background: night-sky gradient, falling snow,
 * floating warmth object. No external HDR fetches; gracefully disabled
 * on mobile, reduced-motion, or when WebGL fails.
 */

import { Suspense, useState, useEffect } from "react";
import { Canvas } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { WarmthObject } from "./WarmthObject";
import { SnowParticles } from "./SnowParticles";
import { CanvasErrorBoundary } from "@/components/CanvasErrorBoundary";

export function HeroFallback() {
  return (
    <div className="absolute inset-0 bg-gradient-to-br from-[#0B1B33] via-[#1F3A5F] to-[#0B1B33]">
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[28rem] h-[28rem] rounded-full bg-amber-500/20 blur-3xl" />
      <div className="absolute bottom-10 right-10 w-64 h-64 rounded-full bg-sky-300/10 blur-3xl" />
    </div>
  );
}

function canUseWebGL(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const canvas = document.createElement("canvas");
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext("webgl2") || canvas.getContext("webgl"))
    );
  } catch {
    return false;
  }
}

export function HeroCanvas() {
  const [enable3D, setEnable3D] = useState(false);
  const [contextLost, setContextLost] = useState(false);

  useEffect(() => {
    const check = () => {
      const isDesktop = window.innerWidth >= 768;
      const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      setEnable3D(isDesktop && !prefersReduced && canUseWebGL());
    };
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);

  if (!enable3D || contextLost) {
    return <HeroFallback />;
  }

  return (
    <CanvasErrorBoundary fallback={<HeroFallback />}>
      <div className="relative w-full h-full bg-gradient-to-br from-[#0B1B33] via-[#1F3A5F] to-[#0B1B33]">
        <Suspense fallback={<HeroFallback />}>
          <Canvas
            dpr={[1, 1.5]}
            camera={{ position: [0, 0, 6], fov: 45 }}
            gl={{ antialias: true, alpha: true, powerPreference: "default" }}
            style={{ position: "absolute", inset: 0, zIndex: 0 }}
            onCreated={({ gl }) => {
              const handleLost = (e: Event) => {
                e.preventDefault();
                setContextLost(true);
              };
              gl.domElement.addEventListener("webglcontextlost", handleLost, {
                once: true,
              });
            }}
          >
            <ambientLight intensity={0.45} />
            <hemisphereLight args={["#eaf3fa", "#0b1b33", 0.55]} />
            <directionalLight
              position={[5, 10, 5]}
              intensity={1.2}
              color={0xf6b26b}
            />
            <pointLight position={[-5, 5, -5]} intensity={0.8} color={0xeaf3fa} />
            <WarmthObject rotationSpeed={0.15} floatSpeed={1.2} />
            <SnowParticles count={160} />
            <OrbitControls
              enableZoom={false}
              enablePan={false}
              autoRotate
              autoRotateSpeed={0.4}
              enableDamping
            />
          </Canvas>
        </Suspense>
      </div>
    </CanvasErrorBoundary>
  );
}

export default HeroCanvas;
