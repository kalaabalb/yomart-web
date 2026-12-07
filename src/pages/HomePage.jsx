import { ArrowRight, ArrowUpRight, BadgePercent, ShieldCheck, Truck } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { getBrands, getCategories, getCollections, getPosters, getProducts } from '../api/catalog.js';
import { imageUrl, priceLabel, productId } from '../api/http.js';
import { useResource } from '../hooks.js';
import { deployment } from '../config/runtime.js';
import { BrandMark, CatalogImage, CategoryPill, ProductGrid } from '../components/CatalogCards.jsx';
import { CategorySkeletons, EmptyState, ErrorState, ProductSkeletons } from '../components/States.jsx';

function useCatalogData(key, loader, resource) {
  return useResource(loader, key, resource);
}

function isSyntheticCollection(collection) {
  return collection?.isActive === false || collection?.active === false || /\b(staging\s+test|test|demo|sample)\b/i.test(collection?.title || '');
}

export default function HomePage() {
  const preview = deployment.buildEnv !== 'production';
  const products = useCatalogData('||false', (signal) => getProducts({}, { signal }), 'products');
  const categories = useCatalogData('catalog-categories', (signal) => getCategories({ signal }), 'categories');
  const brands = useCatalogData('catalog-brands', (signal) => getBrands({ signal }), 'brands');
  const collections = useCatalogData('catalog-collections', (signal) => getCollections({ signal }), 'collections');
  const posters = useCatalogData('catalog-posters', (signal) => getPosters({ signal }), 'posters');
  const heroRef = useRef(null);
  useEffect(() => {
    const hero = heroRef.current;
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches ?? false;
    if (!hero || reducedMotion) return undefined;
    let frame = 0;
    const update = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        const rect = hero.getBoundingClientRect();
        const progress = Math.max(0, Math.min(1, -rect.top / Math.max(rect.height, 1)));
        hero.style.setProperty('--home-scroll-progress', progress.toFixed(3));
      });
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update, { passive: true });
    return () => {
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
      if (frame) window.cancelAnimationFrame(frame);
      hero.style.removeProperty('--home-scroll-progress');
    };
  }, []);
  const productList = products.value || [];
  const productsById = new Map(productList.map((product) => [productId(product), product]));
  const brandProducts = new Map();
  for (const product of productList) {
    if (product?.isActive === false || product?.active === false || /\b(staging|test|demo|sample)\b/i.test(product?.name || '')) continue;
    const brandId = String(product.proBrandId?._id || product.proBrandId?.id || product.proBrandId || '');
    if (brandId && !brandProducts.has(brandId)) brandProducts.set(brandId, product);
  }
  const publicCollections = (collections.value || []).filter((collection) => !isSyntheticCollection(collection));
  const publicPosters = (posters.value || []).filter((poster) => poster?.isActive !== false && poster?.active !== false && poster?.imageUrl && !/\b(staging|test|demo|sample)\b/i.test(poster?.posterName || ''));
  const publicCategories = (categories.value || []).filter((category) => category?.isActive !== false && category?.active !== false && !/\b(staging|test|demo|sample)\b/i.test(category?.name || ''));
  const publicBrands = (brands.value || []).filter((brand) => brand?.isActive !== false && brand?.active !== false && !/\b(staging|test|demo|sample)\b/i.test(brand?.name || ''));
  const featuredCollection = publicCollections[0];
  const featuredCollectionProduct = featuredCollection?.productIds
    ?.map((item) => productsById.get(String(item?._id || item)))
    .find((product) => product && product?.isActive !== false && product?.active !== false && !/\b(staging|test|demo|sample)\b/i.test(product.name || '') && product?.images?.some((image) => image?.url));

  return <div className="homepage">
    <section className="hero-wrap" aria-labelledby="homepage-hero-title" ref={heroRef}>
      <div className="hero-copy">
        <h1 id="homepage-hero-title"><span>Good things.</span><strong>Well chosen.</strong></h1>
        <p>Discover quality products<br className="hero-copy-break" /> with a better shopping experience.</p>
        <Link className="hero-shop-button" to="/products">Shop Now <ArrowRight size={20} aria-hidden="true" /></Link>
      </div>
      <div className="hero-artwork" aria-hidden="true">
        <img src="/homepage-headphones-hero.png" alt="" fetchPriority="high" decoding="async" onLoad={(event) => event.currentTarget.classList.add('is-ready')} onError={(event) => event.currentTarget.classList.add('is-ready')} />
      </div>
      <div className="hero-features" aria-label="Shopping information">
        <div><Truck aria-hidden="true"/><span><strong>Wide Selection</strong><small>Across Categories</small></span></div>
        <div><ShieldCheck aria-hidden="true"/><span><strong>Trusted Marketplace</strong><small>Shop with Confidence</small></span></div>
        <div><BadgePercent aria-hidden="true"/><span><strong>Great Deals</strong><small>Everyday</small></span></div>
      </div>
    </section>

    {publicPosters.length > 0 && <section className="homepage-poster-rail" aria-label="Published YoMart banners" data-reveal>
      {publicPosters.slice(0, 3).map((poster) => <figure className="homepage-poster" key={poster._id || poster.id}>
        <CatalogImage src={imageUrl(poster.imageUrl)} alt={`${poster.posterName}${poster.subtitle ? ` — ${poster.subtitle}` : ''}`} loading="lazy" decoding="async" fallback={null} />
      </figure>)}
    </section>}

    <section className="content-section" id="categories">
      <div className="section-heading" data-reveal><div><span className="eyebrow">Browse</span><h2>Shop by category</h2></div><Link className="text-link" to="/products">All products <ArrowRight size={16} /></Link></div>
      {categories.loading ? <CategorySkeletons /> : categories.error ? <ErrorState message={categories.error} onRetry={categories.retry} /> : publicCategories.length ? <div className="category-row">{publicCategories.slice(0, 10).map((category, index) => <CategoryPill key={category._id || category.id} category={category} index={index} />)}</div> : <EmptyState title="No categories available" detail="Categories will appear here when they are available in the catalog." />}
    </section>

    <section className="content-section" id="featured-products">
      <div className="section-heading" data-reveal><div><span className="eyebrow">{preview ? 'Catalogue preview' : 'Catalog'}</span><h2>Products</h2></div><Link className="text-link" to="/products">View all <ArrowRight size={16} /></Link></div>
      {products.loading ? <ProductSkeletons /> : products.error ? <ErrorState message={products.error} onRetry={products.retry} /> : productList.length ? <ProductGrid products={productList.slice(0, 8)} /> : <EmptyState title="No products available" detail="Products will appear here when they are available in the catalog." />}
    </section>

    {(collections.loading || collections.error || publicCollections.length > 0) && <section className="content-section collection-section" id="home-collections">
      <div className="section-heading" data-reveal><div><span className="eyebrow">Curated</span><h2>Collections</h2></div><Link className="text-link" to="/collections">Explore all collections <ArrowRight size={16} /></Link></div>
      {collections.loading ? <ProductSkeletons count={3} /> : collections.error ? <ErrorState message={collections.error} onRetry={collections.retry} /> : <div className="collection-list">{publicCollections.slice(0, 3).map((collection, index) => {
        const items = (collection.productIds || []).map((item) => productsById.get(String(item?._id || item))).filter((product) => product && product?.isActive !== false && product?.active !== false && !/\b(staging|test|demo|sample)\b/i.test(product.name || '')).slice(0, 3);
        return <article className={`collection-card collection-tone-${index + 1}`} data-reveal style={{ '--reveal-index': index }} key={collection._id || collection.id}>
          <div className="collection-copy"><h3>{collection.title}</h3><p>{collection.subtitle}</p><Link to="/products">Explore <ArrowUpRight size={16} /></Link></div>
          <div className="collection-products">{products.loading ? null : items.map((product) => <div className="collection-thumb" key={productId(product)}><CatalogImage src={imageUrl(product.images?.[0]?.url)} alt="" loading="lazy" fallback={<span>{product.name?.slice(0, 1) || '•'}</span>} /></div>)}</div>
        </article>;
      })}</div>}
    </section>}

    {(brands.loading || brands.error || brands.value?.length > 0) && <section className="content-section" id="brands">
      <div className="section-heading" data-reveal><div><span className="eyebrow">Brands</span><h2>Brands in the catalog</h2></div></div>
      {brands.loading ? <CategorySkeletons count={5} /> : brands.error ? <ErrorState message={brands.error} onRetry={brands.retry} /> : <div className="brand-row" data-reveal>{publicBrands.slice(0, 12).map((brand) => {
        const id = String(brand._id || brand.id || '');
        const linkedProduct = brandProducts.get(id);
        const mark = <BrandMark brand={brand} />;
        return linkedProduct
          ? <Link className="homepage-brand-link" key={id} to={`/products/${encodeURIComponent(productId(linkedProduct))}`} aria-label={`Explore ${brand.name} in the catalog`}>{mark}</Link>
          : <div className="homepage-brand-link is-unavailable" key={id} title="No matching catalog product is currently listed">{mark}</div>;
      })}</div>}
    </section>}

    <section className="closing-callout homepage-collection-callout" id="about" data-reveal>
      <div className="homepage-collection-copy"><span className="eyebrow">Curated from the catalog</span><h2>{featuredCollection?.title || 'Explore YoMart collections'}</h2><p>{featuredCollection?.subtitle || 'Browse product groupings published in the YoMart catalog.'}</p>
        <div className="homepage-collection-actions"><Link className="button button-light" to="/products">Explore the catalog <ArrowUpRight size={18} /></Link><Link className="button homepage-secondary-action" to="/collections">Explore collections <ArrowRight size={17} /></Link></div>
      </div>
      <div className="homepage-collection-art" aria-hidden="true">{featuredCollectionProduct ? <CatalogImage src={imageUrl(featuredCollectionProduct.images.find((image) => image?.url)?.url)} alt="" loading="lazy" decoding="async" /> : <span className="homepage-collection-silver" />}</div>
    </section>
  </div>;
}
