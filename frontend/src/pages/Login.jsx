import React, { useRef, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Wallet, Mail, Lock, Phone, ArrowRight, ShieldCheck } from 'lucide-react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { motion } from 'framer-motion';

import { useAuth } from '../contexts/AuthContext';

function FluidParticles() {
  const meshRef = useRef();
  
  const [positions] = useState(() => {
    const coords = [];
    for (let x = -25; x < 25; x += 0.6) {
      for (let z = -25; z < 25; z += 0.6) {
        coords.push(x, 0, z);
      }
    }
    return new Float32Array(coords);
  });

  useFrame((state) => {
    if (!meshRef.current) return;
    const time = state.clock.getElapsedTime() * 0.8;
    const arr = meshRef.current.geometry.attributes.position.array;
    
    let j = 0;
    for (let x = -25; x < 25; x += 0.6) {
      for (let z = -25; z < 25; z += 0.6) {
        // complex noise-like wave
        const y = Math.sin(x * 0.3 + time) * Math.cos(z * 0.2 + time) * 1.5 
                + Math.sin(x * 0.1 - time * 0.5) * 1.0;
        
        arr[j + 1] = y;
        j += 3;
      }
    }
    meshRef.current.geometry.attributes.position.needsUpdate = true;
  });

  return (
    <points ref={meshRef} position={[0, -2, -5]} rotation={[-Math.PI / 8, 0, 0]}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          count={positions.length / 3}
          array={positions}
          itemSize={3}
        />
      </bufferGeometry>
      <pointsMaterial size={0.06} color="#4ade80" transparent opacity={0.6} sizeAttenuation />
    </points>
  );
}

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    setTimeout(() => {
      const result = login(email, password, phone);
      if (result.success) {
        navigate('/');
      } else {
        setError(result.message);
        setLoading(false);
      }
    }, 1200); // UI synthetic delay for immersive feel
  };

  const autofillDemo = () => {
    setEmail('richan@mail.com');
    setPhone('1234567890');
    setPassword('admin123');
  };

  return (
    <div className="min-h-screen w-full bg-dark-bg flex items-center justify-center font-sans overflow-hidden">
      
      {/* Background Graphic elements */}
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden z-0 pointer-events-none">
         <div className="absolute -top-[20%] -left-[10%] w-[50%] h-[50%] bg-brand-accent/20 rounded-full blur-[120px]" />
         <div className="absolute -bottom-[20%] -right-[10%] w-[60%] h-[60%] bg-brand-highlight/10 rounded-full blur-[140px]" />
      </div>

      <div className="w-full max-w-6xl mx-auto flex flex-col lg:flex-row relative z-10 glass-card border-none rounded-[2.5rem] shadow-2xl overflow-hidden min-h-[700px]">
        
        {/* Left Side: Interaction & Login Form */}
        <div className="w-full lg:w-5/12 p-8 md:p-14 flex flex-col justify-center relative bg-dark-bg/80 backdrop-blur-xl border-r border-white/5">
          <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}>
            <div className="flex items-center space-x-3 mb-10">
              <div className="w-10 h-10 bg-gradient-to-br from-brand-accent to-brand-highlight rounded-xl flex items-center justify-center shadow-lg shadow-brand-accent/30">
                <Wallet className="w-5 h-5 text-white" />
              </div>
              <h1 className="text-2xl font-bold text-white tracking-tight">DefiQ</h1>
            </div>

            <h2 className="text-3xl font-black text-white mb-2">Welcome back</h2>
            <p className="text-sm text-gray-400 mb-8">Access your decentralized financial intelligence matrix.</p>
            
            {error && (
              <div className="mb-6 p-4 bg-brand-alert/10 border border-brand-alert/20 rounded-xl text-brand-alert text-sm font-semibold flex items-center space-x-2">
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-2">Email address</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                    <Mail className="h-5 w-5 text-gray-500" />
                  </div>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full pl-11 pr-4 py-3.5 bg-white/5 border border-white/10 rounded-xl text-white outline-none focus:border-brand-accent/50 focus:bg-white/10 transition-all font-medium text-sm"
                    placeholder="richan@mail.com"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-2">Phone Number</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                    <Phone className="h-5 w-5 text-gray-500" />
                  </div>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full pl-11 pr-4 py-3.5 bg-white/5 border border-white/10 rounded-xl text-white outline-none focus:border-brand-accent/50 focus:bg-white/10 transition-all font-medium text-sm"
                    placeholder="Enter associated number"
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between mb-2">
                  <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest">Master Password</label>
                </div>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                    <Lock className="h-5 w-5 text-gray-500" />
                  </div>
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full pl-11 pr-4 py-3.5 bg-white/5 border border-white/10 rounded-xl text-white outline-none focus:border-brand-accent/50 focus:bg-white/10 transition-all font-medium text-sm"
                    placeholder="••••••••"
                  />
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-brand-accent hover:bg-brand-highlight hover:-translate-y-0.5 active:translate-y-0 transition-all text-white font-bold py-4 rounded-xl shadow-lg shadow-brand-accent/20 flex items-center justify-center space-x-2"
                >
                  <span>{loading ? 'Authenticating Engine...' : 'Initialize Session'}</span>
                  {!loading && <ArrowRight className="w-5 h-5" />}
                </button>
              </div>
            </form>

            <div className="mt-8 flex items-center justify-between">
              <p className="text-sm text-gray-500">
                Don't have an account?{' '}
                <Link to="/signup" className="text-brand-accent hover:text-white font-semibold transition">
                  Create auditor node
                </Link>
              </p>
              <button onClick={autofillDemo} className="text-xs text-gray-600 hover:text-gray-400 font-mono tracking-tighter">
                [Fill Demo Creds]
              </button>
            </div>
          </motion.div>
        </div>

        {/* Right Side: Three.js Vistas */}
        <div className="w-full lg:w-7/12 relative hidden lg:block bg-gradient-to-br from-[#0c0c0e] to-[#12121a]">
          <div className="absolute inset-0 w-full h-full">
            <Canvas camera={{ position: [0, 0, 8], fov: 45 }}>
              <ambientLight intensity={0.5} />
              <pointLight position={[10, 10, 10]} intensity={1} color="#6366f1" />
              <FluidParticles />
              <OrbitControls enableZoom={false} enablePan={false} autoRotate autoRotateSpeed={0.5} maxPolarAngle={Math.PI / 2} minPolarAngle={Math.PI / 3} />
            </Canvas>
          </div>
          
          {/* Overlay Content on 3D */}
          <div className="absolute bottom-12 right-12 left-12 p-8 glass-card border border-white/10 rounded-3xl backdrop-blur-md">
             <div className="flex items-center space-x-3 mb-3">
               <ShieldCheck className="w-6 h-6 text-brand-highlight" />
               <h3 className="text-xl font-bold text-white">Immutable Ledger Technology</h3>
             </div>
             <p className="text-sm text-gray-300 leading-relaxed max-w-lg">
               Your financial parameters are securely batched via Merkle trees and permanently etched onto the Ethereum blockchain, guaranteeing auditable compliance.
             </p>
          </div>
        </div>

      </div>
    </div>
  );
}
