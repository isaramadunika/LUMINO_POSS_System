"use client";

import { useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Float, MeshDistortMaterial, RoundedBox, Environment } from "@react-three/drei";
import type * as THREE from "three";

function PosCrystalCore() {
  const groupRef = useRef<THREE.Group>(null);
  const ringRef = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    const t = state.clock.getElapsedTime();
    if (groupRef.current) {
      groupRef.current.rotation.y = t * 0.25;
      groupRef.current.rotation.x = Math.sin(t * 0.35) * 0.12;
    }
    if (ringRef.current) {
      ringRef.current.rotation.z = -t * 0.4;
    }
  });

  return (
    <group ref={groupRef}>
      <Float speed={2} rotationIntensity={0.4} floatIntensity={0.8}>
        <RoundedBox args={[1.9, 1.25, 0.16]} radius={0.12} smoothness={4}>
          <meshStandardMaterial
            color="#312e81"
            metalness={0.75}
            roughness={0.18}
            emissive="#4f46e5"
            emissiveIntensity={0.35}
          />
        </RoundedBox>

        {/* Illuminated terminal screen bar */}
        <RoundedBox args={[1.55, 0.72, 0.05]} radius={0.05} position={[0, 0.1, 0.1]}>
          <meshStandardMaterial
            color="#0f172a"
            metalness={0.4}
            roughness={0.2}
            emissive="#06b6d4"
            emissiveIntensity={0.45}
          />
        </RoundedBox>

        {/* Floating accent barcode scanner beam sphere */}
        <mesh position={[1.35, 0.7, 0.35]}>
          <icosahedronGeometry args={[0.34, 2]} />
          <MeshDistortMaterial
            color="#22d3ee"
            emissive="#0891b2"
            emissiveIntensity={0.6}
            roughness={0.15}
            metalness={0.7}
            distort={0.25}
            speed={2.2}
          />
        </mesh>

        {/* Floating violet glass cube */}
        <RoundedBox
          args={[0.46, 0.46, 0.46]}
          radius={0.08}
          position={[-1.35, -0.55, 0.45]}
          rotation={[0.5, 0.6, 0.2]}
        >
          <meshStandardMaterial
            color="#818cf8"
            metalness={0.8}
            roughness={0.12}
            emissive="#6366f1"
            emissiveIntensity={0.4}
          />
        </RoundedBox>
      </Float>

      {/* Orbital ring */}
      <mesh ref={ringRef} rotation={[Math.PI / 2.6, 0.2, 0]}>
        <torusGeometry args={[1.85, 0.025, 16, 100]} />
        <meshStandardMaterial
          color="#38bdf8"
          emissive="#38bdf8"
          emissiveIntensity={0.8}
          metalness={0.9}
          roughness={0.1}
        />
      </mesh>
    </group>
  );
}

export function Hero3DCanvas() {
  return (
    <div className="relative h-[320px] w-full sm:h-[380px] lg:h-[420px]">
      <Canvas
        dpr={[1, 1.5]}
        camera={{ position: [0, 0.2, 4.4], fov: 42 }}
        gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      >
        <ambientLight intensity={0.6} />
        <directionalLight position={[5, 5, 5]} intensity={1.4} color="#e0e7ff" />
        <pointLight position={[-4, -3, 2]} intensity={1.2} color="#22d3ee" />
        <PosCrystalCore />
        <Environment preset="city" />
      </Canvas>
    </div>
  );
}
