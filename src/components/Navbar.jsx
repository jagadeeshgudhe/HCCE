import React, { useState, useRef, useEffect } from 'react';
import { useLocation, Link, useNavigate } from 'react-router-dom';
import { Menu, User, LogOut, ChevronRight, Server, Shield, Bell } from 'lucide-react';
import useAuth from '../hooks/useAuth';

const Navbar = ({ onMenuClick }) => {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);

  // Close dropdown on outside click
  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  // Breadcrumbs generation
  const getBreadcrumbs = () => {
    const pathnames = location.pathname.split('/').filter((x) => x);
    if (pathnames.length === 0) return [{ name: 'HCCE', path: '/' }];

    const breadcrumbs = [{ name: 'Core', path: '/dashboard' }];

    pathnames.forEach((value, index) => {
      const path = `/${pathnames.slice(0, index + 1).join('/')}`;
      if (path === '/dashboard') return;

      const name = value
        .split('-')
        .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
        .join(' ');

      breadcrumbs.push({ name, path });
    });

    return breadcrumbs;
  };

  const breadcrumbs = getBreadcrumbs();

  return (
    <header className="sticky top-0 z-30 h-16 border-b border-gray-200 bg-white flex items-center justify-between px-6 shadow-sm">
      {/* Left section: mobile menu toggle & breadcrumbs */}
      <div className="flex items-center space-x-4">
        <button
          onClick={onMenuClick}
          className="p-1.5 rounded-md text-slate-500 hover:text-slate-900 hover:bg-slate-100 lg:hidden focus:outline-none"
        >
          <Menu className="w-5 h-5" />
        </button>

        {/* Breadcrumb component */}
        <nav className="hidden md:flex items-center space-x-1.5 text-xs font-mono tracking-wider">
          {breadcrumbs.map((crumb, idx) => {
            const isLast = idx === breadcrumbs.length - 1;
            return (
              <React.Fragment key={`${crumb.path}-${crumb.name}`}>
                {idx > 0 && <ChevronRight className="w-3.5 h-3.5 text-gray-600" />}
                {isLast ? (
                  <span className="text-blue-600 uppercase font-semibold">{crumb.name}</span>
                ) : (
                  <Link
                    to={crumb.path}
                    className="text-gray-500 hover:text-gray-300 transition-colors uppercase"
                  >
                    {crumb.name}
                  </Link>
                )}
              </React.Fragment>
            );
          })}
        </nav>
      </div>

      {/* Right section: System Status and User profile */}
      <div className="flex items-center space-x-4">
        {/* System Metric Indicator */}
        <div className="hidden sm:flex items-center space-x-2 px-3 py-1 rounded-full border border-green-100 bg-green-50 text-[11px] font-mono text-green-700">
          <Server className="w-3.5 h-3.5 text-green-700 animate-pulse" />
          <span>API: CONNECTED</span>
        </div>

        <div className="relative flex items-center justify-center p-1.5 rounded-md border border-gray-200 bg-slate-50 text-slate-500 hover:text-slate-900 hover:border-gray-300 cursor-pointer">
          <Bell className="w-4 h-4" />
          <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 bg-cyan-500 rounded-full"></span>
        </div>

        {/* User profile details */}
        <div className="relative" ref={dropdownRef}>
          <button
            onClick={() => setDropdownOpen(!dropdownOpen)}
            className="flex items-center space-x-2.5 px-3 py-1.5 rounded-md border border-gray-200 bg-slate-50 hover:bg-slate-100 transition-all focus:outline-none"
          >
            <div className="w-6 h-6 rounded-full bg-blue-50 border border-blue-100 flex items-center justify-center">
              <User className="w-3.5 h-3.5 text-blue-600" />
            </div>
            <span className="text-xs font-medium text-slate-700 hidden sm:inline-block">
              {user?.username || 'legal_auditor'}
            </span>
          </button>

          {/* Profile Dropdown panel */}
          {dropdownOpen && (
            <div className="absolute right-0 mt-2 w-48 rounded-lg border border-gray-200 bg-white shadow-soft py-1 z-50 overflow-hidden">
              <div className="px-4 py-3 border-b border-gray-100">
                <p className="text-[10px] uppercase font-mono tracking-widest text-slate-500">
                  Signed in as
                </p>
                <p className="text-xs font-semibold text-slate-900 truncate mt-0.5">
                  {user?.username || 'legal_auditor_alpha'}
                </p>
              </div>

              <div className="px-2 py-1.5">
                <Link
                  to="/admin"
                  onClick={() => setDropdownOpen(false)}
                  className="flex w-full items-center px-3 py-2 text-xs text-slate-600 rounded-md hover:bg-slate-50 hover:text-slate-900 transition-colors"
                >
                  <Shield className="w-3.5 h-3.5 mr-2 text-blue-600" />
                  Admin Console
                </Link>
                
                <button
                  onClick={handleLogout}
                  className="flex w-full items-center px-3 py-2 text-xs text-red-600 rounded-md hover:bg-red-50 hover:text-red-700 transition-colors text-left"
                >
                  <LogOut className="w-3.5 h-3.5 mr-2 text-red-600" />
                  Sign Out
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

export default Navbar;
