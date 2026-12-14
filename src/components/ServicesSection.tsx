import React, { useState } from 'react';
import { ArrowRight, X } from 'lucide-react';
import type { ServiceItem } from '../types/index.ts';
import { SafeImage } from './SafeImage.tsx';

interface ServicesSectionProps {
  services: ServiceItem[];
  onOrderService: (service: ServiceItem) => void;
  onBrowseCategory?: (categoryName: string) => void;
  compactHeader?: boolean;
}

export const ServicesSection: React.FC<ServicesSectionProps> = ({
  services,
  onOrderService,
  onBrowseCategory,
  compactHeader = false,
}) => {
  const [selectedService, setSelectedService] = useState<ServiceItem | null>(null);

  return (
    <section className="py-16 lg:py-20 bg-slate-50 dark:bg-slate-950">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mb-10">
          <p className="text-xs font-semibold tracking-wide text-blue-600 dark:text-blue-400 mb-2">
            Our Services
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white text-balance">
            {compactHeader ? 'Core Printing & Creative Services' : 'Everything We Design & Print'}
          </h2>
          <p className="mt-3 text-sm sm:text-base text-slate-600 dark:text-slate-300">
            Five focused service areas built for individuals, students, organizations, and businesses.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {services.map((service, idx) => (
            <article
              key={service.id}
              className="group flex flex-col bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden transition-transform duration-200 hover:-translate-y-0.5"
            >
              <div className="aspect-[4/3] w-full overflow-hidden bg-slate-100 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-800">
                <SafeImage
                  src={service.imageUrl}
                  alt={service.name}
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  fallbackLabel={service.name}
                />
              </div>

              <div className="p-6 flex flex-col flex-1 justify-between space-y-5">
                <div className="space-y-2">
                  <p className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                    {String(idx + 1).padStart(2, '0')} · {service.categoryName}
                  </p>
                  <h3 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                    {service.name}
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {service.shortDescription}
                  </p>
                </div>

                <div className="flex items-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setSelectedService(service)}
                    className="flex-1 py-2.5 px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold transition-colors whitespace-nowrap"
                  >
                    View Details
                  </button>
                  <button
                    type="button"
                    onClick={() => onOrderService(service)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition-colors whitespace-nowrap"
                  >
                    <span>Order Now</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>

      {/* Service Details Modal */}
      {selectedService && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="service-modal-title"
        >
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-xl w-full overflow-hidden shadow-2xl">
            <div className="aspect-[16/9] w-full bg-slate-100 dark:bg-slate-800 relative">
              <SafeImage
                src={selectedService.imageUrl}
                alt={selectedService.name}
                className="w-full h-full object-cover"
                fallbackLabel={selectedService.name}
              />
              <button
                type="button"
                onClick={() => setSelectedService(null)}
                aria-label="Close service details"
                className="absolute top-3 right-3 h-9 w-9 rounded-full bg-slate-900/75 text-white hover:bg-slate-900 inline-flex items-center justify-center transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div>
                <p className="text-xs font-medium text-blue-600 dark:text-blue-400">
                  {selectedService.categoryName}
                </p>
                <h3
                  id="service-modal-title"
                  className="font-display text-2xl font-bold text-slate-900 dark:text-white mt-1"
                >
                  {selectedService.name}
                </h3>
              </div>

              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {selectedService.shortDescription}
              </p>

              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                {selectedService.details}
              </div>

              <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
                {onBrowseCategory && (
                  <button
                    type="button"
                    onClick={() => {
                      const cat = selectedService.categoryName;
                      setSelectedService(null);
                      onBrowseCategory(cat);
                    }}
                    className="py-2.5 px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 text-sm font-medium transition-colors"
                  >
                    Browse Products
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    const svc = selectedService;
                    setSelectedService(null);
                    onOrderService(svc);
                  }}
                  className="inline-flex items-center gap-2 py-2.5 px-5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors"
                >
                  <span>Order {selectedService.name}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
