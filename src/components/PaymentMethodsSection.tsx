import React from 'react';
import { Banknote, Building2, Smartphone } from 'lucide-react';
import type { PaymentMethodConfig } from '../types/index.ts';

interface PaymentMethodsSectionProps {
  paymentMethods: PaymentMethodConfig[];
}

export const PaymentMethodsSection: React.FC<PaymentMethodsSectionProps> = ({
  paymentMethods,
}) => {
  const enabledMethods = paymentMethods.filter((m) => m.enabled);

  const getIcon = (name: string) => {
    if (name.includes('Cash')) return <Banknote className="w-5 h-5 text-blue-600 dark:text-blue-400" />;
    if (name.includes('Bank')) return <Building2 className="w-5 h-5 text-blue-600 dark:text-blue-400" />;
    return <Smartphone className="w-5 h-5 text-blue-600 dark:text-blue-400" />;
  };

  return (
    <section className="py-16 lg:py-20 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mb-10">
          <p className="text-xs font-semibold tracking-wide text-blue-600 dark:text-blue-400 mb-2">
            Payment Options
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white text-balance">
            Supported Payment Methods (ETB)
          </h2>
          <p className="mt-2 text-sm sm:text-base text-slate-600 dark:text-slate-300">
            Select your preferred payment option at checkout. Transfers are verified manually with your order number.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {enabledMethods.map((method) => (
            <div
              key={method.id}
              className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-3"
            >
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl bg-blue-50 dark:bg-blue-950/60 flex items-center justify-center shrink-0">
                  {getIcon(method.name)}
                </div>
                <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                  {method.name}
                </h3>
              </div>

              {(method.accountName || method.accountNumber) ? (
                <div className="text-xs space-y-1 pt-1 font-mono text-slate-700 dark:text-slate-300">
                  {method.accountName && <p>Account: {method.accountName}</p>}
                  {method.accountNumber && <p>Number / ID: {method.accountNumber}</p>}
                </div>
              ) : (
                <p className="text-xs text-slate-500 dark:text-slate-400 italic">
                  Account details configurable by administrator
                </p>
              )}

              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                {method.instructions}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
