import React, { createContext, useContext, useState, useEffect } from 'react';

type ThemeMode = 'light' | 'dark';
type ThemeColor = 'indigo' | 'cyan' | 'rose' | 'emerald' | 'amber' | 'slate' | 'violet';

interface ThemeContextType {
  mode: ThemeMode;
  setMode: (mode: ThemeMode) => void;
  theme: ThemeColor;
  setTheme: (theme: ThemeColor) => void;
  toggleMode: () => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [mode, setMode] = useState<ThemeMode>(() => {
    const saved = localStorage.getItem('luminia-mode');
    return (saved === 'light' ? 'light' : 'dark') as ThemeMode;
  });
  
  const [theme, setTheme] = useState<ThemeColor>(() => {
    const saved = localStorage.getItem('luminia-theme') as ThemeColor;
    return saved || 'indigo';
  });

  useEffect(() => {
    const html = document.documentElement;
    
    if (mode === 'light') {
      html.classList.add('light-mode');
      html.classList.remove('dark-mode');
      
      // Set light mode solid CSS variables
      html.style.setProperty('--bg-primary', '#f8f9fa');
      html.style.setProperty('--bg-secondary', '#ffffff');
      html.style.setProperty('--bg-tertiary', '#f1f3f5');
      html.style.setProperty('--bg-card', '#ffffff');
      html.style.setProperty('--bg-elevated', '#ffffff');
      html.style.setProperty('--text-primary', '#1a1a2e');
      html.style.setProperty('--text-secondary', '#4a4a6a');
      html.style.setProperty('--text-tertiary', '#6c6c8a');
      html.style.setProperty('--border-color', '#e2e8f0');
      html.style.setProperty('--shadow-color', 'rgba(0, 0, 0, 0.08)');
    } else {
      html.classList.add('dark-mode');
      html.classList.remove('light-mode');
      
      // Set dark mode solid CSS variables
      html.style.setProperty('--bg-primary', '#0a0a0f');
      html.style.setProperty('--bg-secondary', '#111118');
      html.style.setProperty('--bg-tertiary', '#1a1a24');
      html.style.setProperty('--bg-card', '#13131c');
      html.style.setProperty('--bg-elevated', '#1c1c28');
      html.style.setProperty('--text-primary', '#ffffff');
      html.style.setProperty('--text-secondary', '#94a3b8');
      html.style.setProperty('--text-tertiary', '#64748b');
      html.style.setProperty('--border-color', 'rgba(255, 255, 255, 0.08)');
      html.style.setProperty('--shadow-color', 'rgba(0, 0, 0, 0.3)');
    }
    
    // Apply accent colors mapping
    const accentColors: Record<ThemeColor, { primary: string; secondary: string }> = {
      indigo: { primary: '#4f46e5', secondary: '#06b6d4' },
      cyan: { primary: '#0891b2', secondary: '#4f46e5' },
      rose: { primary: '#e11d48', secondary: '#fb7185' },
      emerald: { primary: '#059669', secondary: '#34d399' },
      amber: { primary: '#d97706', secondary: '#fbbf24' },
      slate: { primary: '#475569', secondary: '#94a3b8' },
      violet: { primary: '#7c3aed', secondary: '#a78bfa' }
    };
    
    const colors = accentColors[theme];
    html.style.setProperty('--primary-accent', colors.primary);
    html.style.setProperty('--primary-accent-hover', `${colors.primary}cc`);
    html.style.setProperty('--primary-accent-glow', `${colors.primary}40`);
    html.style.setProperty('--secondary-accent', colors.secondary);
    
    // Save state to localStorage using existing keys for backward compatibility
    localStorage.setItem('luminia-mode', mode);
    localStorage.setItem('luminia-theme', theme);
    
  }, [mode, theme]);

  const toggleMode = () => {
    setMode(prev => prev === 'dark' ? 'light' : 'dark');
  };

  return (
    <ThemeContext.Provider value={{ mode, setMode, theme, setTheme, toggleMode }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within ThemeProvider');
  }
  return context;
};
