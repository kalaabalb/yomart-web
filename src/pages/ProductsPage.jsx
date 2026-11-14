import { Search, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { getCategories, getProducts } from '../api/catalog.js';
import { ProductGrid } from '../components/CatalogCards.jsx';
import { EmptyState, ErrorState, ProductSkeletons } from '../components/States.jsx';
import { useResource } from '../hooks.js';
import { deployment } from '../config/runtime.js';

export default function ProductsPage() {
  const [params, setParams] = useSearchParams();
  const preview = deployment.buildEnv !== 'production';
  const search = params.get('q') || '';
  const category = params.get('category') || '';
  const [input, setInput] = useState(search);
  const [stockOnly, setStockOnly] = useState(false);
  const searchRef = useRef(null);
  useEffect(() => setInput(search), [search]);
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

  const activeCategory = (categories.value || []).find((item) => (item._id || item.id) === category);
  return <div className="catalog-page page-wrap">
    <div className="page-intro"><span className="eyebrow">The YoMart catalog</span><h1>{activeCategory ? <>{activeCategory.name}<em>.</em></> : <>Find your next <em>favorite.</em></>}</h1><p>Search by product name or browse the available categories.</p></div>
    <section className="catalog-controls" aria-label="Catalog filters">
      <div className="catalog-controls-row">
        <label className="catalog-search"><Search size={19} /><input ref={searchRef} value={input} onChange={(event) => setInput(event.target.value)} placeholder="Search products" aria-label="Search products by name" enterKeyHint="search" />{input && <button type="button" aria-label="Clear search" onClick={() => setInput('')}><X size={16} /></button>}</label>
        {!preview && <label className="stock-filter"><input type="checkbox" checked={stockOnly} onChange={(event) => setStockOnly(event.target.checked)} /><span className="dot" aria-hidden="true" /><span>In stock</span></label>}
      </div>
      <div className="chip-row" role="group" aria-label="Filter by category">
        <button type="button" className={category ? 'chip' : 'chip is-active'} aria-pressed={!category} onClick={() => changeCategory('')}>All</button>
        {(categories.value || []).map((item) => { const value = item._id || item.id; return <button type="button" key={value} className={category === value ? 'chip is-active' : 'chip'} aria-pressed={category === value} onClick={() => changeCategory(value)}>{item.name}</button>; })}
      </div>
    </section>
    <div className="catalog-results"><span>{resource.loading ? 'Loading catalog' : `${products.length} ${products.length === 1 ? 'product' : 'products'}`}</span><span>{preview ? 'Preview catalogue; prices and availability are being confirmed' : 'Catalog results update from YoMart'}</span></div>
    {resource.loading ? <ProductSkeletons /> : resource.error ? <ErrorState message={resource.error} onRetry={resource.retry} /> : products.length ? <ProductGrid products={products} /> : <EmptyState title="No matching products" detail={preview ? 'Try another name or category.' : 'Try another name or category, or clear the in-stock filter.'} />}
    {categories.error && <p className="inline-warning">Categories could not be loaded. Product search is still available.</p>}
  </div>;
}
