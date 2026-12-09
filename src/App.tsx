import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Search,
  MessageCircle,
  ArrowRight,
  Rotate3d,
  Check,
  ListChecks,
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
} from 'lucide-react';
import {
  CartItem,
  CatalogProduct,
  ProductCategory,
} from './types/catalog';
import {
  DEFAULT_STUDIO_SETTINGS,
  INITIAL_PRODUCTS,
  PRODUCT_CATEGORIES,
  buildWhatsAppUrl,
  formatWhatsAppDisplay,
} from './data/catalogData';
import { ProductCard } from './components/ProductCard';
import { ProductDetailModal } from './components/ProductDetailModal';
import { CartDrawer } from './components/CartDrawer';

const STORAGE_CART_KEY = 'atelie_natal_3d_cart_v2';

function readStored<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  const products = INITIAL_PRODUCTS;
  const settings = DEFAULT_STUDIO_SETTINGS;
  const [cart, setCart] = useState<CartItem[]>(() =>
    readStored(STORAGE_CART_KEY, [])
  );

  const [selectedCategory, setSelectedCategory] = useState<ProductCategory>('Todos');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeProduct, setActiveProduct] = useState<CatalogProduct | null>(null);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [carouselIndex, setCarouselIndex] = useState(0);
  const [isCarouselPaused, setIsCarouselPaused] = useState(false);
  const touchStartXRef = useRef<number | null>(null);

  useEffect(() => {
    try {
      [
        'atelie_natal_3d_products_v1',
        'atelie_natal_3d_products_v2',
        'atelie_natal_3d_products_v3',
        'atelie_natal_3d_settings_v1',
        'atelie_natal_3d_settings_v2',
        'atelie_natal_3d_settings_v3',
      ].forEach((k) => localStorage.removeItem(k));
    } catch {
      // Ignore storage errors
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_CART_KEY, JSON.stringify(cart));
    } catch {
      // Ignore quota errors
    }
  }, [cart]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 2200);
  };

  const handleAddToCart = (
    product: CatalogProduct,
    quantity = 1,
    note?: string
  ) => {
    setCart((prev) => {
      const existingIndex = prev.findIndex(
        (item) =>
          item.productId === product.id && (item.note || '') === (note || '')
      );
      if (existingIndex >= 0) {
        const next = [...prev];
        next[existingIndex] = {
          ...next[existingIndex],
          quantity: next[existingIndex].quantity + quantity,
        };
        return next;
      }
      return [
        ...prev,
        { productId: product.id, colorId: product.defaultColorId, quantity, note },
      ];
    });
    showToast(`${product.name} adicionado à lista`);
  };

  const handleUpdateQuantity = (index: number, quantity: number) => {
    setCart((prev) => {
      const next = [...prev];
      if (!next[index]) return prev;
      next[index] = { ...next[index], quantity };
      return next;
    });
  };

  const handleRemoveCartItem = (index: number) => {
    setCart((prev) => prev.filter((_, idx) => idx !== index));
  };

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      const matchesCat =
        selectedCategory === 'Todos' || p.category === selectedCategory;
      const matchesSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.dimensions.toLowerCase().includes(q);
      return matchesCat && matchesSearch;
    });
  }, [products, selectedCategory, searchQuery]);

  const totalCartItems = cart.reduce((sum, item) => sum + item.quantity, 0);

  const featuredHighlights = useMemo(() => {
    const tagged = products.filter((p) => p.featured || p.tag);
    if (tagged.length >= 4) return tagged;
    const seen = new Set(tagged.map((p) => p.id));
    const extras = products.filter((p) => !seen.has(p.id)).slice(0, 6 - tagged.length);
    const combined = [...tagged, ...extras];
    return combined.length > 0 ? combined : INITIAL_PRODUCTS.slice(0, 5);
  }, [products]);

  const safeCarouselIndex =
    featuredHighlights.length > 0 ? carouselIndex % featuredHighlights.length : 0;
  const featuredProduct =
    featuredHighlights[safeCarouselIndex] || INITIAL_PRODUCTS[0];

  useEffect(() => {
    if (isCarouselPaused || featuredHighlights.length <= 1) return;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const timer = window.setInterval(() => {
      setCarouselIndex((prev) => (prev + 1) % featuredHighlights.length);
    }, 5000);
    return () => window.clearInterval(timer);
  }, [isCarouselPaused, featuredHighlights.length]);

  const goToPrevSlide = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    setCarouselIndex((prev) =>
      (prev - 1 + featuredHighlights.length) % featuredHighlights.length
    );
  };

  const goToNextSlide = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    setCarouselIndex((prev) => (prev + 1) % featuredHighlights.length);
  };

  const handleCarouselTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    touchStartXRef.current = e.touches[0]?.clientX ?? null;
    setIsCarouselPaused(true);
  };

  const handleCarouselTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    if (touchStartXRef.current !== null && e.changedTouches[0]) {
      const deltaX = e.changedTouches[0].clientX - touchStartXRef.current;
      if (deltaX > 42) {
        setCarouselIndex((prev) =>
          (prev - 1 + featuredHighlights.length) % featuredHighlights.length
        );
      } else if (deltaX < -42) {
        setCarouselIndex((prev) => (prev + 1) % featuredHighlights.length);
      }
    }
    touchStartXRef.current = null;
    setIsCarouselPaused(false);
  };

  const displayPhone = formatWhatsAppDisplay(settings.whatsappNumber);
  const generalWhatsappUrl = buildWhatsAppUrl(
    settings.whatsappNumber,
    `Olá! Vi o catálogo de Natal (${settings.brandName}) e gostaria de fazer uma encomenda.`
  );
  const featuredWhatsappUrl = buildWhatsAppUrl(
    settings.whatsappNumber,
    `Olá! Tenho interesse na peça "${featuredProduct.name}" (${featuredProduct.dimensions}) do catálogo de Natal.`
  );

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9F6] text-[#18181B]">
      {/* Slim Top Notice Bar */}
      <div className="bg-[#1A3A2F] text-[#FAF9F6] text-xs py-2 px-4 text-center">
        <span>{settings.leadTimeBanner}</span>
      </div>

      {/* Top Navigation (Strict 3-Zone Contract; static on mobile so bottom thumb bar stays within 15% cap) */}
      <header className="relative md:sticky md:top-0 z-30 bg-[#FAF9F6]/95 backdrop-blur-sm border-b border-[#E5E3DC]">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 h-14 md:h-16 flex items-center justify-between gap-4 sm:gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <a
            href="#topo"
            className="font-display text-lg sm:text-xl font-medium tracking-tight text-[#18181B] whitespace-nowrap shrink-0"
          >
            {settings.brandName}
          </a>

          {/* Zone 2: Concise Single-Line Nav Links */}
          <nav
            aria-label="Navegação principal"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-[#52525B]"
          >
            <a
              href="#topo"
              className="hover:text-[#18181B] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Destaques
            </a>
            <a
              href="#catalogo"
              className="hover:text-[#18181B] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Catálogo
            </a>
            <a
              href="#encomenda"
              className="hover:text-[#18181B] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Como Pedir
            </a>
            <button
              type="button"
              onClick={() => setIsCartOpen(true)}
              className="hover:text-[#18181B] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums"
            >
              Lista ({totalCartItems})
            </button>
          </nav>

          {/* Zone 3: Single Primary Action — Direct WhatsApp */}
          <div className="flex items-center gap-2 shrink-0">
            <a
              href={generalWhatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="h-10 px-3 sm:px-4 bg-[#1A3A2F] hover:bg-[#132B23] text-[#FAF9F6] text-xs font-semibold rounded-lg inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
            >
              <MessageCircle className="w-4 h-4 shrink-0" />
              <span className="sm:hidden">WhatsApp</span>
              <span className="hidden sm:inline tabular-nums">WhatsApp {displayPhone}</span>
            </a>
          </div>
        </div>
      </header>

      <main id="topo" className="flex-1">
        {/* Hero Split Showcase */}
        <section className="max-w-[1200px] mx-auto px-4 sm:px-6 pt-6 pb-10 sm:pt-10 sm:pb-14 lg:pt-14 lg:pb-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-10 items-stretch">
            {/* Hero Copy */}
            <div className="lg:col-span-5 flex flex-col justify-center">
              <p className="text-xs font-medium text-[#7A232A] tracking-wide mb-2.5 sm:mb-3">
                Edição de Natal · Impressão 3D Autoral
              </p>

              <h1 className="font-display text-[clamp(2rem,6vw,3.35rem)] leading-[1.08] font-medium text-[#18181B] text-balance">
                {settings.heroTitle}
              </h1>

              <p className="text-sm sm:text-base text-[#52525B] leading-relaxed mt-3.5 sm:mt-5 max-w-md">
                {settings.heroSubtitle}
              </p>

              <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5 sm:gap-3 mt-6 sm:mt-8">
                <a
                  href="#catalogo"
                  className="min-h-[44px] h-11 px-5 bg-[#1A3A2F] hover:bg-[#132B23] active:scale-[0.98] text-[#FAF9F6] text-sm font-semibold rounded-xl sm:rounded-lg inline-flex items-center justify-center gap-2 transition-all whitespace-nowrap shrink-0"
                >
                  <span>Explorar Coleção</span>
                  <ArrowRight className="w-4 h-4" />
                </a>
                <a
                  href={generalWhatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[44px] h-11 px-4 border border-[#D9D6CE] hover:border-[#18181B]/40 active:scale-[0.98] text-[#18181B] text-sm font-medium rounded-xl sm:rounded-lg inline-flex items-center justify-center gap-2 transition-all whitespace-nowrap shrink-0"
                >
                  <MessageCircle className="w-4 h-4 text-[#1A3A2F]" />
                  <span className="tabular-nums">{displayPhone}</span>
                </a>
              </div>

              <div className="grid grid-cols-2 gap-4 pt-6 sm:pt-8 mt-6 sm:mt-8 border-t border-[#E5E3DC] text-xs">
                <div>
                  <p className="font-semibold text-[#18181B] tabular-nums">
                    {products.length} peças
                  </p>
                  <p className="text-[#52525B] mt-0.5">Coleção ativa</p>
                </div>
                <div>
                  <p className="font-semibold text-[#18181B]">Direto no WhatsApp</p>
                  <p className="text-[#52525B] mt-0.5 tabular-nums">{displayPhone}</p>
                </div>
              </div>
            </div>

            {/* Hero Highlights Carousel */}
            <div
              className="lg:col-span-7 flex flex-col bg-[#EAEAEA] rounded-2xl overflow-hidden border border-[#E5E3DC]"
              onMouseEnter={() => setIsCarouselPaused(true)}
              onMouseLeave={() => setIsCarouselPaused(false)}
              onFocus={() => setIsCarouselPaused(true)}
              onBlur={() => setIsCarouselPaused(false)}
              onTouchStart={handleCarouselTouchStart}
              onTouchEnd={handleCarouselTouchEnd}
              aria-roledescription="carousel"
              aria-label="Destaques do catálogo de Natal"
            >
              <div className="relative flex-1 min-h-[260px] sm:min-h-[400px] overflow-hidden bg-[#F1F0EC]">
                {/* Sliding Track */}
                <div
                  className="flex h-full transition-transform duration-300 ease-out"
                  style={{
                    transform: `translate3d(-${safeCarouselIndex * 100}%, 0, 0)`,
                  }}
                >
                  {featuredHighlights.map((item) => {
                    const isCover = item.imageFit === 'cover' && Boolean(item.imageUrl);
                    return (
                      <div
                        key={item.id}
                        onClick={() => setActiveProduct(item)}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            setActiveProduct(item);
                          }
                        }}
                        aria-label={`Ver detalhes de ${item.name}`}
                        className="w-full shrink-0 h-full min-h-[260px] sm:min-h-[400px] flex items-center justify-center cursor-pointer group relative"
                      >
                        <img
                          src={item.imageUrl || '/assets/aistudio/bandeja_e067eda8.png'}
                          alt={item.name}
                          referrerPolicy="no-referrer"
                          className={`w-full h-full max-h-[290px] sm:max-h-[410px] transition-transform duration-300 ease-out group-hover:scale-[1.02] ${
                            isCover ? 'object-cover object-center' : 'object-contain p-5 sm:p-6'
                          }`}
                        />
                      </div>
                    );
                  })}
                </div>

                {/* Top Slide Counter & Tag */}
                <div className="absolute top-3 left-3 right-3 flex items-center justify-between pointer-events-none">
                  <span className="text-[11px] font-medium text-[#18181B] bg-[#FAF9F6]/90 backdrop-blur-xs px-2.5 py-1 rounded">
                    {featuredProduct.tag || featuredProduct.category}
                  </span>
                  <span className="text-[11px] font-mono tabular-nums text-[#18181B] bg-[#FAF9F6]/90 backdrop-blur-xs px-2 py-1 rounded">
                    {safeCarouselIndex + 1} / {featuredHighlights.length}
                  </span>
                </div>

                {/* Prev / Next Controls */}
                {featuredHighlights.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={goToPrevSlide}
                      aria-label="Destaque anterior"
                      className="absolute left-2.5 sm:left-3 top-1/2 -translate-y-1/2 w-11 h-11 sm:w-10 sm:h-10 rounded-full bg-[#FAF9F6]/90 hover:bg-white border border-black/10 text-[#18181B] flex items-center justify-center shadow-sm transition-colors cursor-pointer"
                    >
                      <ChevronLeft className="w-5 h-5 sm:w-4 sm:h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={goToNextSlide}
                      aria-label="Próximo destaque"
                      className="absolute right-2.5 sm:right-3 top-1/2 -translate-y-1/2 w-11 h-11 sm:w-10 sm:h-10 rounded-full bg-[#FAF9F6]/90 hover:bg-white border border-black/10 text-[#18181B] flex items-center justify-center shadow-sm transition-colors cursor-pointer"
                    >
                      <ChevronRight className="w-5 h-5 sm:w-4 sm:h-4" />
                    </button>
                  </>
                )}

                {/* Indicator Dots */}
                {featuredHighlights.length > 1 && (
                  <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-1.5 bg-[#FAF9F6]/85 backdrop-blur-xs px-2.5 py-1.5 rounded-full border border-black/8">
                    {featuredHighlights.map((item, idx) => {
                      const active = idx === safeCarouselIndex;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setCarouselIndex(idx);
                          }}
                          aria-label={`Ir para destaque ${idx + 1}: ${item.name}`}
                          aria-current={active ? 'true' : undefined}
                          className={`h-2 rounded-full transition-all cursor-pointer ${
                            active
                              ? 'w-5 bg-[#1A3A2F]'
                              : 'w-2 bg-[#18181B]/25 hover:bg-[#18181B]/45'
                          }`}
                        />
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="p-4 sm:px-5 sm:py-4 bg-[#FAF9F6]/95 border-t border-[#E5E3DC] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-xs text-[#52525B]">
                    <span>{featuredProduct.category}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      {featuredProduct.dimensions}
                    </span>
                  </div>
                  <p className="text-sm sm:text-base font-semibold text-[#18181B] truncate mt-0.5">
                    {featuredProduct.name}
                  </p>
                </div>

                <div className="grid grid-cols-2 sm:flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setActiveProduct(featuredProduct)}
                    className="min-h-[44px] sm:min-h-[36px] sm:h-9 px-3 border border-[#D9D6CE] hover:border-[#18181B]/40 text-[#18181B] text-xs font-medium rounded-xl sm:rounded-lg inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Rotate3d className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
                    <span>Ver detalhes</span>
                  </button>
                  <a
                    href={featuredWhatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[44px] sm:min-h-[36px] sm:h-9 px-3.5 bg-[#7A232A] hover:bg-[#631B21] text-[#FAF9F6] text-xs font-semibold rounded-xl sm:rounded-lg inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
                  >
                    <MessageCircle className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
                    <span>Pedir no WhatsApp</span>
                  </a>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Catalog Grid Section */}
        <section
          id="catalogo"
          className="max-w-[1200px] mx-auto px-4 sm:px-6 py-12 border-t border-[#E5E3DC]"
        >
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-medium text-[#18181B]">
                Catálogo de Natal
              </h2>
              <p className="text-sm text-[#52525B] mt-1">
                Escolha suas peças e fale direto pelo WhatsApp{' '}
                <span className="font-medium text-[#18181B] tabular-nums">
                  {displayPhone}
                </span>{' '}
                ou monte uma lista para enviar tudo junto.
              </p>
            </div>

            <div className="flex items-center gap-2.5 w-full md:w-auto">
              {/* Search Input */}
              <div className="relative flex-1 md:w-72">
                <Search className="w-4 h-4 text-[#71717A] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Buscar peça ou medida..."
                  aria-label="Buscar no catálogo"
                  className="w-full h-11 sm:h-10 pl-9 pr-3 text-base sm:text-sm bg-white border border-[#D9D6CE] rounded-xl sm:rounded-lg focus:outline-none focus:border-[#1A3A2F]"
                />
              </div>

              {totalCartItems > 0 && (
                <button
                  type="button"
                  onClick={() => setIsCartOpen(true)}
                  className="h-11 sm:h-10 px-3.5 bg-[#1A3A2F] hover:bg-[#132B23] text-[#FAF9F6] text-xs font-semibold rounded-xl sm:rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer tabular-nums"
                >
                  <ListChecks className="w-4 h-4" />
                  <span>Lista ({totalCartItems})</span>
                </button>
              )}
            </div>
          </div>

          {/* Interactive Category Tabs */}
          <div
            role="tablist"
            aria-label="Categorias do catálogo"
            className="flex items-center gap-2 overflow-x-auto -mx-4 px-4 sm:mx-0 sm:px-0 pb-2 mb-6 sm:mb-8"
          >
            {PRODUCT_CATEGORIES.map((category) => {
              const active = selectedCategory === category;
              const count =
                category === 'Todos'
                  ? products.length
                  : products.filter((p) => p.category === category).length;
              return (
                <button
                  key={category}
                  role="tab"
                  aria-selected={active}
                  type="button"
                  onClick={() => setSelectedCategory(category)}
                  className={`min-h-[44px] sm:min-h-[36px] sm:h-9 px-3.5 text-xs font-medium rounded-xl sm:rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
                    active
                      ? 'bg-[#1A3A2F] text-[#FAF9F6]'
                      : 'bg-[#EFECE4] text-[#52525B] hover:text-[#18181B]'
                  }`}
                >
                  {category} ({count})
                </button>
              );
            })}
          </div>

          {/* Product Grid */}
          {filteredProducts.length === 0 ? (
            <div className="py-16 text-center border border-dashed border-[#D9D6CE] rounded-2xl">
              <p className="text-base font-medium text-[#18181B]">
                Nenhuma peça encontrada com esse filtro
              </p>
              <p className="text-sm text-[#52525B] mt-1">
                Tente limpar a busca ou selecionar outra categoria.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory('Todos');
                  setSearchQuery('');
                }}
                className="mt-4 h-9 px-4 bg-[#1A3A2F] text-[#FAF9F6] text-xs font-semibold rounded-lg cursor-pointer"
              >
                Mostrar todas as peças
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-7">
              {filteredProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  whatsappNumber={settings.whatsappNumber}
                  onSelect={(p) => setActiveProduct(p)}
                  onQuickAdd={(p) => handleAddToCart(p, 1)}
                />
              ))}
            </div>
          )}
        </section>

        {/* How Orders & Direct WhatsApp Contact Work */}
        <section
          id="encomenda"
          className="max-w-[1200px] mx-auto px-4 sm:px-6 py-14 border-t border-[#E5E3DC]"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-5">
              <h2 className="font-display text-2xl sm:text-3xl font-medium text-[#18181B] text-balance">
                Encomendas diretas pelo WhatsApp
              </h2>
              <p className="text-sm text-[#52525B] leading-relaxed mt-3">
                Cada peça é produzida em impressão 3D com PLA biodegradável derivado de fontes vegetais. Clique em qualquer produto para iniciar a conversa já com o nome da peça ou monte sua lista e envie tudo de uma vez.
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <a
                  href={generalWhatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[44px] h-11 px-5 bg-[#1A3A2F] hover:bg-[#132B23] text-[#FAF9F6] text-sm font-semibold rounded-xl sm:rounded-lg inline-flex items-center gap-2 transition-colors whitespace-nowrap"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span className="tabular-nums">Chamar no {displayPhone}</span>
                </a>
              </div>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-6 pt-2">
              <div className="p-5 bg-white border border-[#E5E3DC] rounded-xl">
                <p className="text-xs font-mono text-[#7A232A] mb-2">01</p>
                <h3 className="text-sm font-semibold text-[#18181B]">
                  Escolha as peças
                </h3>
                <p className="text-xs text-[#52525B] mt-1.5 leading-relaxed">
                  Explore os modelos no catálogo e confira as medidas ideais para sua mesa ou árvore.
                </p>
              </div>
              <div className="p-5 bg-white border border-[#E5E3DC] rounded-xl">
                <p className="text-xs font-mono text-[#7A232A] mb-2">02</p>
                <h3 className="text-sm font-semibold text-[#18181B]">
                  Chame no WhatsApp
                </h3>
                <p className="text-xs text-[#52525B] mt-1.5 leading-relaxed">
                  Envie sua peça ou lista completa direto para {displayPhone} para combinar valores e prazos.
                </p>
              </div>
              <div className="p-5 bg-white border border-[#E5E3DC] rounded-xl">
                <p className="text-xs font-mono text-[#7A232A] mb-2">03</p>
                <h3 className="text-sm font-semibold text-[#18181B]">
                  Produção artesanal
                </h3>
                <p className="text-xs text-[#52525B] mt-1.5 leading-relaxed">
                  Limpeza com pano úmido e sabão neutro. Evitar água quente acima de 55 °C e chama direta.
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-[#E5E3DC] bg-white pb-16 md:pb-0">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#52525B]">
          <div>
            <span className="font-semibold text-[#18181B]">{settings.brandName}</span>
            <span className="mx-2" aria-hidden="true">
              ·
            </span>
            <span>{settings.cityTag}</span>
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <a
              href={generalWhatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-[#1A3A2F] hover:underline underline-offset-4 tabular-nums"
            >
              WhatsApp {displayPhone}
            </a>
            <button
              type="button"
              onClick={() => setIsCartOpen(true)}
              className="hover:text-[#18181B] underline underline-offset-4 cursor-pointer tabular-nums"
            >
              Ver Lista ({totalCartItems})
            </button>
          </div>
        </div>
      </footer>

      {/* Mobile Fixed Thumb-Zone Bottom Bar (<= 15% mobile viewport cap) */}
      <nav
        aria-label="Atalhos no celular"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#FAF9F6]/95 backdrop-blur-md border-t border-[#E5E3DC] pb-[env(safe-area-inset-bottom)]"
      >
        <div className="grid grid-cols-3 h-14 items-center">
          <a
            href="#catalogo"
            className="h-full flex flex-col items-center justify-center text-[#52525B] active:text-[#1A3A2F] transition-colors"
          >
            <LayoutGrid className="w-5 h-5" />
            <span className="text-[11px] font-medium tracking-tight mt-0.5">Catálogo</span>
          </a>

          <button
            type="button"
            onClick={() => setIsCartOpen(true)}
            className="h-full flex flex-col items-center justify-center text-[#52525B] active:text-[#1A3A2F] transition-colors cursor-pointer"
          >
            <ListChecks className="w-5 h-5" />
            <span className="text-[11px] font-medium tracking-tight mt-0.5 tabular-nums">
              Lista ({totalCartItems})
            </span>
          </button>

          <a
            href={generalWhatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="h-full flex flex-col items-center justify-center text-[#1A3A2F] font-semibold"
          >
            <MessageCircle className="w-5 h-5" />
            <span className="text-[11px] tracking-tight mt-0.5">WhatsApp</span>
          </a>
        </div>
      </nav>

      {/* Toast Feedback */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 md:bottom-5 left-4 right-4 sm:left-auto sm:right-5 z-40 px-4 py-3 sm:py-2.5 bg-[#18181B] text-[#FAF9F6] text-xs font-medium rounded-xl sm:rounded-lg shadow-lg inline-flex items-center justify-center sm:justify-start gap-2"
        >
          <Check className="w-3.5 h-3.5 text-[#CBBFA4]" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Modals & Drawers */}
      <ProductDetailModal
        product={activeProduct}
        whatsappNumber={settings.whatsappNumber}
        onClose={() => setActiveProduct(null)}
        onAddToCart={handleAddToCart}
      />

      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        items={cart}
        products={products}
        settings={settings}
        onUpdateQuantity={handleUpdateQuantity}
        onRemoveItem={handleRemoveCartItem}
        onClearCart={() => setCart([])}
      />
    </div>
  );
}
