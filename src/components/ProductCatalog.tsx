import React, { useMemo, useState } from 'react';
import { Minus, Plus, Search, ShoppingBag } from 'lucide-react';
import type { Category, Product } from '../types/index.ts';
import { SafeImage } from './SafeImage.tsx';

interface ProductCatalogProps {
  products: Product[];
  categories: Category[];
  selectedCategory: string;
  onSelectCategory: (category: string) => void;
  onAddToCart: (product: Product, quantity: number) => void;
  onOrderNow: (product: Product, quantity: number) => void;
  featuredOnly?: boolean;
  onViewAllProducts?: () => void;
}

export const ProductCatalog: React.FC<ProductCatalogProps> = ({
  products,
  categories,
  selectedCategory,
  onSelectCategory,
  onAddToCart,
  onOrderNow,
  featuredOnly = false,
  onViewAllProducts,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [justAddedId, setJustAddedId] = useState<string | null>(null);

  const activeCategories = useMemo(
    () => categories.filter((c) => c.active).sort((a, b) => a.sortOrder - b.sortOrder),
    [categories]
  );

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      if (!p.active) return false;
      if (featuredOnly && !p.featured) return false;
      if (!featuredOnly && selectedCategory !== 'All' && p.category !== selectedCategory) {
        return false;
      }
      if (!featuredOnly && searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          p.name.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [products, featuredOnly, selectedCategory, searchQuery]);

  const getQty = (productId: string) => quantities[productId] ?? 1;

  const setQty = (productId: string, next: number) => {
    setQuantities((prev) => ({
      ...prev,
      [productId]: Math.max(1, Math.min(10000, next)),
    }));
  };

  const handleAdd = (product: Product) => {
    const qty = getQty(product.id);
    onAddToCart(product, qty);
    setJustAddedId(product.id);
    window.setTimeout(() => {
      setJustAddedId((curr) => (curr === product.id ? null : curr));
    }, 1500);
  };

  return (
    <section className="py-16 lg:py-20 bg-white dark:bg-slate-900 border-y border-slate-200 dark:border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold tracking-wide text-blue-600 dark:text-blue-400 mb-2">
              {featuredOnly ? 'Featured Catalog' : 'Product Catalog'}
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white text-balance">
              {featuredOnly ? 'Popular Print & Design Products' : 'Browse Products & Order Online'}
            </h2>
            <p className="mt-2 text-sm sm:text-base text-slate-600 dark:text-slate-300">
              All prices are listed in Ethiopian Birr (ETB). A4 Stickers are 70 ETB per sheet; custom items are priced by specification.
            </p>
          </div>

          {featuredOnly && onViewAllProducts && (
            <button
              type="button"
              onClick={onViewAllProducts}
              className="self-start md:self-auto px-5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
            >
              View Full Catalog
            </button>
          )}
        </div>

        {/* Filter & Search Bar (Full Catalog View) */}
        {!featuredOnly && (
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-8">
            <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl w-fit">
              <button
                type="button"
                onClick={() => onSelectCategory('All')}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  selectedCategory === 'All'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                All Categories
              </button>
              {activeCategories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => onSelectCategory(cat.name)}
                  className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    selectedCategory === cat.name
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {cat.name}
                </button>
              ))}
            </div>

            <div className="relative w-full lg:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search products..."
                aria-label="Search products"
                className="w-full h-10 pl-10 pr-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
          </div>
        )}

        {/* Product Grid */}
        {filteredProducts.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-12 text-center space-y-3">
            <p className="text-base font-semibold text-slate-900 dark:text-white">
              No matching products found
            </p>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Try selecting another category or clearing your search filter.
            </p>
            {!featuredOnly && (
              <button
                type="button"
                onClick={() => {
                  onSelectCategory('All');
                  setSearchQuery('');
                }}
                className="px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 transition-colors"
              >
                Reset Filters
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredProducts.map((product) => {
              const qty = getQty(product.id);
              const isAdded = justAddedId === product.id;

              return (
                <article
                  key={product.id}
                  className="flex flex-col bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden transition-transform duration-200 hover:-translate-y-0.5"
                >
                  <div className="aspect-[4/3] w-full overflow-hidden bg-slate-100 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-800">
                    <SafeImage
                      src={product.imageUrl}
                      alt={product.name}
                      className="w-full h-full object-cover"
                      fallbackLabel={product.name}
                    />
                  </div>

                  <div className="p-6 flex flex-col flex-1 justify-between space-y-5">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                        <span>{product.category}</span>
                        <span>{product.unitLabel || 'per unit'}</span>
                      </div>

                      <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                        {product.name}
                      </h3>

                      <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed line-clamp-3">
                        {product.description}
                      </p>
                    </div>

                    <div className="space-y-4 pt-2 border-t border-slate-200 dark:border-slate-800">
                      <div className="flex items-center justify-between gap-4">
                        <div>
                          {product.priceEtb !== null ? (
                            <p className="font-mono tabular-nums text-lg font-bold text-slate-900 dark:text-white">
                              {product.priceEtb.toLocaleString()} ETB
                            </p>
                          ) : (
                            <p className="text-sm font-semibold text-amber-700 dark:text-amber-400">
                              Custom Quote (Admin Set)
                            </p>
                          )}
                        </div>

                        {/* Quantity Stepper */}
                        <div className="inline-flex items-center border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900">
                          <button
                            type="button"
                            onClick={() => setQty(product.id, qty - 1)}
                            aria-label={`Decrease quantity of ${product.name}`}
                            className="h-9 w-9 inline-flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-l-lg transition-colors"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <input
                            type="number"
                            min={1}
                            max={10000}
                            value={qty}
                            onChange={(e) => setQty(product.id, Number(e.target.value) || 1)}
                            aria-label={`Quantity for ${product.name}`}
                            className="w-12 h-9 text-center font-mono tabular-nums text-xs font-semibold bg-transparent text-slate-900 dark:text-white focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => setQty(product.id, qty + 1)}
                            aria-label={`Increase quantity of ${product.name}`}
                            className="h-9 w-9 inline-flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-r-lg transition-colors"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="flex items-center gap-2.5">
                        <button
                          type="button"
                          onClick={() => handleAdd(product)}
                          className={`flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl border text-xs font-semibold transition-colors whitespace-nowrap ${
                            isAdded
                              ? 'border-emerald-600 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-500'
                              : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800'
                          }`}
                        >
                          <ShoppingBag className="w-3.5 h-3.5" />
                          <span>{isAdded ? 'Added to Cart' : 'Add to Cart'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onOrderNow(product, qty)}
                          className="flex-1 py-2.5 px-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition-colors whitespace-nowrap"
                        >
                          Order Now
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};
