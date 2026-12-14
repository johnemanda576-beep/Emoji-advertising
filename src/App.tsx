import { useCallback, useEffect, useState } from 'react';
import {
  DEFAULT_CATEGORIES,
  DEFAULT_PRODUCTS,
  DEFAULT_SERVICES,
  DEFAULT_SITE_SETTINGS,
} from './data/defaults.ts';
import { fetchPublicStorefrontData } from './lib/storefrontDb.ts';
import type {
  CartItem,
  Category,
  PageView,
  Product,
  ServiceItem,
  SiteSettings,
} from './types/index.ts';
import { AdminDashboard } from './components/AdminDashboard.tsx';
import { CartDrawer } from './components/CartDrawer.tsx';
import { ContactSection } from './components/ContactSection.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { Footer } from './components/Footer.tsx';
import { HeroSection } from './components/HeroSection.tsx';
import { Navbar } from './components/Navbar.tsx';
import { OrderPage } from './components/OrderPage.tsx';
import { PaymentMethodsSection } from './components/PaymentMethodsSection.tsx';
import { ProductCatalog } from './components/ProductCatalog.tsx';
import { ServicesSection } from './components/ServicesSection.tsx';
import { WhyChooseUsSection } from './components/WhyChooseUsSection.tsx';

function getInitialTheme(): 'light' | 'dark' {
  if (typeof window === 'undefined') return 'light';
  const saved = window.localStorage.getItem('emoji_adv_theme');
  if (saved === 'dark' || saved === 'light') return saved;
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function getInitialCart(): CartItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem('emoji_adv_cart');
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as CartItem[]) : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [activePage, setActivePage] = useState<PageView>('home');
  const [theme, setTheme] = useState<'light' | 'dark'>(getInitialTheme);
  const [cartOpen, setCartOpen] = useState(false);
  const [cartItems, setCartItems] = useState<CartItem[]>(getInitialCart);
  const [selectedCategory, setSelectedCategory] = useState<string>('All');

  const [products, setProducts] = useState<Product[]>(DEFAULT_PRODUCTS);
  const [categories, setCategories] = useState<Category[]>(DEFAULT_CATEGORIES);
  const [services, setServices] = useState<ServiceItem[]>(DEFAULT_SERVICES);
  const [siteSettings, setSiteSettings] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS);
  const [isSeeded, setIsSeeded] = useState<boolean>(false);

  // Sync theme class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    window.localStorage.setItem('emoji_adv_theme', theme);
  }, [theme]);

  // Persist cart in localStorage
  useEffect(() => {
    window.localStorage.setItem('emoji_adv_cart', JSON.stringify(cartItems));
  }, [cartItems]);

  const refreshStorefront = useCallback(async () => {
    try {
      const data = await fetchPublicStorefrontData();
      setProducts(data.products);
      setCategories(data.categories);
      setServices(data.services);
      setSiteSettings(data.siteSettings);
      setIsSeeded(data.isSeeded);
    } catch (error) {
      console.error('Failed to fetch storefront data, using defaults:', error);
    }
  }, []);

  useEffect(() => {
    void refreshStorefront();
  }, [refreshStorefront]);

  const addToCart = (product: Product, quantity: number) => {
    setCartItems((prev) => {
      const existing = prev.find((i) => i.productId === product.id);
      if (existing) {
        return prev.map((i) =>
          i.productId === product.id ? { ...i, quantity: i.quantity + quantity } : i
        );
      }
      return [
        ...prev,
        {
          productId: product.id,
          name: product.name,
          category: product.category,
          quantity,
          unitPriceEtb: product.priceEtb,
          unitLabel: product.unitLabel,
          imageUrl: product.imageUrl,
        },
      ];
    });
  };

  const updateCartQty = (productId: string, quantity: number) => {
    if (quantity < 1) {
      setCartItems((prev) => prev.filter((i) => i.productId !== productId));
      return;
    }
    setCartItems((prev) =>
      prev.map((i) => (i.productId === productId ? { ...i, quantity } : i))
    );
  };

  const removeCartItem = (productId: string) => {
    setCartItems((prev) => prev.filter((i) => i.productId !== productId));
  };

  const handleOrderNowProduct = (product: Product, quantity: number) => {
    addToCart(product, quantity);
    setActivePage('order');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOrderService = (service: ServiceItem) => {
    const matched = products.find(
      (p) => p.active && p.category.toLowerCase() === service.categoryName.toLowerCase()
    );
    if (matched) {
      addToCart(matched, 1);
    } else {
      addToCart(
        {
          id: `svc_${service.id}`,
          name: service.name,
          category: service.categoryName,
          description: service.shortDescription,
          priceEtb: null,
          unitLabel: 'per service',
          imageUrl: service.imageUrl,
          featured: false,
          active: true,
        },
        1
      );
    }
    setActivePage('order');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBrowseCategory = (categoryName: string) => {
    setSelectedCategory(categoryName);
    setActivePage('catalog');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const cartCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <ErrorBoundary>
      <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
        <Navbar
          activePage={activePage}
          onNavigate={setActivePage}
          cartCount={cartCount}
          onOpenCart={() => setCartOpen(true)}
          theme={theme}
          onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
        />

        <main className="flex-1">
          {activePage === 'home' && (
            <>
              <HeroSection
                settings={siteSettings}
                onExploreServices={() => {
                  setActivePage('services');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                onOrderNow={() => {
                  setActivePage('order');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              />
              <ServicesSection
                services={services}
                onOrderService={handleOrderService}
                onBrowseCategory={handleBrowseCategory}
                compactHeader
              />
              <ProductCatalog
                products={products}
                categories={categories}
                selectedCategory={selectedCategory}
                onSelectCategory={setSelectedCategory}
                onAddToCart={addToCart}
                onOrderNow={handleOrderNowProduct}
                featuredOnly
                onViewAllProducts={() => {
                  setSelectedCategory('All');
                  setActivePage('catalog');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              />
              <WhyChooseUsSection settings={siteSettings} />
              <PaymentMethodsSection paymentMethods={siteSettings.paymentMethods} />
              <ContactSection settings={siteSettings} />
            </>
          )}

          {activePage === 'services' && (
            <ServicesSection
              services={services}
              onOrderService={handleOrderService}
              onBrowseCategory={handleBrowseCategory}
            />
          )}

          {activePage === 'catalog' && (
            <ProductCatalog
              products={products}
              categories={categories}
              selectedCategory={selectedCategory}
              onSelectCategory={setSelectedCategory}
              onAddToCart={addToCart}
              onOrderNow={handleOrderNowProduct}
            />
          )}

          {activePage === 'order' && (
            <OrderPage
              products={products}
              services={services}
              settings={siteSettings}
              cartItems={cartItems}
              onUpdateCartQty={updateCartQty}
              onRemoveCartItem={removeCartItem}
              onAddProductToCart={addToCart}
              onClearCart={() => setCartItems([])}
            />
          )}

          {activePage === 'contact' && <ContactSection settings={siteSettings} />}

          {activePage === 'admin' && (
            <AdminDashboard
              products={products}
              categories={categories}
              services={services}
              siteSettings={siteSettings}
              isSeeded={isSeeded}
              onRefreshStorefront={refreshStorefront}
            />
          )}
        </main>

        <Footer onNavigate={setActivePage} />

        <CartDrawer
          open={cartOpen}
          onClose={() => setCartOpen(false)}
          items={cartItems}
          onUpdateQty={updateCartQty}
          onRemoveItem={removeCartItem}
          onProceedToCheckout={() => {
            setActivePage('order');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        />
      </div>
    </ErrorBoundary>
  );
}
