import { ArrowRight, ArrowUpRight, Layers3 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { getBrands, getCollections, getProducts } from '../api/catalog.js';
import { imageUrl, productId } from '../api/http.js';
import { useResource } from '../hooks.js';
import { BrandMark, CatalogImage } from '../components/CatalogCards.jsx';
import { EmptyState, ErrorState, ProductSkeletons, CategorySkeletons } from '../components/States.jsx';
import { deployment } from '../config/runtime.js';

export default function CollectionsPage() {
  const [showAllBrands, setShowAllBrands] = useState(false);
  const collections = useResource((signal) => getCollections({ signal }), 'collections-page', 'collections');
  const products = useResource((signal) => getProducts({}, { signal }), 'collections-products', 'products');
  const brands = useResource((signal) => getBrands({ signal }), 'collections-brands', 'brands');
  const productById = new Map((products.value || []).map((item) => [productId(item), item]));
  const collectionsArtProducts = useMemo(() => {
    const eligible = new Map();
    for (const collection of collections.value || []) {
      for (const entry of collection.productIds || []) {
        const id = String(entry?._id || entry);
        const product = productById.get(id);
        if (product && product.active !== false && !/\b(staging|test|demo|sample)\b/i.test(product.name || '') && product.images?.some((image) => image?.url)) eligible.set(id, product);
      }
    }
    return [...eligible.values()].slice(0, 4);
  }, [collections.value, products.value]);
  const visibleBrands = showAllBrands ? brands.value || [] : (brands.value || []).slice(0, 6);

  return <div className="collections-page" data-page-transition>
    <div className="collections-page-label">Collections &amp; Brands</div>
    <section className="collections-intro" aria-labelledby="collections-title">
      <div className="collections-intro-copy" data-reveal>
        <span className="eyebrow"><Layers3 size={14} /> Curated from the catalog</span>
        <h1 id="collections-title">Our Collections</h1>
        <p>Explore curated product groupings published in the YoMart catalog.</p>
        <Link className="collections-explore-button" to="/collections#collection-list-title">Explore collections <ArrowRight size={17} /></Link>
      </div>
      <div className="collections-intro-art" aria-label="Products in published collections">
        {products.loading || collections.loading ? <div className="collections-art-loading" aria-hidden="true" /> : collectionsArtProducts.length ? collectionsArtProducts.map((product, index) => {
          const images = [...(product.images || [])].sort((first, second) => Number(first.image) - Number(second.image));
          return <Link className={`collections-art-card collections-art-card-${index + 1}`} to={`/products/${encodeURIComponent(productId(product))}`} aria-label={`View ${product.name}`} key={productId(product)}>
            <CatalogImage src={imageUrl(images[0]?.url)} alt={product.name || 'Catalog product'} loading={index < 2 ? 'eager' : 'lazy'} decoding="async" fallback={<span aria-hidden="true" />} />
          </Link>;
        }) : <div className="collections-art-empty" aria-hidden="true"><span /><span /><span /><span /></div>}
      </div>
    </section>

    <section className="collections-list-section" aria-labelledby="collection-list-title">
      <div className="collections-section-heading" data-reveal>
        <div><span className="eyebrow">Selected for you</span><h2 id="collection-list-title">Explore collections</h2></div>
        <span className="muted-note">{deployment.buildEnv !== 'production' ? 'Catalog preview' : 'From the YoMart catalog'}</span>
      </div>
      {collections.loading || products.loading ? <ProductSkeletons count={3} /> : collections.error ? <ErrorState message={collections.error} onRetry={collections.retry} /> : !collections.value?.length ? <EmptyState title="No collections available" detail="Collections will appear here when they are published in the catalog." /> : <div className="collections-editorial-grid">
        {collections.value.map((collection, index) => {
          const associated = (collection.productIds || []).map((entry) => productById.get(String(entry?._id || entry))).filter((item) => item && item.active !== false && !/\b(staging|test|demo|sample)\b/i.test(item.name || ''));
          const lead = associated[0];
          const image = imageUrl(lead?.images?.[0]?.url);
          const id = collection._id || collection.id;
          return <article className={`collection-editorial-card collection-editorial-${index % 3}`} data-reveal style={{ '--reveal-index': index % 5 }} key={id}>
            <Link className="collection-editorial-image" to={lead ? `/products/${encodeURIComponent(productId(lead))}` : '/products'} aria-label={lead ? `View ${lead.name}` : `Browse products in ${collection.title}`}>
              {image ? <CatalogImage src={image} alt={lead?.name || ''} loading="lazy" decoding="async" /> : <span aria-hidden="true">{collection.title?.slice(0, 1)}</span>}
            </Link>
            <div className="collection-editorial-copy"><span className="eyebrow">Collection</span><h3>{collection.title}</h3><p>{collection.subtitle}</p><span className="collection-item-count">{associated.length ? `${associated.length} catalog ${associated.length === 1 ? 'item' : 'items'}` : 'Products will appear when listed in the catalog'}</span><Link to={lead ? `/products/${encodeURIComponent(productId(lead))}` : '/products'} aria-label={`Explore ${collection.title}`}>Explore collection <ArrowUpRight size={16} /></Link></div>
            {associated.length > 1 && <div className="collection-editorial-thumbs" aria-label="Products in this collection">{associated.slice(0, 3).map((item) => <span key={productId(item)}><CatalogImage src={imageUrl(item.images?.[0]?.url)} alt={item.name || ''} loading="lazy" /></span>)}</div>}
          </article>;
        })}
      </div>}
    </section>

    <section className="collections-brand-section" id="brands" aria-labelledby="collections-brand-title">
      <div className="collections-section-heading" data-reveal><div><span className="eyebrow">Discover</span><h2 id="collections-brand-title">Top Brands</h2></div>
        {(brands.value?.length || 0) > 6 && <button className="collections-view-all" type="button" aria-expanded={showAllBrands} onClick={() => setShowAllBrands((shown) => !shown)}>{showAllBrands ? 'Show fewer' : 'View all'} <ArrowRight size={17} /></button>}
      </div>
      {brands.loading ? <CategorySkeletons count={6} /> : brands.error ? <ErrorState message={brands.error} onRetry={brands.retry} /> : brands.value?.length ? <div className="brand-row" data-reveal>{visibleBrands.map((brand) => <BrandMark key={brand._id || brand.id} brand={brand} />)}</div> : <EmptyState title="No brands available" detail="Brand details will appear when they are published in the catalog." />}
    </section>
  </div>;
}
