import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../services/firebase';
import { useState, useEffect } from 'react';

export default function Header() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  async function handleLogout() {
    await logout();
    navigate('/');
  }

  const navLinks = [
    { href: '/', label: 'Home' },
    ...(user
      ? [
          { href: '/handovers', label: 'Handovers' },
          { href: '/new', label: 'New Report' },
          { href: '/admin/templates', label: 'Templates' },
        ]
      : [{ href: '/login', label: 'Login' }]),
  ];

  return (
    <header className="bg-primary text-white shadow-md safe-top">
      <div className="container mx-auto flex h-16 items-center justify-between px-4">
        <Link to="/" className="text-xl font-bold">
          Nurse Handover Platform
        </Link>

        {/* Desktop nav */}
        <nav className="hidden items-center gap-4 md:flex">
          {navLinks.map(link => (
            <Link
              key={link.href}
              to={link.href}
              className="rounded-md px-3 py-2 text-sm font-medium hover:bg-white/10 hover:text-gray-200"
            >
              {link.label}
            </Link>
          ))}
          {user && (
            <button
              onClick={handleLogout}
              className="rounded-md bg-red-600 px-3 py-2 text-sm font-medium text-white hover:bg-red-700"
            >
              Sign Out
            </button>
          )}
        </nav>

        {/* Mobile hamburger */}
        <button
          onClick={() => setMenuOpen(true)}
          className="rounded-md p-2 text-white md:hidden"
          aria-label="Open menu"
        >
          <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>
      </div>

      {/* Mobile slide-out panel */}
      <div
        className={`fixed inset-y-0 left-0 z-50 w-64 transform bg-primary text-white shadow-xl transition-transform duration-200 ease-in-out md:hidden ${
          menuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-16 items-center justify-between px-4">
          <span className="text-xl font-bold">Menu</span>
          <button
            onClick={() => setMenuOpen(false)}
            className="rounded-md p-2 text-white hover:bg-white/10"
            aria-label="Close menu"
          >
            <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        <nav className="flex flex-col gap-1 p-4">
          {navLinks.map(link => (
            <Link
              key={link.href}
              to={link.href}
              onClick={() => setMenuOpen(false)}
              className="block rounded-md px-4 py-3 text-sm font-medium hover:bg-white/10"
            >
              {link.label}
            </Link>
          ))}
          {user && (
            <button
              onClick={() => {
                handleLogout();
                setMenuOpen(false);
              }}
              className="mt-2 rounded-md bg-red-600 px-4 py-3 text-sm font-medium text-white hover:bg-red-700"
            >
              Sign Out
            </button>
          )}
        </nav>
      </div>

      {/* Mobile overlay */}
      {menuOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/30 md:hidden"
          onClick={() => setMenuOpen(false)}
        />
      )}
    </header>
  );
}
