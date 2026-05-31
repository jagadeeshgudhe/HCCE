import React from 'react';
import { NavLink } from 'react-router-dom';
import { 
  LayoutDashboard, 
  FileText, 
  ShieldAlert, 
  History, 
  Sliders, 
  ShieldCheck,
  X 
} from 'lucide-react';
import useAuth from '../hooks/useAuth';

const Sidebar = ({ isOpen, onClose }) => {
  const { isAdmin } = useAuth();
  const menuItems = [
    { name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
    { name: 'Contracts', path: '/contracts', icon: FileText },
    { name: 'Compliance Dashboard', path: '/compliance', icon: ShieldAlert },
    { name: 'Audit History', path: '/audit-history', icon: History },
    { name: 'Admin Panel', path: '/admin', icon: Sliders, adminOnly: true },
  ];

  const visibleMenuItems = menuItems.filter((item) => !item.adminOnly || isAdmin);

  return (
    <>
      {/* Mobile Sidebar Overlay */}
      {isOpen && (
        <div 
          className="fixed inset-0 z-40 bg-slate-900/10 backdrop-blur-xs lg:hidden"
          onClick={onClose}
        />
      )}

      <aside className={`fixed top-0 bottom-0 left-0 z-40 w-64 border-r border-gray-200 bg-white transition-transform duration-300 lg:translate-x-0 ${
        isOpen ? 'translate-x-0' : '-translate-x-full'
      }`}>
        <div className="flex flex-col h-full">
          {/* Logo Section */}
          <div className="flex items-center justify-between px-6 py-5 border-b border-brand-border">
            <div className="flex items-center space-x-2.5">
              <div className="relative flex items-center justify-center w-8 h-8 rounded-lg bg-blue-50 border border-blue-100">
                <ShieldCheck className="w-5 h-5 text-blue-600" />
                <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 bg-emerald-500 rounded-full border-2 border-white animate-pulse"></span>
              </div>
              <div>
                <span className="text-sm font-bold tracking-wider font-sans text-slate-900 block uppercase">
                  HCCE Core
                </span>
                <span className="text-[10px] text-slate-500 font-sans tracking-widest uppercase block">
                  Secure Auditing
                </span>
              </div>
            </div>
            
            {/* Mobile close button */}
            <button 
              onClick={onClose}
              className="p-1 rounded-md text-gray-500 hover:text-white hover:bg-slate-800 lg:hidden"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Navigation Links */}
          <nav className="flex-1 px-4 py-6 space-y-1.5 overflow-y-auto">
            {visibleMenuItems.map((item) => (
              <NavLink
                key={`${item.path}-${item.name}`}
                to={item.path}
                onClick={onClose}
                className={({ isActive }) => `
                  flex items-center px-4 py-3 rounded-md text-sm font-medium font-sans tracking-wide transition-all duration-200 group border
                  ${isActive 
                    ? 'bg-blue-600 text-white border-blue-600 shadow-sm shadow-blue-600/10' 
                    : 'text-slate-600 border-transparent hover:text-slate-900 hover:bg-slate-100 hover:border-slate-200'
                  }
                `}
              >
                {({ isActive }) => {
                  const Icon = item.icon;
                  return (
                    <>
                      <Icon className={`w-4 h-4 mr-3 transition-colors ${
                        isActive ? 'text-white' : 'text-slate-400 group-hover:text-slate-600'
                      }`} />
                      <span>{item.name}</span>
                    </>
                  );
                }}
              </NavLink>
            ))}
          </nav>

          {/* Sidebar Footer */}
          <div className="px-6 py-4 border-t border-gray-200 bg-slate-50 text-center">
            <div className="text-[10px] font-sans text-slate-500 tracking-wider">
              SYSTEM LEVEL: SECURE
            </div>
            <div className="text-[9px] font-sans text-cyan-600 tracking-widest mt-1 uppercase animate-pulse">
              node-20.17 // active
            </div>
          </div>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
