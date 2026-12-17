import { ArrowLeft, ArrowRight, ArrowUpRight, Layers3 } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { getBrands, getCollections, getProducts } from '../api/catalog.js';
import { imageUrl, productId } from '../api/http.js';
import { useResource } from '../hooks.js';
import { BrandMark, CatalogImage } from '../components/CatalogCards.jsx';
import { EmptyState, ErrorState, ProductSkeletons, CategorySkeletons } from '../components/States.jsx';
import { deployment } from '../config/runtime.js';

const isPublicRecord = (record) => record?.isActive !== false && record?.active !== false;
const isSynthetic = (value) => /\b(staging|test|demo|sample)\b/i.test(value || '');

export default function CollectionsPage() {
  const [showAllBrands, setShowAllBrands] = useState(false);
  const [railCanScroll, setRailCanScroll] = useState(false);
  const [railCanGoBack, setRailCanGoBack] = useState(false);
  const [railCanGoForward, setRailCanGoForward] = useState(false);
  const railRef = useRef(null);
  const collections = useResource((signal) => getCollections({ signal }), 'catalog-collections', 'collections');
  const products = useResource((signal) => getProducts({}, { signal }), '||false', 'products');
  const brands = useResource((signal) => getBrands({ signal }), 'catalog-brands', 'brands');
  const productById = new Map((products.value || []).map((item) => [productId(item), item]));
  const productByBrand = useMemo(() => {
    const result = new Map();
    for (const product of products.value || []) {
      if (!isPublicRecord(product) || isSynthetic(product.name)) continue;
      const brandId = String(product.proBrandId?._id || product.proBrandId?.id || product.proBrandId || '');
      if (brandId && !result.has(brandId)) result.set(brandId, product);
    }
    return result;
  }, [products.value]);
  const publishedCollections = useMemo(() => (collections.value || []).filter((collection) => isPublicRecord(collection) && !isSynthetic(collection.title)), [collections.value]);
  const publishedBrands = useMemo(() => (brands.value || []).filter((brand) => isPublicRecord(brand) && !isSynthetic(brand.name)), [brands.value]);
  const collectionCards = useMemo(() => publishedCollections.map((collection) => {
    const associated = (collection.productIds || [])
      .map((entry) => productById.get(String(entry?._id || entry)))
      .filter((item) => item && isPublicRecord(item) && !isSynthetic(item.name));
    const lead = associated.find((item) => item.images?.some((image) => image?.url));
    const id = String(collection._id || collection.id || '');
    return { collection, associated, lead, id, image: imageUrl(lead?.images?.find((image) => image?.url)?.url) };
  }), [publishedCollections, products.value]);
  const visibleBrands = showAllBrands ? publishedBrands : publishedBrands.slice(0, 6);

  const updateRailState = useCallback(() => {
    const rail = railRef.current;
    if (!rail) return;
    const canScroll = rail.scrollWidth > rail.clientWidth + 2;
    setRailCanScroll(canScroll);
    setRailCanGoBack(canScroll && rail.scrollLeft > 2);
    setRailCanGoForward(canScroll && rail.scrollLeft + rail.clientWidth < rail.scrollWidth - 2);
  }, []);

  useEffect(() => {
    const rail = railRef.current;
    if (!rail) return undefined;
    updateRailState();
    rail.addEventListener('scroll', updateRailState, { passive: true });
    const resizeObserver = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(updateRailState);
    resizeObserver?.observe(rail);
    Array.from(rail.children).forEach((child) => resizeObserver?.observe(child));
    window.addEventListener('resize', updateRailState, { passive: true });
    return () => {
      rail.removeEventListener('scroll', updateRailState);
      resizeObserver?.disconnect();
      window.removeEventListener('resize', updateRailState);
    };
  }, [collectionCards.length, updateRailState]);

  const moveRail = (direction) => {
    const rail = railRef.current;
    if (!rail) return;
    rail.scrollBy({ left: direction * Math.max(280, rail.clientWidth * 0.78), behavior: 'smooth' });
  };

  const handleIntroRailWheel = (event) => {
    const rail = event.currentTarget;
    if (rail.scrollWidth <= rail.clientWidth + 2 || Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return;
    event.preventDefault();
    rail.scrollBy({ left: event.deltaY, behavior: 'auto' });
  };

  const handleRailWheel = (event) => {
    const rail = railRef.current;
    if (!rail || rail.scrollWidth <= rail.clientWidth + 2 || Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return;
    event.preventDefault();
    rail.scrollBy({ left: event.deltaY, behavior: 'auto' });
  };

  return <div className="collections-page" data-page-transition>
    <div className="collections-page-label">Collections &amp; Brands</div>
    <section className="collections-intro" aria-labelledby="collections-title">
      <div className="collections-intro-copy" data-reveal>
        <span className="eyebrow"><Layers3 size={14} /> Curated from the catalog</span>
        <h1 id="collections-title">Our Collections</h1>
        <p>Curated collections for every lifestyle.</p>
        <Link className="collections-explore-button" to="/collections#collection-list-title">Explore Collections <ArrowRight size={17} /></Link>
      </div>
      <div
        className="collections-intro-art"
        role="region"
        aria-label="Published collection highlights; horizontally scrollable"
        tabIndex={0}
        onWheel={handleIntroRailWheel}
        onKeyDown={(event) => {
          if (event.key === 'ArrowRight') { event.preventDefault(); event.currentTarget.scrollBy({ left: Math.max(240, event.currentTarget.clientWidth * 0.65), behavior: 'smooth' }); }
          if (event.key === 'ArrowLeft') { event.preventDefault(); event.currentTarget.scrollBy({ left: -Math.max(240, event.currentTarget.clientWidth * 0.65), behavior: 'smooth' }); }
        }}
      >
        {products.loading || collections.loading ? <div className="collections-art-loading" aria-hidden="true" /> : collectionCards.length ? collectionCards.map(({ collection, lead, id, image }, index) => <Link className={`collections-art-card collections-art-card-${index + 1}`} to={`/collections#collection-${encodeURIComponent(id)}`} aria-label={`Explore collection ${collection.title}`} key={id}>
          {image ? <CatalogImage src={image} alt={lead?.name || ''} loading={index < 2 ? 'eager' : 'lazy'} decoding="async" fallback={<span className="collections-art-image-fallback" aria-hidden="true" />} /> : <span className="collections-art-image-fallback" aria-hidden="true" />}
          <span className="collections-art-title">{collection.title}</span>
        </Link>) : <div className="collections-art-empty" aria-hidden="true" />}
      </div>
    </section>

    <section className="collections-list-section" aria-labelledby="collection-list-title">
      <div className="collections-section-heading" data-reveal>
        <div><span className="eyebrow">Selected for you</span><h2 id="collection-list-title">Explore collections</h2></div>
        <div className="collection-rail-controls" aria-label="Collection carousel controls">
          <span className="muted-note">{deployment.buildEnv !== 'production' ? 'Catalog preview' : 'From the YoMart catalog'}</span>
          {railCanScroll && <div className="collection-rail-buttons">
            <button type="button" aria-label="Previous collections" onClick={() => moveRail(-1)} disabled={!railCanGoBack}><ArrowLeft size={18} /></button>
            <button type="button" aria-label="Next collections" onClick={() => moveRail(1)} disabled={!railCanGoForward}><ArrowRight size={18} /></button>
          </div>}
        </div>
      </div>
      {collections.loading || products.loading ? <ProductSkeletons count={3} /> : collections.error ? <ErrorState message={collections.error} onRetry={collections.retry} /> : !collectionCards.length ? <EmptyState title="No collections available" detail="Collections will appear here when they are published in the catalog." /> : <div className="collections-editorial-grid" ref={railRef} role="region" aria-label="Published collections; horizontally scrollable" tabIndex={0} onWheel={handleRailWheel} onKeyDown={(event) => {
        if (event.key === 'ArrowRight') { event.preventDefault(); moveRail(1); }
        if (event.key === 'ArrowLeft') { event.preventDefault(); moveRail(-1); }
      }}>
        {collectionCards.map(({ collection, associated, lead, id, image }, index) => <article id={`collection-${id}`} className={`collection-editorial-card collection-editorial-${index % 3}`} data-reveal style={{ '--reveal-index': index % 5 }} key={id}>
          <Link className="collection-editorial-image" to={lead ? `/products/${encodeURIComponent(productId(lead))}` : `/collections#collection-${encodeURIComponent(id)}`} aria-label={lead ? `View ${lead.name}` : `View ${collection.title}`}>
            {image ? <CatalogImage src={image} alt={lead?.name || ''} loading="lazy" decoding="async" /> : <span className="collection-image-fallback" aria-hidden="true" />}
          </Link>
          <div className="collection-editorial-copy"><span className="eyebrow">Collection</span><h3>{collection.title}</h3><p>{isSynthetic(collection.subtitle) ? 'Explore selected products in this collection.' : collection.subtitle}</p><span className="collection-item-count">{associated.length ? `${associated.length} catalog ${associated.length === 1 ? 'item' : 'items'}` : 'Products will appear when listed in the catalog'}</span><Link to={`/collections#collection-${encodeURIComponent(id)}`} aria-label={`Explore ${collection.title}`}>Explore collection <ArrowUpRight size={16} /></Link></div>
          {associated.length > 1 && <div className="collection-editorial-thumbs" aria-label="Products in this collection">{associated.slice(0, 3).map((item) => <span key={productId(item)}><CatalogImage src={imageUrl(item.images?.find((imageItem) => imageItem?.url)?.url)} alt={item.name || ''} loading="lazy" /></span>)}</div>}
        </article>)}
      </div>}
    </section>

    <section className="collections-brand-section" id="brands" aria-labelledby="collections-brand-title">
      <div className="collections-section-heading" data-reveal><div><span className="eyebrow">Discover</span><h2 id="collections-brand-title">Top Brands</h2></div>
        {publishedBrands.length > 6 && <button className="collections-view-all" type="button" aria-expanded={showAllBrands} onClick={() => setShowAllBrands((shown) => !shown)}>{showAllBrands ? 'Show fewer' : 'View all'} <ArrowRight size={17} /></button>}
      </div>
      {brands.loading ? <CategorySkeletons count={6} /> : brands.error ? <ErrorState message={brands.error} onRetry={brands.retry} /> : publishedBrands.length ? <div className="brand-row" data-reveal aria-label="Published brands">{visibleBrands.map((brand) => {
        const id = String(brand._id || brand.id || '');
        const product = productByBrand.get(id);
        const mark = <BrandMark brand={brand} textFallback />;
        return product
          ? <Link className="collections-brand-link" key={id} to={`/products/${encodeURIComponent(productId(product))}`} aria-label={`Explore ${brand.name} products`}>{mark}</Link>
          : <div className="collections-brand-link is-unavailable" key={id} title="No matching catalog product is currently listed">{mark}</div>;
      })}</div> : <EmptyState title="No brands available" detail="Brand details will appear here when they are published in the catalog." />}
    </section>
  </div>;
}
