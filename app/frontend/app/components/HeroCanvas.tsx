"use client";

import { Canvas } from "@react-three/fiber";
import { Float, MeshDistortMaterial, Icosahedron } from "@react-three/drei";

// WebGL hero accent: a slowly drifting, distorted icosahedron in the brand
// accent. Rendered behind the hero copy as a glowing backdrop. Client-only —
// imported with next/dynamic({ ssr: false }) by the page.
function Orb() {
  return (
    <Float speed={1.3} rotationIntensity={1.1} floatIntensity={1.4}>
      <Icosahedron args={[1.45, 16]}>
        <MeshDistortMaterial
          color="#ccff00"
          emissive="#1c2400"
          emissiveIntensity={0.55}
          roughness={0.28}
          metalness={0.5}
          distort={0.38}
          speed={1.5}
        />
      </Icosahedron>
    </Float>
  );
}

export default function HeroCanvas() {
  return (
    <Canvas
      camera={{ position: [0, 0, 4.2], fov: 45 }}
      dpr={[1, 2]}
      gl={{ antialias: true, alpha: true }}
      style={{ position: "absolute", inset: 0 }}
    >
      <ambientLight intensity={0.55} />
      <directionalLight position={[3, 3, 4]} intensity={1.3} />
      <pointLight position={[-4, -2, -2]} intensity={3.2} color="#ccff00" />
      <Orb />
    </Canvas>
  );
}
