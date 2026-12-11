import { BookOpen, Dumbbell, Gamepad2, Grid2X2, House, Laptop, List, Shirt, Smartphone, Sparkles } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { getCategories, getProducts } from '../api/catalog.js';
import { CatalogImage, ProductGrid } from '../components/CatalogCards.jsx';
import { EmptyState, ErrorState, ProductSkeletons } from '../components/States.jsx';
import { useResource } from '../hooks.js';
import { deployment } from '../config/runtime.js';
import { imageUrl } from '../api/http.js';

function categoryIcon(name = '') {
  const value = name.toLowerCase();
  if (/phone|electronic|computer|device|tech/.test(value)) return Smartphone;
  if (/fashion|cloth|wear|apparel/.test(value)) return Shirt;
  if (/home|living|house/.test(value)) return House;
  if (/beauty|health|care/.test(value)) return Sparkles;
  if (/sport|outdoor|fitness/.test(value)) return Dumbbell;
  if (/game|toy/.test(value)) return Gamepad2;
  if (/book|stationery/.test(value)) return BookOpen;
  return Laptop;
}

export default function ProductsPage() {
  const [params, setParams] = useSearchParams();
  const preview = deployment.buildEnv !== 'production';
  const search = params.get('q') || '';
  const category = params.get('category') || '';
  const [stockOnly, setStockOnly] = useState(!preview && params.get('inStock') === 'true');
  const [viewMode, setViewMode] = useState('grid');
  const [sortOrder, setSortOrder] = useState('default');

  useEffect(() => setStockOnly(!preview && params.get('inStock') === 'true'), [params, preview]);

  useEffect(() => {
    const hero = document.querySelector('.catalog-hero');
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches ?? false;
    if (!hero || reducedMotion) return undefined;
    let frame = 0;
    const update = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        const rect = hero.getBoundingClientRect();
        const progress = Math.max(0, Math.min(1, -rect.top / Math.max(rect.height, 1)));
        hero.style.setProperty('--catalog-scroll-progress', progress.toFixed(3));
      });
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update, { passive: true });
    return () => {
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
      if (frame) window.cancelAnimationFrame(frame);
      hero.style.removeProperty('--catalog-scroll-progress');
    };
  }, []);


  const categories = useResource((signal) => getCategories({ signal }), 'catalog-categories', 'categories');
  const resource = useResource((signal) => getProducts({ search, category, inStock: stockOnly ? 'true' : '' }, { signal }), `${search}|${category}|${stockOnly}`, 'products');
  const products = resource.value || [];
  const matchingProducts = products;
  const orderedProducts = [...matchingProducts].sort((first, second) => {
    if (sortOrder === 'name-asc') return String(first.name || '').localeCompare(String(second.name || ''));
    if (sortOrder === 'name-desc') return String(second.name || '').localeCompare(String(first.name || ''));
    return 0;
  });
  const heroProduct = products.find((item) => !/\b(staging|test|demo|sample)\b/i.test(item.name || '') && /phone|iphone|galaxy|smartphone/i.test(item.name || '') && item.images?.some((image) => image?.url));
  const heroImage = heroProduct && [...heroProduct.images].sort((a, b) => Number(a.image) - Number(b.image))[0]?.url;

  function changeCategory(value) {
    const next = new URLSearchParams(params);
    if (value) next.set('category', value); else next.delete('category');
    setParams(next, { replace: true });
  }

  const activeCategory = (categories.value || []).find((item) => (item._id || item.id) === category);
  return <div className="catalog-page">
    <header className="catalog-hero">
      <div className="catalog-hero-art" aria-hidden="true">
        <img className="catalog-hero-artwork" src="/shop-floating-phone-hero.webp" alt="" loading="eager" fetchPriority="high" decoding="async" />
      </div>
      <div className="catalog-hero-copy">
        <nav className="catalog-breadcrumb" aria-label="Breadcrumb"><Link to="/">Home</Link><span aria-hidden="true">›</span><span>{activeCategory?.name || 'Shop'}</span></nav>
        <h1>{activeCategory?.name || 'Shop'}</h1>
        <p>Discover premium products, handpicked for you.</p>
      </div>
    </header>
    <div className="catalog-content">
      <aside className="catalog-sidebar" aria-label="Product categories">
        <h2><Grid2X2 size={19} aria-hidden="true" /> Categories</h2>
        <div className="catalog-category-list" role="group" aria-label="Filter by category">
          <button type="button" className={category ? '' : 'is-active'} aria-pressed={!category} onClick={() => changeCategory('')}><Grid2X2 size={19} aria-hidden="true" /><span>All products</span></button>
          {(categories.value || []).map((item) => { const value = item._id || item.id; const Icon = categoryIcon(item.name); return <button type="button" key={value} className={category === value ? 'is-active' : ''} aria-pressed={category === value} onClick={() => changeCategory(value)}><Icon size={20} aria-hidden="true" /><span>{item.name}</span></button>; })}
        </div>
        <Link className="catalog-sidebar-callout" to={heroProduct ? `/products/${encodeURIComponent(heroProduct._id || heroProduct.id)}` : '/products'} aria-label={heroProduct ? `View ${heroProduct.name}` : 'Browse the catalog'}>
          <span className="catalog-callout-copy"><small>FROM THE CATALOG</small><strong>{heroProduct?.name || 'Browse the catalog'}</strong><span>{heroProduct ? 'View product details' : 'Explore available products'}</span></span>
          <span className="catalog-sidebar-callout-art" aria-hidden="true">{heroImage ? <CatalogImage src={imageUrl(heroImage)} alt="" loading="lazy" decoding="async" fallback={<span className="catalog-sidebar-callout-orbit" />} /> : <span className="catalog-sidebar-callout-orbit" />}</span>
          <span className="catalog-callout-arrow" aria-hidden="true">↗</span>
        </Link>
      </aside>
      <section className="catalog-main" aria-label="Shop products">
        <div className={`catalog-toolbar${preview ? ' is-preview' : ''}`}>
          <label className="catalog-mobile-category">Category<select aria-label="Filter products by category" value={category} onChange={(event) => changeCategory(event.target.value)}><option value="">All products</option>{(categories.value || []).map((item) => <option key={item._id || item.id} value={item._id || item.id}>{item.name}</option>)}</select></label>
          {!preview && <label className="stock-filter"><input type="checkbox" checked={stockOnly} onChange={(event) => setStockOnly(event.target.checked)} /><span className="dot" aria-hidden="true" /><span>In stock</span></label>}
        </div>
        <div className="catalog-results"><span>{resource.loading ? 'Loading catalog' : resource.error ? 'Catalog unavailable' : `${matchingProducts.length} ${matchingProducts.length === 1 ? 'product' : 'products'}`}</span><div className="catalog-view-controls" role="group" aria-label="Product layout"><label className="catalog-sort"><span>Sort</span><select aria-label="Sort products" value={sortOrder} onChange={(event) => setSortOrder(event.target.value)}><option value="default">Featured</option><option value="name-asc">Name: A–Z</option><option value="name-desc">Name: Z–A</option></select></label><button type="button" aria-label="Grid view" aria-pressed={viewMode === 'grid'} className={viewMode === 'grid' ? 'is-active' : ''} onClick={() => setViewMode('grid')}><Grid2X2 size={19} /></button><button type="button" aria-label="List view" aria-pressed={viewMode === 'list'} className={viewMode === 'list' ? 'is-active' : ''} onClick={() => setViewMode('list')}><List size={20} /></button></div></div>
        <div className={`catalog-products ${viewMode}`}>
          {resource.loading ? <ProductSkeletons /> : resource.error ? <ErrorState message={resource.error} onRetry={resource.retry} /> : orderedProducts.length ? <ProductGrid products={orderedProducts} /> : <EmptyState title="No matching products" detail={preview ? 'Try another name or category.' : 'Try another name or category, or clear the in-stock filter.'} />}
        </div>
        {categories.error && <p className="inline-warning">Categories could not be loaded. Product search is still available.</p>}
      </section>
    </div>
  </div>;
}
