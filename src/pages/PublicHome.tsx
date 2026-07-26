import { useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { Library, ArrowRight, BookOpen, Bell, Shield, Clock, Search, Bookmark, Users, BarChart3, Sparkles } from 'lucide-react';

export default function PublicHome() {
  const navigate = useNavigate();

  return (
    <div className="relative z-0 min-h-screen bg-bg-dark text-slate-100 font-sans antialiased selection:bg-primary-accent/30 overflow-x-hidden">
      
      {/* ═══════════════════════════════════════════════════
         PAGE-WIDE FIXED AMBIENT BACKGROUND LAYERS
         ═══════════════════════════════════════════════════ */}

      {/* ═══ LAYER 1: Drifting Ambient Blobs (Page-wide) ═══ */}
      <div className="fixed inset-0 z-0 overflow-hidden pointer-events-none">
        {/* Top-left indigo blob */}
        <div
          className="landing-blob landing-blob-1 absolute -top-[10%] -left-[10%] w-[900px] h-[900px] rounded-full opacity-40"
          style={{
            background: 'radial-gradient(circle, #4F46E5 0%, rgba(79, 70, 229, 0.45) 45%, transparent 70%)',
            filter: 'blur(110px)',
          }}
        />
        {/* Bottom-right purple blob */}
        <div
          className="landing-blob landing-blob-2 absolute top-[40%] -right-[15%] w-[850px] h-[850px] rounded-full opacity-35"
          style={{
            background: 'radial-gradient(circle, #8B5CF6 0%, rgba(139, 92, 246, 0.4) 45%, transparent 70%)',
            filter: 'blur(120px)',
          }}
        />
        {/* Mid-page cyan/blue accent blob */}
        <div
          className="landing-blob landing-blob-3 absolute top-[70%] -left-[10%] w-[700px] h-[700px] rounded-full opacity-30"
          style={{
            background: 'radial-gradient(circle, #06B6D4 0%, rgba(6, 182, 212, 0.35) 45%, transparent 70%)',
            filter: 'blur(100px)',
          }}
        />
      </div>

      {/* ═══ LAYER 2: Page-wide Dot-Grid Pattern with Mask ═══ */}
      <div
        className="fixed inset-0 z-0 pointer-events-none"
        style={{
          backgroundImage: 'radial-gradient(rgba(129, 140, 248, 0.5) 1.5px, transparent 1.5px)',
          backgroundSize: '36px 36px',
          opacity: 0.22,
          maskImage: 'radial-gradient(ellipse 90% 90% at 50% 50%, black 50%, transparent 95%)',
          WebkitMaskImage: 'radial-gradient(ellipse 90% 90% at 50% 50%, black 50%, transparent 95%)',
        }}
      />

      {/* ═══ LAYER 3: Page-wide Floating Particles ═══ */}
      <div className="fixed inset-0 z-0 overflow-hidden pointer-events-none">
        {Array.from({ length: 15 }).map((_, i) => {
          const icons = ['📖', '📚', '🔖', '📄', '✦', '◇', '○', '▫', '◆', '✧', '📚', '📖', '🔖', '✦', '◇'];
          const sizes = [14, 16, 18, 20, 14, 16, 12, 18, 14, 16, 18, 14, 16, 12, 15];
          const lefts = [4, 12, 22, 34, 45, 56, 68, 78, 88, 95, 28, 62, 82, 18, 50];
          const delays = [0, 3, 7, 11, 2, 8, 14, 5, 10, 16, 4, 9, 13, 1, 6];
          const durations = [22, 28, 24, 30, 26, 32, 20, 27, 25, 29, 23, 31, 26, 21, 27];
          return (
            <span
              key={i}
              className="landing-particle absolute text-primary-accent/35 font-bold"
              style={{
                left: `${lefts[i]}%`,
                bottom: '-5%',
                fontSize: `${sizes[i]}px`,
                animation: `float-up ${durations[i]}s linear infinite`,
                animationDelay: `${delays[i]}s`,
              }}
            >
              {icons[i]}
            </span>
          );
        })}
      </div>

      {/* ═══ LAYER 4: Page-wide Film Grain Overlay ═══ */}
      <div
        className="landing-grain landing-grain-shift fixed inset-0 z-0 pointer-events-none opacity-[0.06]"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)' opacity='1'/%3E%3C/svg%3E")`,
          backgroundRepeat: 'repeat',
          backgroundSize: '200px 200px',
        }}
      />

      {/* ─── Floating Nav ─── */}
      <nav className="fixed top-0 left-0 right-0 z-50 px-6 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-primary-accent/20 border border-primary-accent/30 flex items-center justify-center shadow-lg shadow-primary-accent/10">
              <Library size={20} className="text-primary-accent" />
            </div>
            <span className="text-sm font-black uppercase tracking-[0.2em] text-white">Luminia</span>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate('/login')}
              className="px-6 py-2.5 text-[10px] font-black uppercase tracking-[0.2em] text-slate-300 hover:text-white transition-colors"
            >
              Login
            </button>
            <button
              onClick={() => navigate('/login')}
              className="px-6 py-2.5 bg-primary-accent text-white text-[10px] font-black uppercase tracking-[0.2em] rounded-xl hover:bg-primary-accent/90 transition-all shadow-lg shadow-primary-accent/20"
            >
              Sign Up
            </button>
          </div>
        </div>
      </nav>

      {/* ─── Hero Section ─── */}
      <section className="relative z-10 min-h-screen flex items-center justify-center px-6 overflow-hidden">

        {/* ═══ LAYER 5: Headline Spotlight / Vignette ═══ */}
        <div
          className="absolute inset-0 z-0 pointer-events-none"
          style={{
            background: 'radial-gradient(ellipse 65% 55% at 50% 45%, rgba(79, 70, 229, 0.35) 0%, rgba(139, 92, 246, 0.15) 45%, transparent 75%)',
          }}
        />

        <div className="relative z-10 max-w-5xl mx-auto text-center">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5 }}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-primary-accent/10 border border-primary-accent/20 mb-10"
          >
            <Sparkles size={14} className="text-primary-accent" />
            <span className="text-[10px] font-black uppercase tracking-[0.3em] text-primary-accent">Library Management System</span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1, duration: 0.6 }}
            className="text-5xl sm:text-7xl md:text-8xl font-black text-white tracking-tighter leading-[0.9] uppercase mb-8"
          >
            Your Library,<br />
            <span className="text-primary-accent">Organized.</span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2, duration: 0.5 }}
            className="text-lg sm:text-xl text-slate-400 max-w-2xl mx-auto mb-12 leading-relaxed font-medium"
          >
            Browse the catalog, reserve and borrow physical titles, track return deadlines,
            and manage fines — all from one streamlined dashboard.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3, duration: 0.5 }}
            className="flex flex-col sm:flex-row items-center justify-center gap-4"
          >
            <button
              onClick={() => navigate('/login')}
              className="group px-10 py-5 bg-primary-accent text-white text-xs font-black uppercase tracking-[0.2em] rounded-2xl hover:bg-primary-accent/90 transition-all shadow-xl shadow-primary-accent/20 flex items-center gap-3"
            >
              Get Started
              <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
            </button>
            <button
              onClick={() => navigate('/catalog')}
              className="group px-10 py-5 bg-white/5 border border-white/10 text-white text-xs font-black uppercase tracking-[0.2em] rounded-2xl hover:bg-white/10 transition-all flex items-center gap-3"
            >
              <Search size={16} />
              Browse Catalog
            </button>
          </motion.div>
        </div>
      </section>

      {/* ─── How It Works ─── */}
      <section className="py-32 px-6 relative">
        <div className="max-w-6xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-20"
          >
            <p className="text-[10px] font-black uppercase tracking-[0.4em] text-primary-accent mb-4">How It Works</p>
            <h2 className="text-4xl sm:text-5xl font-black text-white tracking-tighter uppercase">
              Four Simple Steps
            </h2>
          </motion.div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              { step: '01', icon: <Search size={24} />, title: 'Browse Catalog', desc: 'Search thousands of titles by name, author, ISBN, or genre.' },
              { step: '02', icon: <Bookmark size={24} />, title: 'Reserve or Borrow', desc: 'Place a hold or borrow available copies instantly from catalog.' },
              { step: '03', icon: <BookOpen size={24} />, title: 'Pick Up at Desk', desc: 'Get notified when your book is ready. Collect from library desk.' },
              { step: '04', icon: <Clock size={24} />, title: 'Return on Time', desc: 'Track due dates on your dashboard. Renew or return to avoid fines.' },
            ].map((item, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className="glass-panel rounded-3xl p-8 border border-white/5 hover:border-white/10 transition-all group"
              >
                <div className="flex items-center justify-between mb-6">
                  <div className="w-12 h-12 rounded-xl bg-primary-accent/10 border border-primary-accent/20 flex items-center justify-center text-primary-accent group-hover:bg-primary-accent/20 transition-colors">
                    {item.icon}
                  </div>
                  <span className="text-3xl font-black text-white/5 tracking-tighter">{item.step}</span>
                </div>
                <h3 className="text-sm font-black text-white uppercase tracking-widest mb-3">{item.title}</h3>
                <p className="text-slate-500 text-sm leading-relaxed font-medium">{item.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── Feature Highlights ─── */}
      <section className="py-32 px-6 relative">
        <div className="absolute inset-0 -z-10">
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-secondary-accent/5 rounded-full blur-[120px]"></div>
        </div>

        <div className="max-w-6xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-20"
          >
            <p className="text-[10px] font-black uppercase tracking-[0.4em] text-secondary-accent mb-4">Features</p>
            <h2 className="text-4xl sm:text-5xl font-black text-white tracking-tighter uppercase">
              Built for Modern Libraries
            </h2>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              { icon: <Bell size={22} />, title: 'Real-Time Notifications', desc: 'Instant alerts when reserved books become available or due dates approach.', color: 'text-primary-accent' },
              { icon: <Users size={22} />, title: 'FIFO Reservation Queue', desc: 'Fair automated queue system with priority processing for Pro members.', color: 'text-secondary-accent' },
              { icon: <Shield size={22} />, title: 'Role-Based Access', desc: 'Separate member and admin experiences with secure permission controls.', color: 'text-emerald-400' },
              { icon: <BarChart3 size={22} />, title: 'Admin Console', desc: 'Full book management, return approvals, fine collection, and activity timeline.', color: 'text-amber-400' },
              { icon: <Clock size={22} />, title: 'Due Date Tracking', desc: 'Dashboard shows all active loans sorted by nearest deadline with one-click renewal.', color: 'text-rose-400' },
              { icon: <Sparkles size={22} />, title: 'Lumina Pro', desc: 'Premium tier with priority reservations, zero late fees, and extended loan periods.', color: 'text-violet-400' },
            ].map((feature, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.08 }}
                className="glass-panel rounded-3xl p-8 border border-white/5 hover:border-white/10 hover:bg-white/[0.04] transition-all"
              >
                <div className={`w-12 h-12 rounded-xl bg-white/5 border border-white/5 flex items-center justify-center mb-6 ${feature.color}`}>
                  {feature.icon}
                </div>
                <h3 className="text-sm font-black text-white uppercase tracking-widest mb-3">{feature.title}</h3>
                <p className="text-slate-500 text-sm leading-relaxed font-medium">{feature.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── Stats Bar ─── */}
      <section className="py-20 px-6">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="max-w-5xl mx-auto bg-gradient-to-r from-primary-accent/10 via-secondary-accent/10 to-primary-accent/10 backdrop-blur-3xl rounded-[2.5rem] p-12 sm:p-16 border border-white/5 flex flex-col md:flex-row items-center justify-around gap-10 shadow-2xl relative overflow-hidden"
        >
          <div className="absolute inset-0 bg-primary-accent/5 animate-pulse"></div>
          <div className="text-center relative z-10">
            <p className="text-4xl sm:text-5xl font-black text-white mb-2 tracking-tighter">5,000+</p>
            <p className="text-primary-accent font-black uppercase tracking-[0.3em] text-[9px]">Total Books</p>
          </div>
          <div className="text-center relative z-10">
            <p className="text-4xl sm:text-5xl font-black text-white mb-2 tracking-tighter">1,200+</p>
            <p className="text-secondary-accent font-black uppercase tracking-[0.3em] text-[9px]">Active Members</p>
          </div>
          <div className="text-center relative z-10">
            <p className="text-4xl sm:text-5xl font-black text-white mb-2 tracking-tighter">99.9%</p>
            <p className="text-emerald-400 font-black uppercase tracking-[0.3em] text-[9px]">System Uptime</p>
          </div>
        </motion.div>
      </section>

      {/* ─── Footer ─── */}
      <footer className="py-16 px-6 border-t border-white/5">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-primary-accent/20 border border-primary-accent/30 flex items-center justify-center">
              <Library size={16} className="text-primary-accent" />
            </div>
            <span className="text-xs font-black uppercase tracking-[0.2em] text-slate-500">Luminia Library</span>
          </div>
          <div className="flex items-center gap-8">
            <button onClick={() => navigate('/catalog')} className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-600 hover:text-slate-300 transition-colors">Catalog</button>
            <button onClick={() => navigate('/login')} className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-600 hover:text-slate-300 transition-colors">Login</button>
          </div>
          <p className="text-[10px] font-bold text-slate-700 tracking-wider">
            &copy; {new Date().getFullYear()} Luminia. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}
