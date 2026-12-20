/**
 * SATVIK – DonationCards3D
 * 5 rotatable 3D cards (Blanket, Jacket, Sweater, Winter Clothes, Supplies)
 * with OrbitControls on desktop, and a responsive CSS card grid on mobile / WebGL fallback.
 */

import { Suspense, useEffect, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { CanvasErrorBoundary } from "@/components/CanvasErrorBoundary";

const ITEMS = [
  { name: "Blanket", color: 0xe8833a, hex: "#E8833A", desc: "Wool & fleece blankets" },
  { name: "Jacket", color: 0x1f3a5f, hex: "#1F3A5F", desc: "Insulated winter jackets" },
  { name: "Sweater", color: 0xf6b26b, hex: "#F6B26B", desc: "Knit & woolen sweaters" },
  { name: "Winter Clothes", color: 0x2e9e6b, hex: "#2E9E6B", desc: "Shawls, caps & layers" },
  { name: "Supplies", color: 0xeaf3fa, hex: "#EAF3FA", desc: "Thermals, socks & kits" },
];

function DonationCard({ item }: { item: (typeof ITEMS)[number] }) {
  return (
    <group>
      <mesh position={[0, 0, -0.02]}>
        <planeGeometry args={[1.4, 1.8]} />
        <meshStandardMaterial color={0x0b1b33} roughness={0.4} metalness={0.1} />
      </mesh>
      <mesh>
        <planeGeometry args={[1.3, 1.7]} />
        <meshStandardMaterial
          color={item.color}
          roughness={0.3}
          metalness={0.15}
          emissive={item.color}
          emissiveIntensity={0.08}
        />
      </mesh>
      <mesh position={[0, 0.35, 0.05]}>
        <sphereGeometry args={[0.24, 16, 16]} />
        <meshStandardMaterial color={0xffffff} roughness={0.25} metalness={0.1} />
      </mesh>
      <mesh position={[0, -0.45, 0.05]}>
        <boxGeometry args={[0.78, 0.03, 0.02]} />
        <meshStandardMaterial color={0xffffff} />
      </mesh>
    </group>
  );
}

export function DonationCardsFallback() {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 p-6 bg-gradient-to-br from-[#0B1B33] to-[#1F3A5F]">
      {ITEMS.map((item) => (
        <div
          key={item.name}
          className="rounded-xl p-5 bg-white/10 backdrop-blur-md border border-white/15 text-center text-white"
        >
          <div
            className="w-10 h-10 rounded-full mx-auto mb-3 border border-white/30 shadow-inner"
            style={{ backgroundColor: item.hex }}
          />
          <p className="font-semibold text-sm">{item.name}</p>
          <p className="text-xs text-slate-300 mt-1">{item.desc}</p>
        </div>
      ))}
    </div>
  );
}

interface DonationCards3DProps {
  className?: string;
}

export function DonationCards3D({ className }: DonationCards3DProps) {
  const [enable3D, setEnable3D] = useState(false);
  const [contextLost, setContextLost] = useState(false);

  useEffect(() => {
    const check = () => {
      const isDesktop = window.innerWidth >= 768;
      let hasWebGL = false;
      try {
        const c = document.createElement("canvas");
        hasWebGL = Boolean(window.WebGLRenderingContext && (c.getContext("webgl2") || c.getContext("webgl")));
      } catch {
        hasWebGL = false;
      }
      setEnable3D(isDesktop && hasWebGL);
    };
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);

  if (!enable3D || contextLost) {
    return <DonationCardsFallback />;
  }

  return (
    <CanvasErrorBoundary fallback={<DonationCardsFallback />}>
      <div className={`relative w-full h-[380px] bg-gradient-to-br from-[#0B1B33] via-[#1F3A5F] to-[#0B1B33] ${className ?? ""}`}>
        <Suspense fallback={<DonationCardsFallback />}>
          <Canvas
            dpr={[1, 1.5]}
            camera={{ position: [0, 0, 7.5], fov: 42 }}
            gl={{ antialias: true, alpha: true }}
            style={{ position: "absolute", inset: 0, zIndex: 0 }}
            onCreated={({ gl }) => {
              gl.domElement.addEventListener(
                "webglcontextlost",
                (e) => {
                  e.preventDefault();
                  setContextLost(true);
                },
                { once: true }
              );
            }}
          >
            <ambientLight intensity={0.65} />
            <directionalLight position={[5, 10, 5]} intensity={1} color={0xffffff} />
            <pointLight position={[-5, 5, -5]} intensity={0.5} color={0xf6b26b} />

            {ITEMS.map((item, i) => (
              <group key={item.name} position={[(i - 2) * 2.0, 0, 0]}>
                <DonationCard item={item} />
              </group>
            ))}

            <OrbitControls
              enableZoom={false}
              enablePan={false}
              autoRotate
              autoRotateSpeed={0.6}
              enableDamping
            />
          </Canvas>
        </Suspense>
        <div className="absolute bottom-3 inset-x-0 flex justify-center gap-3 px-4 flex-wrap pointer-events-none">
          {ITEMS.map((item) => (
            <span
              key={item.name}
              className="text-xs font-medium text-white/90 bg-[#0B1B33]/70 backdrop-blur-sm border border-white/15 px-3 py-1 rounded-full"
            >
              {item.name}
            </span>
          ))}
        </div>
      </div>
    </CanvasErrorBoundary>
  );
}

export default DonationCards3D;
