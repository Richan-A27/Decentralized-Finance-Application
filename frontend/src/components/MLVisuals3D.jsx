import React, { useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Text, Float, Line } from '@react-three/drei';
import * as THREE from 'three';

const DataPoints = ({ forecast, prediction, history }) => {
  const groupRef = useRef();

  useFrame((state) => {
    if (groupRef.current) {
      groupRef.current.rotation.y = Math.sin(state.clock.elapsedTime * 0.2) * 0.2;
    }
  });

  const getPoints = () => {
    let points = [];
    let historyPoints = [];
    
    // Find absolute maximum amount to normalize Y-axis seamlessly
    let maxAmount = 1000; // minimum safe ceiling
    if (history) history.forEach(h => { if (Math.abs(h.amount) > maxAmount) maxAmount = Math.abs(h.amount); });
    if (forecast) forecast.forEach(f => { if (Math.abs(f) > maxAmount) maxAmount = Math.abs(f); });
    if (prediction && Math.abs(prediction) > maxAmount) maxAmount = Math.abs(prediction);
    
    // Add small buffer to top
    maxAmount *= 1.2;

    if (history && history.length > 0) {
      const historyLen = history.length;
      // Use fixed spacing so months don't squish regardless of array size
      const step = 2.0;
      
      history.forEach((h, i) => {
         const reverseIdx = historyLen - 1 - i;
         const xPos = -1 - (reverseIdx * step); 
         // Normalize Y between 0 and 3.0 height limit
         const yPos = (h.amount / maxAmount) * 3.0;
         const zPos = 0;
         
         const pt = { position: [xPos, yPos, zPos], color: '#38bdf8', type: h.date, value: `₹${h.amount.toFixed(2)}` };
         points.push(pt);
         historyPoints.push([pt.position[0], pt.position[1], pt.position[2]]);
      });
    } else {
      // Fallback Now point
      points.push({ position: [-1, 0, 0], color: '#38bdf8', type: 'History', value: 'Now' });
      historyPoints.push([-1, 0, 0]);
    }


    if (forecast && forecast.length > 0) {
      // Add ARIMA points starting right after 'Now'
      forecast.forEach((val, i) => {
        const pt = {
          position: [1 + (i * 2), (val / maxAmount) * 3.0, -1 - (i * 0.5)], 
          color: '#10b981', 
          type: `Forecast +${i+1}mo`,
          value: `₹${val.toFixed(2)}`,
        };
        points.push(pt);
      });
    }

    if (prediction !== null && prediction !== undefined) {
      // Add Ridge prediction point
      const pt = {
        position: [1, (prediction / maxAmount) * 3.0 + 1.0, 1], 
        color: '#f59e0b', 
        type: 'Ridge Prediction',
        value: `₹${prediction.toFixed(2)}`,
      };
      points.push(pt);
    }

    return { points, historyPoints };
  };

  const { points, historyPoints } = getPoints();

  return (
    <group ref={groupRef}>
      {historyPoints.length > 1 && (
        <Line 
          points={historyPoints}
          color="#38bdf8"
          lineWidth={3}
          dashed={false}
          opacity={0.5}
          transparent
        />
      )}
      
      {points.map((pt, idx) => (
        <Float key={idx} speed={2} rotationIntensity={0.5} floatIntensity={0.5}>
          <mesh position={pt.position}>
            <sphereGeometry args={[0.3, 32, 32]} />
            <meshStandardMaterial 
              color={pt.color} 
              emissive={pt.color} 
              emissiveIntensity={0.8}
              roughness={0.2}
              metalness={0.8}
            />
          </mesh>
          
          <Text
            position={[pt.position[0], pt.position[1] + 1.0, pt.position[2]]}
            fontSize={0.4}
            color="#ffffff"
            anchorX="center"
            anchorY="middle"
            outlineWidth={0.02}
            outlineColor="#000000"
          >
            {pt.value}
          </Text>
          <Text
            position={[pt.position[0], pt.position[1] - 0.7, pt.position[2]]}
            fontSize={0.2}
            color={pt.color}
            anchorX="center"
            anchorY="middle"
          >
            {pt.type}
          </Text>
        </Float>
      ))}
      

    </group>
  );
};

export default function MLVisuals3D({ forecast = [], prediction = null, history = [] }) {
  return (
    <div className="w-full h-full relative" style={{ minHeight: '400px', background: 'radial-gradient(circle at center, rgba(99, 102, 241, 0.1) 0%, transparent 70%)' }}>
      <Canvas camera={{ position: [0, 4, 15], fov: 45 }}>
        <ambientLight intensity={0.5} />
        <pointLight position={[10, 10, 10]} intensity={2} color="#6366f1" />
        <pointLight position={[-10, 5, -10]} intensity={1} color="#f472b6" />
        
        <DataPoints forecast={forecast} prediction={prediction} history={history} />
        
        <OrbitControls 
          enableZoom={true} 
          enablePan={true}
          mouseButtons={{
            LEFT: THREE.MOUSE.PAN,
            MIDDLE: THREE.MOUSE.DOLLY,
            RIGHT: THREE.MOUSE.ROTATE
          }}
          minPolarAngle={Math.PI / 4}
          maxPolarAngle={Math.PI / 2.2}
        />
      </Canvas>
    </div>
  );
}
