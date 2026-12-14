import React from 'react';
import type { SiteSettings } from '../types/index.ts';

interface WhyChooseUsSectionProps {
  settings: SiteSettings;
}

export const WhyChooseUsSection: React.FC<WhyChooseUsSectionProps> = ({ settings }) => {
  return (
    <section className="py-16 lg:py-20 bg-slate-50 dark:bg-slate-950">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          <div className="lg:col-span-4 space-y-3">
            <p className="text-xs font-semibold tracking-wide text-blue-600 dark:text-blue-400">
              Why Choose Us
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white text-balance">
              Focused on Quality, Clarity, and Reliability
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              Every project is handled from concept to print with straightforward communication and Ethiopian Birr (ETB) ordering.
            </p>
          </div>

          <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-6">
            {settings.whyChooseUs.map((item, idx) => (
              <div
                key={`${item.title}-${idx}`}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-2.5"
              >
                <p className="font-mono text-xs text-slate-400 dark:text-slate-500 tabular-nums">
                  {String(idx + 1).padStart(2, '0')}
                </p>
                <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                  {item.title}
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
