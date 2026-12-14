import React from 'react';
import { ArrowRight } from 'lucide-react';
import { HERO_STUDIO_IMAGE } from '../data/defaults.ts';
import type { SiteSettings } from '../types/index.ts';
import { SafeImage } from './SafeImage.tsx';

interface HeroSectionProps {
  settings: SiteSettings;
  onExploreServices: () => void;
  onOrderNow: () => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({
  settings,
  onExploreServices,
  onOrderNow,
}) => {
  return (
    <section className="relative overflow-hidden border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          {/* Left Copy Column */}
          <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
            <p className="text-sm font-medium text-blue-600 dark:text-blue-400">
              Advertising · Printing · Stickers · Stationery · Graphic Design
            </p>

            <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.5rem] font-bold tracking-tight text-slate-900 dark:text-white leading-[1.08] text-balance">
              {settings.heroHeading || 'Your Ideas, Our Creativity.'}
            </h1>

            <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl">
              {settings.heroIntro}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={onExploreServices}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
              >
                <span>Explore Services</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={onOrderNow}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white hover:bg-slate-50 dark:hover:bg-slate-700 text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
              >
                <span>Order Now</span>
              </button>
            </div>

            <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-500 dark:text-slate-400">
              <span>Serving Individuals, Students, Organizations & Businesses</span>
              <span aria-hidden="true">·</span>
              <span>Pricing in Ethiopian Birr (ETB)</span>
            </div>
          </div>

          {/* Right Studio Media Column */}
          <div className="lg:col-span-6 flex">
            <div className="relative w-full aspect-video lg:aspect-auto lg:min-h-[380px] rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-800">
              <SafeImage
                src={HERO_STUDIO_IMAGE}
                alt="EMOJI ADVERTISING studio showcasing printed banners, A4 stickers, stationery, and design swatches"
                className="w-full h-full object-cover"
                fallbackLabel="EMOJI ADVERTISING Studio"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
