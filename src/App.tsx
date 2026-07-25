/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { onAuthStateChanged, User as FirebaseUser } from 'firebase/auth';
import { doc, getDoc, setDoc, onSnapshot } from 'firebase/firestore';
import { auth, db, purgeOldActivityLogs, cleanAuthUrlParams } from './lib/firebase';
import { UserProfile } from './types';
import { Toaster } from 'react-hot-toast';
import { Sidebar } from './components/layout/Sidebar';
import { Header } from './components/layout/Header';
import { MobileNav } from './components/layout/MobileNav';
import { ChatWidget } from './components/ui/ChatWidget';
import { ThemeProvider } from './context/ThemeContext';
import { SettingsProvider } from './context/SettingsContext';
import { NotificationProvider } from './context/NotificationContext';
import { Loader2 } from 'lucide-react';
import { lazy, Suspense } from 'react';

// Lazy load pages for performance
const Home = lazy(() => import('./pages/Home'));
const OPAC = lazy(() => import('./pages/OPAC'));
const UserDashboard = lazy(() => import('./pages/UserDashboard'));
const AdminDashboard = lazy(() => import('./pages/AdminDashboard'));
const AdminBookDetail = lazy(() => import('./pages/AdminBookDetail'));
const BookDetail = lazy(() => import('./pages/BookDetail'));
const LuminaPro = lazy(() => import('./pages/LuminaPro'));
const Login = lazy(() => import('./pages/Login'));
const ActivityTimeline = lazy(() => import('./pages/ActivityTimeline'));
const Settings = lazy(() => import('./pages/Settings'));
const NotificationCenter = lazy(() => import('./pages/NotificationCenter'));

function AppContent({ 
  user, 
  profile, 
  searchQuery, 
  setSearchQuery 
}: { 
  user: FirebaseUser | null; 
  profile: UserProfile | null; 
  searchQuery: string; 
  setSearchQuery: (q: string) => void; 
}) {
  const location = useLocation();
  const isAdmin = profile?.role === 'admin';

  // Render Login page standalone without header/sidebar
  if (location.pathname === '/login') {
    return (
      <Suspense fallback={
        <div className="min-h-screen bg-bg-dark flex flex-col items-center justify-center">
          <Loader2 className="h-10 w-10 text-primary-accent animate-spin" />
        </div>
      }>
        {user ? <Navigate to={(location.state as any)?.from?.pathname || "/"} replace /> : <Login />}
      </Suspense>
    );
  }

  // App Shell
  return (
    <div className="h-screen bg-bg-dark text-slate-100 font-sans antialiased selection:bg-primary-accent/30 overflow-hidden flex">
      <Toaster position="top-center" />
      
      {/* Desktop Sidebar — hidden on mobile */}
      <div className="hidden md:block">
        <Sidebar profile={profile} isAdmin={isAdmin} />
      </div>

      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <Header profile={profile} searchQuery={searchQuery} onSearchChange={setSearchQuery} />
        
        {/* Extra bottom padding on mobile for bottom nav */}
        <main className="flex-1 overflow-y-auto custom-scrollbar relative pb-20 md:pb-0">
          <Suspense fallback={
            <div className="flex flex-col items-center justify-center py-40">
              <div className="relative">
                <div className="absolute inset-0 bg-primary-accent/20 blur-2xl animate-pulse rounded-full"></div>
                <Loader2 className="h-10 w-10 text-primary-accent animate-spin relative z-10" />
              </div>
            </div>
          }>
            <Routes>
              {/* Homepage: Shows Member Command Center when logged in, Public Landing/Catalog when guest */}
              <Route 
                path="/" 
                element={
                  user ? (
                    <Home searchQuery={searchQuery} onSearchChange={setSearchQuery} user={user} profile={profile} />
                  ) : (
                    <OPAC searchQuery={searchQuery} onSearchChange={setSearchQuery} user={user} />
                  )
                } 
              />

              {/* Public Catalog Route */}
              <Route path="/catalog" element={<OPAC searchQuery={searchQuery} onSearchChange={setSearchQuery} user={user} />} />
              <Route path="/book/:id" element={<BookDetail user={user} profile={profile} />} />

              {/* Protected User Routes */}
              <Route 
                path="/dashboard" 
                element={user ? <UserDashboard user={user} profile={profile} /> : <Navigate to="/login" state={{ from: location }} replace />} 
              />
              <Route 
                path="/notifications" 
                element={user ? <NotificationCenter /> : <Navigate to="/login" state={{ from: location }} replace />} 
              />
              <Route 
                path="/pro" 
                element={user ? <LuminaPro user={user} profile={profile} /> : <Navigate to="/login" state={{ from: location }} replace />} 
              />
              <Route 
                path="/settings" 
                element={user ? <Settings /> : <Navigate to="/login" state={{ from: location }} replace />} 
              />

              {/* Protected Admin Routes */}
              <Route 
                path="/admin" 
                element={user ? (isAdmin ? <AdminDashboard user={user} profile={profile} /> : <Navigate to="/" replace />) : <Navigate to="/login" state={{ from: location }} replace />} 
              />
              <Route 
                path="/admin/book/:id" 
                element={user ? (isAdmin ? <AdminBookDetail user={user} profile={profile} /> : <Navigate to="/" replace />) : <Navigate to="/login" state={{ from: location }} replace />} 
              />
              <Route 
                path="/admin/timeline" 
                element={user ? (isAdmin ? <ActivityTimeline user={user} profile={profile} searchQuery={searchQuery} /> : <Navigate to="/" replace />) : <Navigate to="/login" state={{ from: location }} replace />} 
              />

              {/* Login fallback */}
              <Route path="/login" element={user ? <Navigate to="/" replace /> : <Login />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
        </main>
      </div>

      {/* Mobile Bottom Nav */}
      <MobileNav profile={profile} isAdmin={isAdmin} />

      {/* Floating Chat Widget */}
      <ChatWidget />
    </div>
  );
}

export default function App() {
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    cleanAuthUrlParams();

    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (currentUser) {
        try {
          // Verify backend token freshness
          await currentUser.getIdToken(true);
          setUser(currentUser);
        } catch (tokenErr) {
          console.error("Backend session token invalid/expired:", tokenErr);
          await auth.signOut();
          setUser(null);
          setProfile(null);
        }
      } else {
        setUser(null);
        setProfile(null);
        setIsLoading(false);
      }
      cleanAuthUrlParams();
    });

    return () => unsubscribe();
  }, []);

  // Real-time Profile Sync
  useEffect(() => {
    if (!user) {
      setIsLoading(false);
      return;
    }

    const profileRef = doc(db, 'users', user.uid);
    const profileUnsub = onSnapshot(profileRef, async (snap) => {
      if (snap.exists()) {
        const userProfile = snap.data() as UserProfile;
        setProfile(userProfile);
        if (userProfile.role === 'admin') {
          purgeOldActivityLogs();
        }
      } else {
        // Create initial profile if missing
        const newProfile: UserProfile = {
          id: user.uid,
          name: user.displayName || 'Anonymous Member',
          email: user.email || '',
          role: user.email === 'purvik.ankam@gmail.com' ? 'admin' : 'member',
          membershipStatus: 'active',
          firebaseUid: user.uid,
          createdAt: new Date().toISOString()
        };
        await setDoc(profileRef, newProfile);
        setProfile(newProfile);
        if (newProfile.role === 'admin') {
          purgeOldActivityLogs();
        }
      }
      setIsLoading(false);
    }, (err) => {
      console.error("Profile sync error:", err);
      setIsLoading(false);
    });

    return () => profileUnsub();
  }, [user]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-bg-dark flex flex-col items-center justify-center">
        <div className="relative">
          <div className="absolute inset-0 bg-primary-accent/20 blur-xl animate-pulse rounded-full"></div>
          <Loader2 className="h-10 w-10 text-primary-accent animate-spin relative z-10" />
        </div>
        <p className="mt-8 text-slate-500 font-black uppercase tracking-[0.3em] text-[10px] animate-pulse">Loading Library...</p>
      </div>
    );
  }

  return (
    <ThemeProvider>
      <SettingsProvider>
        <NotificationProvider>
          <Router>
            <AppContent 
              user={user} 
              profile={profile} 
              searchQuery={searchQuery} 
              setSearchQuery={setSearchQuery} 
            />
          </Router>
        </NotificationProvider>
      </SettingsProvider>
    </ThemeProvider>
  );
}
