'use client';

import { useState, useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';
import {
  Lock,
  LayoutDashboard,
  Users,
  Briefcase,
  FileText,
  DollarSign,
  Layers,
  LogOut,
  ArrowLeft,
  Menu,
  X,
  Globe,
  Film,
  Sun,
  Moon,
  ExternalLink
} from 'lucide-react';
import Logo from '@/components/Logo';

const ADMIN_THEME_KEY = 'dab-admin-theme';

const NAV_ITEMS = [
  { name: 'Overview', href: '/admin', icon: LayoutDashboard },
  { name: 'Leads', href: '/admin/leads', icon: Users },
  { name: 'Clients', href: '/admin/clients', icon: Layers },
  { name: 'Projects', href: '/admin/projects', icon: Briefcase },
  { name: 'Invoices', href: '/admin/invoices', icon: DollarSign },
  { name: 'Documents', href: '/admin/documents', icon: FileText },
  { name: 'Portfolio', href: '/admin/portfolio', icon: Globe },
  { name: 'Reels', href: '/admin/reels', icon: Film },
];

export default function AdminShell({ children }: { children: React.ReactNode }) {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [mounted, setMounted] = useState(false);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    setMounted(true);
    try {
      const authStatus = sessionStorage.getItem('dab_digitals_admin_auth');
      if (authStatus === 'true') {
        setIsAuthenticated(true);
      }
      const savedTheme = localStorage.getItem(ADMIN_THEME_KEY);
      if (savedTheme === 'dark' || savedTheme === 'light') {
        setTheme(savedTheme);
      }
    } catch {
      // Ignore storage access errors
    }
  }, []);

  const toggleTheme = () => {
    const next = theme === 'light' ? 'dark' : 'light';
    setTheme(next);
    try {
      localStorage.setItem(ADMIN_THEME_KEY, next);
    } catch {
      // Ignore storage access errors
    }
  };

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (password === 'pixeladmin') {
      setIsAuthenticated(true);
      setLoginError('');
      try {
        sessionStorage.setItem('dab_digitals_admin_auth', 'true');
      } catch {
        // Ignore storage errors
      }
    } else {
      setLoginError('Incorrect password. Please try again.');
    }
  };

  const handleLogout = () => {
    setIsAuthenticated(false);
    try {
      sessionStorage.removeItem('dab_digitals_admin_auth');
    } catch {
      // Ignore storage errors
    }
    router.push('/');
  };

  const themeClass = `admin-theme ${theme === 'dark' ? 'admin-dark' : ''}`;

  if (!mounted) {
    return (
      <div className="admin-theme min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-7 w-7 border-2 border-[var(--admin-border)] border-t-[var(--admin-accent)]" />
      </div>
    );
  }

  // Clean, calm Login Screen
  if (!isAuthenticated) {
    return (
      <div className={`${themeClass} min-h-screen flex items-center justify-center p-6 relative`}>
        <button
          type="button"
          onClick={toggleTheme}
          aria-label={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
          className="absolute top-5 right-5 inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface)] text-[var(--admin-text-secondary)] hover:text-[var(--admin-text)] text-xs font-medium cursor-pointer transition-colors"
        >
          {theme === 'light' ? <Moon className="h-3.5 w-3.5" /> : <Sun className="h-3.5 w-3.5" />}
          <span>{theme === 'light' ? 'Dark' : 'Light'}</span>
        </button>

        <div className="w-full max-w-sm bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-8 shadow-sm">
          <div className="flex items-center gap-2.5 mb-6">
            <div className="w-9 h-9 rounded-lg bg-[var(--admin-accent)] flex items-center justify-center text-white shrink-0">
              <Lock className="h-4 w-4" />
            </div>
            <div>
              <h1 className="text-base font-bold text-[var(--admin-text)] leading-tight">
                D&B Digitals
              </h1>
              <p className="text-xs text-[var(--admin-text-muted)]">Admin Console</p>
            </div>
          </div>

          <p className="text-sm text-[var(--admin-text-secondary)] mb-5 leading-relaxed">
            Sign in to manage leads, clients, invoices, and portfolio projects.
          </p>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label
                htmlFor="admin-password"
                className="block text-xs font-medium text-[var(--admin-text-secondary)] mb-1.5"
              >
                Password
              </label>
              <input
                id="admin-password"
                type="password"
                required
                autoFocus
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter admin password"
                className="w-full px-3.5 py-2.5 rounded-lg border border-[var(--admin-border-strong)] bg-[var(--admin-surface)] text-[var(--admin-text)] text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/25 focus:border-[var(--admin-accent)] transition-colors"
              />
              {loginError && (
                <p className="text-xs text-red-600 dark:text-red-400 font-medium mt-2">
                  {loginError}
                </p>
              )}
            </div>

            <button
              type="submit"
              className="w-full py-2.5 px-4 rounded-lg bg-[#059669] hover:bg-[#047857] text-white font-semibold text-sm transition-colors cursor-pointer"
            >
              Sign In
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-[var(--admin-border)]">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Back to website
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`${themeClass} min-h-screen flex flex-col md:flex-row`}>
      {/* Mobile Header */}
      <header className="md:hidden sticky top-0 z-40 flex items-center justify-between px-4 py-3 bg-[var(--admin-surface)] border-b border-[var(--admin-border)]">
        <Link href="/admin" className="flex items-center gap-2">
          <Logo size={24} />
          <span className="text-sm font-bold text-[var(--admin-text)]">D&B Digitals</span>
          <span className="text-[11px] font-medium px-1.5 py-0.5 rounded bg-[var(--admin-surface-muted)] text-[var(--admin-text-muted)]">
            Admin
          </span>
        </Link>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
            className="p-2 rounded-lg border border-[var(--admin-border)] text-[var(--admin-text-secondary)] hover:text-[var(--admin-text)] hover:bg-[var(--admin-surface-muted)] cursor-pointer transition-colors"
          >
            {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            aria-label="Toggle navigation menu"
            className="p-2 rounded-lg border border-[var(--admin-border)] text-[var(--admin-text-secondary)] hover:text-[var(--admin-text)] hover:bg-[var(--admin-surface-muted)] cursor-pointer transition-colors"
          >
            {isMobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </header>

      {/* Clean Fixed Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-60 bg-[var(--admin-surface)] border-r border-[var(--admin-border)] flex flex-col justify-between transition-transform duration-200 ease-out md:sticky md:top-0 md:h-screen md:translate-x-0 shrink-0 ${
          isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex flex-col flex-1 overflow-y-auto">
          {/* Brand Header */}
          <div className="px-5 py-5 border-b border-[var(--admin-border)] flex items-center justify-between">
            <Link href="/admin" className="flex items-center gap-2.5">
              <Logo size={28} />
              <span className="text-[15px] font-bold tracking-tight text-[var(--admin-text)]">
                D&B Digitals
              </span>
              <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-[var(--admin-surface-muted)] text-[var(--admin-text-muted)]">
                Admin
              </span>
            </Link>
          </div>

          {/* Navigation */}
          <nav className="flex-1 px-3 py-4 space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.name}
                  href={item.href}
                  onClick={() => setIsMobileMenuOpen(false)}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-[var(--admin-accent-soft)] text-[var(--admin-accent-text)] font-semibold'
                      : 'text-[var(--admin-text-secondary)] hover:text-[var(--admin-text)] hover:bg-[var(--admin-surface-muted)]'
                  }`}
                >
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      isActive ? 'text-[var(--admin-accent)]' : 'text-[var(--admin-text-muted)]'
                    }`}
                  />
                  <span>{item.name}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Bottom Actions */}
        <div className="p-3 border-t border-[var(--admin-border)] space-y-1">
          <button
            type="button"
            onClick={toggleTheme}
            className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm font-medium text-[var(--admin-text-secondary)] hover:text-[var(--admin-text)] hover:bg-[var(--admin-surface-muted)] transition-colors cursor-pointer"
          >
            <span className="flex items-center gap-3">
              {theme === 'light' ? (
                <Moon className="h-4 w-4 text-[var(--admin-text-muted)]" />
              ) : (
                <Sun className="h-4 w-4 text-[var(--admin-text-muted)]" />
              )}
              <span>{theme === 'light' ? 'Dark Mode' : 'Light Mode'}</span>
            </span>
            <span
              className={`w-8 h-4.5 rounded-full relative transition-colors ${
                theme === 'dark' ? 'bg-[var(--admin-accent)]' : 'bg-[var(--admin-border-strong)]'
              }`}
            >
              <span
                className={`absolute top-0.5 w-3.5 h-3.5 rounded-full bg-white shadow-sm transition-transform ${
                  theme === 'dark' ? 'left-4' : 'left-0.5'
                }`}
              />
            </span>
          </button>

          <Link
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm font-medium text-[var(--admin-text-secondary)] hover:text-[var(--admin-text)] hover:bg-[var(--admin-surface-muted)] transition-colors"
          >
            <span className="flex items-center gap-3">
              <Globe className="h-4 w-4 text-[var(--admin-text-muted)]" />
              <span>View Live Site</span>
            </span>
            <ExternalLink className="h-3.5 w-3.5 text-[var(--admin-text-muted)]" />
          </Link>

          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium text-[var(--admin-text-secondary)] hover:text-red-600 hover:bg-red-500/10 transition-colors cursor-pointer"
          >
            <LogOut className="h-4 w-4 text-[var(--admin-text-muted)]" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Mobile Sidebar Backdrop */}
      {isMobileMenuOpen && (
        <div
          className="fixed inset-0 admin-backdrop z-30 md:hidden"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}

      {/* Main Content Area */}
      <main className="flex-1 min-w-0 px-4 py-6 sm:px-6 md:px-10 md:py-8">
        <div className="max-w-7xl mx-auto">{children}</div>
      </main>
    </div>
  );
}
