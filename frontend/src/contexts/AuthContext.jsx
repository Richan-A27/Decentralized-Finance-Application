import React, { createContext, useContext, useState, useEffect } from 'react';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [user, setUser] = useState(null);

  useEffect(() => {
    // Check local storage for persistent auth
    const storedAuth = localStorage.getItem('defiq_auth');
    if (storedAuth) {
      setIsAuthenticated(true);
      setUser(JSON.parse(storedAuth));
    }
  }, []);

  const login = (email, password, phone = '') => {
    // Hardcoded logic for richan@mail.com
    if (email === 'richan@mail.com' && password === 'admin123') {
      setIsAuthenticated(true);
      const userData = { email, name: 'Richan Abraham', phone };
      setUser(userData);
      localStorage.setItem('defiq_auth', JSON.stringify(userData));
      return { success: true };
    }
    return { success: false, message: 'Invalid credentials. Please contact administration.' };
  };

  const logout = () => {
    setIsAuthenticated(false);
    setUser(null);
    localStorage.removeItem('defiq_auth');
  };

  return (
    <AuthContext.Provider value={{ isAuthenticated, user, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
