import { ArrowRight, ChevronDown, Grid2X2, Headphones, Laptop, List, Search, Smartphone, Tablet, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { getCategories, getProducts } from '../api/catalog.js';
import { CatalogImage, ProductCard } from '../components/CatalogCards.jsx';
import { EmptyState, ErrorState, ProductSkeletons } from '../components/States.jsx';
import { useResource } from '../hooks.js';
import { deployment } from '../config/runtime.js';
import { imageUrl } from '../api/http.js';

function categoryIcon(name = '') {
  if (/smartphone|phone/i.test(name)) return Smartphone;
  if (/tablet/i.test(name)) return Tablet;
  if (/audio|wearable/i.test(name)) return Headphones;
  if (/computer|laptop/i.test(name)) return Laptop;
  return Grid2X2;
}

export default function ProductsPage() {
  const [params, setParams] = useSearchParams();
  const preview = deployment.buildEnv !== 'production';
  const search = params.get('q') || '';
  const category = params.get('category') || '';
  const [input, setInput] = useState(search);
  const [stockOnly, setStockOnly] = useState(!preview && params.get('inStock') === 'true');
  const [sortOrder, setSortOrder] = useState('default');
  const [viewMode, setViewMode] = useState('grid');
  const searchRef = useRef(null);
  useEffect(() => setInput(search), [search]);
  useEffect(() => setStockOnly(!preview && params.get('inStock') === 'true'), [params, preview]);
  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (input.trim() === search) return;
      const next = new URLSearchParams(params);
      if (input.trim()) next.set('q', input.trim()); else next.delete('q');
      setParams(next, { replace: true });
    }, 320);
    return () => window.clearTimeout(timer);
  }, [input, search, params, setParams]);

  const categories = useResource((signal) => getCategories({ signal }), 'catalog-categories', 'categories');
  const resource = useResource((signal) => getProducts({ search, category, inStock: stockOnly ? 'true' : '' }, { signal }), `${search}|${category}|${stockOnly}`, 'products');
  const products = resource.value || [];

  function changeCategory(value) {
    const next = new URLSearchParams(params);
    if (value) next.set('category', value); else next.delete('category');
    setParams(next, { replace: true });
  }

  function changeStockOnly(value) {
    setStockOnly(value);
    const next = new URLSearchParams(params);
    if (value) next.set('inStock', 'true'); else next.delete('inStock');
    setParams(next, { replace: true });
  }

  const activeCategory = (categories.value || []).find((item) => (item._id || item.id) === category);
  const heroProduct = products[0];
  const orderedProducts = [...products].sort((first, second) => {
    if (sortOrder === 'name-asc') return String(first.name || '').localeCompare(String(second.name || ''));
    if (sortOrder === 'name-desc') return String(second.name || '').localeCompare(String(first.name || ''));
    return 0;
  });
  return <div className="catalog-page">
    <header className="shop-editorial-hero">
      <div className="shop-editorial-copy">
        <nav className="shop-breadcrumb" aria-label="Breadcrumb"><Link to="/">Home</Link><ChevronDown size={13} aria-hidden="true"/><span aria-current="page">Shop</span></nav>
        <h1>{activeCategory ? activeCategory.name : 'Shop'}</h1>
        <p>Explore products currently listed in the YoMart catalog.</p>
      </div>
      {heroProduct && <div className="shop-editorial-art" aria-label={`Catalog image: ${heroProduct.name}`}>
        <CatalogImage src={imageUrl(heroProduct.images?.[0]?.url)} alt={heroProduct.name ? `${heroProduct.name} catalog image` : ''} loading="eager" fetchPriority="high" />
      </div>}
      <div className="shop-editorial-sweep" aria-hidden="true" />
    </header>
    <div className="catalog-layout">
      <aside className="catalog-sidebar" aria-label="Product categories">
        <h2><Grid2X2 size={22} aria-hidden="true"/>Categories</h2>
        <div className="catalog-category-list" role="group" aria-label="Filter by category">
          <button type="button" className={category ? '' : 'is-active'} aria-pressed={!category} onClick={() => changeCategory('')}><Grid2X2 size={20} aria-hidden="true"/><span>All categories</span></button>
          {(categories.value || []).map((item) => { const value = item._id || item.id; const Icon = categoryIcon(item.name); return <button type="button" key={value} className={category === value ? 'is-active' : ''} aria-pressed={category === value} onClick={() => changeCategory(value)}><Icon size={20} aria-hidden="true"/><span>{item.name}</span></button>; })}
        </div>
        <Link className="shop-sidebar-promo" to="/products">
          <img src="/homepage-headphones-hero.png" alt="" loading="lazy" />
          <span className="shop-sidebar-promo-copy"><strong>Explore YoMart.</strong><span>Browse products listed in the catalog.</span><i aria-hidden="true"><ArrowRight size={16}/></i></span>
        </Link>
      </aside>
      <section className="catalog-main" aria-label="Shop products">
        <label className="catalog-mobile-category">Category<select aria-label="Filter products by category" value={category} onChange={(event) => changeCategory(event.target.value)}><option value="">All categories</option>{(categories.value || []).map((item) => <option key={item._id || item.id} value={item._id || item.id}>{item.name}</option>)}</select></label>
        <div className="catalog-toolbar">
          <span className="shop-result-count" aria-live="polite">{resource.loading ? 'Loading products' : `${products.length} ${products.length === 1 ? 'product' : 'products'}`}</span>
          <div className="shop-catalog-actions">
            <label className="shop-sort-control">Sort by:<select aria-label="Sort products" value={sortOrder} onChange={(event) => setSortOrder(event.target.value)}><option value="default">Default order</option><option value="name-asc">Name: A–Z</option><option value="name-desc">Name: Z–A</option></select><ChevronDown size={15} aria-hidden="true"/></label>
            <div className="shop-view-controls" role="group" aria-label="Product view">
              <button type="button" className={viewMode === 'grid' ? 'is-active' : ''} aria-label="Grid view" aria-pressed={viewMode === 'grid'} onClick={() => setViewMode('grid')}><Grid2X2 size={18}/></button>
              <button type="button" className={viewMode === 'list' ? 'is-active' : ''} aria-label="List view" aria-pressed={viewMode === 'list'} onClick={() => setViewMode('list')}><List size={19}/></button>
            </div>
          </div>
        </div>
        <div className="catalog-toolbar-filters">
          <label className="catalog-search"><Search size={18} aria-hidden="true"/><input ref={searchRef} value={input} onChange={(event) => setInput(event.target.value)} placeholder="Search products..." aria-label="Search products by name" enterKeyHint="search"/>{input && <button type="button" aria-label="Clear search" onClick={() => setInput('')}><X size={16}/></button>}</label>
          {!preview && <label className="stock-filter"><input type="checkbox" checked={stockOnly} onChange={(event) => changeStockOnly(event.target.checked)}/><span className="dot" aria-hidden="true"/><span>In stock</span></label>}
        </div>
        <div className="catalog-results"><span>{activeCategory?.name || 'All products'}{search ? ` · “${search}”` : ''}</span><span>{preview ? 'Preview catalogue · Prices to be confirmed' : 'Products currently listed in the catalog'}</span></div>
        {resource.loading ? <ProductSkeletons /> : resource.error ? <ErrorState message={resource.error} onRetry={resource.retry} /> : orderedProducts.length ? <div className={`product-grid${viewMode === 'list' ? ' is-list' : ''}`}>{orderedProducts.map((product, index) => <ProductCard key={product._id || product.id} product={product} index={index}/>)}</div> : <EmptyState title="No matching products" detail={preview ? 'Try another name or category.' : 'Try another name or category, or clear the in-stock filter.'} />}
        {categories.error && <p className="inline-warning">Categories could not be loaded. Product search is still available.</p>}
      </section>
    </div>
  </div>;
}
