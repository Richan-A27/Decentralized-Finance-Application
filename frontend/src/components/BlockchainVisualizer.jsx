import React, { useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Sphere, MeshDistortMaterial } from '@react-three/drei';

function AnimatedSphere({ color }) {
  const meshRef = useRef();
  
  useFrame((state) => {
    meshRef.current.rotation.y = state.clock.getElapsedTime() * 0.2;
    meshRef.current.position.y = Math.sin(state.clock.getElapsedTime()) * 0.1;
  });

  return (
    <mesh ref={meshRef}>
      <Sphere visible args={[1, 100, 200]} scale={1.5}>
        <MeshDistortMaterial 
          color={color} 
          attach="material" 
          distort={0.4} 
          speed={2} 
          roughness={0.2}
          metalness={0.8}
          wireframe
        />
      </Sphere>
      <ambientLight intensity={0.5} />
      <directionalLight position={[2, 2, 2]} intensity={1} color="#4f46e5" />
    </mesh>
  );
}

export default function BlockchainVisualizer({ status = 'synced' }) {
  const isPending = status === 'pending';
  const color = isPending ? '#ef4444' : '#38bdf8';
  return (
    <div className="w-full h-[200px] sm:h-[300px] relative glass-panel overflow-hidden rounded-xl flex items-center justify-center">
      <div className="absolute inset-x-0 top-4 text-center z-10 pointer-events-none">
        <h3 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-brandHighlight to-brandAccent">
          Sepolia Neural Node
        </h3>
        <p className="text-xs text-gray-400">Ledger verification active</p>
      </div>
      <Canvas camera={{ position: [0, 0, 4], fov: 50 }}>
        <AnimatedSphere color={color} />
        <OrbitControls enableZoom={false} autoRotate autoRotateSpeed={1} />
      </Canvas>
    </div>
  );
}
