import React from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Wallet, Mail, Lock, User, ArrowRight } from 'lucide-react';
import { OrbitControls } from '@react-three/drei';
import { motion } from 'framer-motion';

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
      <pointsMaterial size={0.06} color="#6366f1" transparent opacity={0.6} sizeAttenuation />
    </points>
  );
}

export default function Signup() {
  const navigate = useNavigate();

  const handleSubmit = (e) => {
    e.preventDefault();
    alert("This is a dummy signup. Redirecting to Login for Richan's access.");
    navigate('/login');
  };

  return (
    <div className="min-h-screen w-full bg-dark-bg flex items-center justify-center font-sans overflow-hidden">
      
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden z-0 pointer-events-none">
         <div className="absolute top-[20%] right-[10%] w-[40%] h-[40%] bg-brand-highlight/20 rounded-full blur-[120px]" />
      </div>

      <div className="w-full max-w-6xl mx-auto flex flex-col lg:flex-row-reverse relative z-10 glass-card border-none rounded-[2.5rem] shadow-2xl overflow-hidden min-h-[700px]">
        
        {/* Right Side: Interaction & Signup Form */}
        <div className="w-full lg:w-5/12 p-8 md:p-14 flex flex-col justify-center relative bg-dark-bg/80 backdrop-blur-xl border-l border-white/5">
          <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}>
            <div className="flex items-center space-x-3 mb-10">
              <div className="w-10 h-10 bg-gradient-to-br from-brand-accent to-brand-highlight rounded-xl flex items-center justify-center shadow-lg shadow-brand-highlight/30">
                <Wallet className="w-5 h-5 text-white" />
              </div>
              <h1 className="text-2xl font-bold text-white tracking-tight">DefiQ</h1>
            </div>

            <h2 className="text-3xl font-black text-white mb-2">Create Auditor Node</h2>
            <p className="text-sm text-gray-400 mb-8">Join the decentralized ledger.</p>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-2">Full Name</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                    <User className="h-5 w-5 text-gray-500" />
                  </div>
                  <input
                    type="text"
                    required
                    className="w-full pl-11 pr-4 py-3.5 bg-white/5 border border-white/10 rounded-xl text-white outline-none focus:border-brand-highlight/50 focus:bg-white/10 transition-all font-medium text-sm"
                    placeholder="Richan Abraham"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-2">Email address</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                    <Mail className="h-5 w-5 text-gray-500" />
                  </div>
                  <input
                    type="email"
                    required
                    className="w-full pl-11 pr-4 py-3.5 bg-white/5 border border-white/10 rounded-xl text-white outline-none focus:border-brand-highlight/50 focus:bg-white/10 transition-all font-medium text-sm"
                    placeholder="richan@mail.com"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-2">Secure Password</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                    <Lock className="h-5 w-5 text-gray-500" />
                  </div>
                  <input
                    type="password"
                    required
                    className="w-full pl-11 pr-4 py-3.5 bg-white/5 border border-white/10 rounded-xl text-white outline-none focus:border-brand-highlight/50 focus:bg-white/10 transition-all font-medium text-sm"
                    placeholder="••••••••"
                  />
                </div>
              </div>

              <div className="pt-4">
                <button
                  type="submit"
                  className="w-full bg-brand-highlight hover:bg-[#059669] hover:-translate-y-0.5 active:translate-y-0 transition-all text-white font-bold py-4 rounded-xl shadow-lg shadow-brand-highlight/20 flex items-center justify-center space-x-2"
                >
                  <span>Register Node</span>
                  <ArrowRight className="w-5 h-5" />
                </button>
              </div>
            </form>

            <div className="mt-8">
              <p className="text-sm text-gray-500">
                Already an auditor?{' '}
                <Link to="/login" className="text-brand-highlight hover:text-white font-semibold transition">
                  Initialize Session
                </Link>
              </p>
            </div>
          </motion.div>
        </div>

        {/* Left Side: Three.js */}
        <div className="w-full lg:w-7/12 relative hidden lg:block bg-gradient-to-tr from-[#020617] to-[#0f172a]">
          <div className="absolute inset-0 w-full h-full">
            <Canvas camera={{ position: [0, 0, 6], fov: 45 }}>
              <ambientLight intensity={0.8} />
              <pointLight position={[10, 10, 10]} intensity={2} color="#10b981" />
              <FluidParticles />
              <OrbitControls enableZoom={false} enablePan={false} autoRotate autoRotateSpeed={0.5} maxPolarAngle={Math.PI / 2} minPolarAngle={Math.PI / 3} />
            </Canvas>
          </div>
        </div>

      </div>
    </div>
  );
}
