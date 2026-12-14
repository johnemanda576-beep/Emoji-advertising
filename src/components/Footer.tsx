import React from 'react';
import type { PageView } from '../types/index.ts';
import { Logo } from './Logo.tsx';

interface FooterProps {
  onNavigate: (page: PageView) => void;
}

export const Footer: React.FC<FooterProps> = ({ onNavigate }) => {
  const handleNav = (page: PageView) => {
    onNavigate(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <Logo />
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Advertising, Printing, Stickers, Stationery & Graphic Design · Currency: ETB
            </p>
          </div>

          <nav className="flex flex-wrap items-center gap-6 text-xs font-medium text-slate-600 dark:text-slate-300">
            <button type="button" onClick={() => handleNav('home')} className="hover:text-slate-900 dark:hover:text-white">
              Home
            </button>
            <button type="button" onClick={() => handleNav('services')} className="hover:text-slate-900 dark:hover:text-white">
              Services
            </button>
            <button type="button" onClick={() => handleNav('catalog')} className="hover:text-slate-900 dark:hover:text-white">
              Products
            </button>
            <button type="button" onClick={() => handleNav('order')} className="hover:text-slate-900 dark:hover:text-white">
              Order
            </button>
            <button type="button" onClick={() => handleNav('contact')} className="hover:text-slate-900 dark:hover:text-white">
              Contact
            </button>
            <button type="button" onClick={() => handleNav('admin')} className="hover:text-blue-600 dark:hover:text-blue-400">
              Admin Dashboard
            </button>
          </nav>
        </div>

        <div className="mt-8 pt-6 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
          <p>© {new Date().getFullYear()} EMOJI ADVERTISING. All rights reserved.</p>
          <p>Your Ideas, Our Creativity.</p>
        </div>
      </div>
    </footer>
  );
};
