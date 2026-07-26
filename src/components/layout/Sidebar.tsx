import { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { User as FirebaseUser } from 'firebase/auth';
import { 
  Library, LayoutDashboard, Shield, 
  History, Settings, LogOut, Search,
  ChevronLeft, ChevronRight, Home as HomeIcon
} from 'lucide-react';
import { auth } from '../../lib/firebase';
import { UserProfile } from '../../types';
import toast from 'react-hot-toast';

interface SidebarProps {
  user?: FirebaseUser | null;
  profile: UserProfile | null;
  isAdmin: boolean;
}

export function Sidebar({ user, profile, isAdmin }: SidebarProps) {
  const navigate = useNavigate();
  const location = useLocation();

  const [isCollapsed, setIsCollapsed] = useState(() => {
    return localStorage.getItem('luminia_sidebar_collapsed') === 'true';
  });

  const toggleCollapse = () => {
    setIsCollapsed(prev => {
      const nextState = !prev;
      localStorage.setItem('luminia_sidebar_collapsed', String(nextState));
      return nextState;
    });
  };

  const handleLogout = async () => {
    try {
      await auth.signOut();
      navigate('/');
      toast.success('Signed out successfully');
    } catch (err) {
      toast.error('Failed to sign out');
    }
  };

  const navItems = [
    { label: 'Catalog', icon: Search, path: '/catalog' },
    { label: 'My Dashboard', icon: LayoutDashboard, path: '/dashboard', authRequired: true },
    { label: 'Admin Console', icon: Shield, path: '/admin', adminRequired: true },
    { label: 'Activity Timeline', icon: History, path: '/admin/timeline', adminRequired: true },
    { label: 'Settings', icon: Settings, path: '/settings', authRequired: true },
  ];

  const filteredItems = navItems.filter(item => {
    if (item.adminRequired && !isAdmin) return false;
    if (item.authRequired && !user && !profile) return false;
    return true;
  });

  const displayName = profile?.name || user?.displayName || user?.email?.split('@')[0] || 'Member';
  const displayAvatar = profile?.photoURL || user?.photoURL || `https://ui-avatars.com/api/?name=${encodeURIComponent(displayName)}&background=4F46E5&color=fff`;

  return (
    <aside className={`bg-slate-900/50 border-r border-white/5 flex flex-col shadow-2xl relative overflow-hidden backdrop-blur-3xl shrink-0 h-screen sticky top-0 transition-all duration-300 ease-in-out ${
      isCollapsed ? 'w-20 p-4 gap-6' : 'w-80 p-8 gap-10'
    }`}>
      <div className="absolute top-0 right-0 w-64 h-64 bg-primary-accent/10 blur-[100px] rounded-full -mr-32 -mt-32 pointer-events-none" />
      <div className="absolute bottom-0 left-0 w-64 h-64 bg-secondary-accent/10 blur-[100px] rounded-full -ml-32 -mb-32 pointer-events-none" />

      {/* Header & Toggle Button */}
      <div className={`flex items-center z-10 w-full min-w-0 ${isCollapsed ? 'flex-col gap-4' : 'justify-between'}`}>
        <div 
          onClick={() => navigate('/')}
          className="flex items-center gap-3 cursor-pointer group shrink-0 min-w-0"
        >
          <div className="bg-primary-accent p-2.5 rounded-[1rem] shadow-xl shadow-primary-accent/20 shrink-0 group-hover:scale-105 transition-transform">
            <Library className="text-white" size={24} />
          </div>
          {!isCollapsed && (
            <span className="text-2xl font-black text-white tracking-tighter uppercase truncate font-display">
              Luminia
            </span>
          )}
        </div>

        <button
          onClick={toggleCollapse}
          className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition-all shadow-md shrink-0 border border-white/5"
          title={isCollapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
        >
          {isCollapsed ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex flex-col gap-2 z-10">
        {filteredItems.map((item) => {
          const isActive = location.pathname === item.path;
          return (
            <button
              key={item.label}
              onClick={() => navigate(item.path)}
              title={isCollapsed ? item.label : undefined}
              className={`flex items-center transition-all font-black uppercase tracking-widest text-[10px] ${
                isCollapsed 
                  ? 'justify-center p-3.5 rounded-xl' 
                  : 'gap-4 px-5 py-4 rounded-2xl'
              } ${
                isActive 
                  ? 'bg-primary-accent text-white shadow-xl shadow-primary-accent/20 border border-primary-accent/20' 
                  : 'text-slate-500 hover:text-white hover:bg-white/5'
              }`}
            >
              <item.icon size={20} className="shrink-0" />
              {!isCollapsed && <span className="truncate">{item.label}</span>}
            </button>
          );
        })}
      </nav>

      {/* Footer: User Profile & Sign Out */}
      <div className="mt-auto z-10 flex flex-col gap-3">
        {(profile || user) && (
          <div className={`glass-panel border-white/5 rounded-3xl group hover:border-white/10 transition-all shadow-xl ${
            isCollapsed ? 'p-2 flex justify-center' : 'p-4 flex items-center justify-between'
          }`}>
            <div className={`flex items-center min-w-0 ${isCollapsed ? 'justify-center' : 'gap-3.5'}`}>
              <div className="w-10 h-10 rounded-2xl overflow-hidden border border-white/10 shadow-inner shrink-0" title={displayName}>
                <img 
                  src={displayAvatar}
                  alt="Profile" 
                  className="w-full h-full object-cover"
                />
              </div>
              {!isCollapsed && (
                <div className="min-w-0">
                  <p className="text-[10px] font-black text-primary-accent uppercase tracking-widest truncate">
                    {isAdmin ? 'System Master' : 'Member'}
                  </p>
                  <p className="text-xs font-black text-white tracking-tight truncate">{displayName}</p>
                </div>
              )}
            </div>
          </div>
        )}

        {(profile || user) && (
          <button 
            onClick={handleLogout}
            title={isCollapsed ? 'Sign Out' : undefined}
            className={`w-full flex items-center transition-all font-black uppercase tracking-widest text-[10px] text-slate-500 hover:text-rose-400 hover:bg-rose-400/5 group ${
              isCollapsed ? 'justify-center p-3.5 rounded-xl' : 'gap-4 px-5 py-3.5 rounded-2xl'
            }`}
          >
            <LogOut size={18} className="shrink-0 group-hover:translate-x-0.5 transition-transform" />
            {!isCollapsed && <span className="truncate">Sign Out</span>}
          </button>
        )}
      </div>
    </aside>
  );
}
