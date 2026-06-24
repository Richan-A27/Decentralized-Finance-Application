import { BrowserRouter as Router, Routes, Route, Link, useLocation } from 'react-router-dom';
import { LayoutDashboard, Receipt, BarChart3, CalendarDays, Wallet, Bell, Search, User } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

import { Navigate } from 'react-router-dom';

import Home from './pages/Home';
import Transactions from './pages/Transactions';
import Insights from './pages/Insights';
import Bills from './pages/Bills';
import Login from './pages/Login';
import Signup from './pages/Signup';
import { AuthProvider, useAuth } from './contexts/AuthContext';

const NavItem = ({ to, icon: Icon, label }) => {
  const location = useLocation();
  const isActive = location.pathname === to;
  
  return (
    <Link to={to} className="relative group">
      <div className={`flex items-center space-x-3 px-4 py-3 rounded-lg transition-all duration-300 ${
        isActive ? 'bg-brand-accent/20 text-brand-accent' : 'text-gray-400 hover:bg-white/5 hover:text-white'
      }`}>
        <Icon className={`w-5 h-5 ${isActive ? 'text-brand-accent' : 'group-hover:text-brand-accent'}`} />
        <span className="font-medium">{label}</span>
      </div>
      {isActive && (
        <motion.div 
          layoutId="nav-pill"
          className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-6 bg-brand-accent rounded-r-full"
        />
      )}
    </Link>
  );
};


const ProtectedRoute = ({ children }) => {
  const { isAuthenticated } = useAuth();
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  return children;
};

function AppLayout({ children }) {
  const { user, logout } = useAuth();
  
  return (
    <div className="flex h-screen bg-dark-bg text-gray-100 overflow-hidden font-sans">
      {/* Dynamic Sidebar */}
      <aside className="w-64 glass-sidebar flex flex-col p-6 z-20">
        <div className="flex items-center space-x-3 mb-12">
          <div className="w-10 h-10 bg-gradient-to-br from-brand-accent to-brand-highlight rounded-xl flex items-center justify-center shadow-lg shadow-brand-accent/20">
            <Wallet className="w-6 h-6 text-white" />
          </div>
          <h1 className="text-2xl font-bold bg-gradient-to-r from-white to-gray-400 bg-clip-text text-transparent">
            DefiQ
          </h1>
        </div>

        <nav className="flex-1 space-y-2">
          <NavItem to="/" icon={LayoutDashboard} label="Dashboard" />
          <NavItem to="/transactions" icon={Receipt} label="Transactions" />
          <NavItem to="/insights" icon={BarChart3} label="Neural Insights" />
          <NavItem to="/bills" icon={CalendarDays} label="Recurring Bills" />
        </nav>

        <div className="mt-auto p-4 glass-card border-none bg-brand-accent/5 rounded-2xl">
          <p className="text-xs text-brand-accent font-semibold uppercase tracking-wider mb-2">Audit Status</p>
          <div className="flex items-center space-x-2 text-sm text-gray-300">
            <div className="w-2 h-2 bg-brand-highlight rounded-full animate-pulse" />
            <span>Node Active</span>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col relative overflow-hidden">
        {/* Modern Topbar */}
        <header className="h-20 flex items-center justify-between px-8 bg-dark-bg/50 backdrop-blur-sm border-b border-white/5 z-10">
          <div className="flex items-center glass-card bg-white/5 px-4 py-2 w-96">
            <Search className="w-4 h-4 text-gray-500 mr-3" />
            <input 
              type="text" 
              placeholder="Search intelligence..." 
              className="bg-transparent border-none outline-none text-sm w-full text-gray-300"
            />
          </div>
          
          <div className="flex items-center space-x-6">
            <button className="relative p-2 text-gray-400 hover:text-white transition-colors">
              <Bell className="w-5 h-5" />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-brand-alert rounded-full border-2 border-dark-bg" />
            </button>
            <div className="flex items-center space-x-3 border-l border-white/10 pl-6">
              <div className="text-right">
                <p className="text-sm font-semibold text-white">{user?.name || 'Test User'}</p>
                <button onClick={logout} className="text-xs text-brand-alert hover:text-white transition">Sign Out</button>
              </div>
              <div className="w-10 h-10 rounded-full bg-brand-accent/20 flex items-center justify-center border border-brand-accent/30">
                <User className="w-5 h-5 text-brand-accent" />
              </div>
            </div>
          </div>
        </header>

        {/* Dynamic Page Rendering */}
        <div className="flex-1 overflow-y-auto p-8 custom-scrollbar">
          <AnimatePresence mode="wait">
            <motion.div
              key={window.location.pathname}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.3 }}
            >
              {children}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
}

export default function App() {
  return (
    <Router>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />
          <Route path="*" element={
            <ProtectedRoute>
              <AppLayout>
                <Routes>
                  <Route path="/" element={<Home />} />
                  <Route path="/transactions" element={<Transactions />} />
                  <Route path="/insights" element={<Insights />} />
                  <Route path="/bills" element={<Bills />} />
                </Routes>
              </AppLayout>
            </ProtectedRoute>
          } />
        </Routes>
      </AuthProvider>
    </Router>
  );
}
