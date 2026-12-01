import { ArrowRight, ArrowUpRight, Layers3 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { getBrands, getCollections, getProducts } from '../api/catalog.js';
import { imageUrl, productId } from '../api/http.js';
import { useResource } from '../hooks.js';
import { BrandMark, CatalogImage } from '../components/CatalogCards.jsx';
import { EmptyState, ErrorState, ProductSkeletons, CategorySkeletons } from '../components/States.jsx';
import { deployment } from '../config/runtime.js';

export default function CollectionsPage() {
  const collections = useResource((signal) => getCollections({ signal }), 'collections-page', 'collections');
  const products = useResource((signal) => getProducts({}, { signal }), 'collections-products', 'products');
  const brands = useResource((signal) => getBrands({ signal }), 'collections-brands', 'brands');
  const productById = new Map((products.value || []).map((item) => [productId(item), item]));
  const featured = (collections.value || []).find((collection) => (collection.productIds || []).some((id) => productById.has(String(id?._id || id))));
  const featuredProduct = featured && (featured.productIds || []).map((id) => productById.get(String(id?._id || id))).find(Boolean);

  return <div className="collections-page page-wrap" data-page-transition>
    <section className="collections-intro" aria-labelledby="collections-title">
      <div className="collections-intro-copy" data-reveal>
        <span className="eyebrow"><Layers3 size={14} /> Curated from the catalog</span>
        <h1 id="collections-title">Our <em>Collections</em></h1>
        <p>Explore product groupings selected by YoMart. Collection details and products come from the live catalog.</p>
        <Link className="button button-primary" to="/products">Browse products <ArrowRight size={17} /></Link>
      </div>
      <div className="collections-intro-art" aria-hidden="true">
        {featuredProduct ? <CatalogImage src={imageUrl(featuredProduct.images?.[0]?.url)} alt="" loading="eager" /> : <span className="collections-art-ring" />}
      </div>
    </section>

    <section className="collections-list-section" aria-labelledby="collection-list-title">
      <div className="section-heading" data-reveal><div><span className="eyebrow">Selected for you</span><h2 id="collection-list-title">Explore collections</h2></div><span className="muted-note">{deployment.buildEnv !== 'production' ? 'Catalog preview' : 'From the YoMart catalog'}</span></div>
      {collections.loading || products.loading ? <ProductSkeletons count={3} /> : collections.error ? <ErrorState message={collections.error} onRetry={collections.retry} /> : !collections.value?.length ? <EmptyState title="No collections available" detail="Collections will appear here when they are published in the catalog." /> : <div className="collections-editorial-grid">
        {collections.value.map((collection, index) => {
          const associated = (collection.productIds || []).map((id) => productById.get(String(id?._id || id))).filter(Boolean);
          const lead = associated[0];
          const image = imageUrl(lead?.images?.[0]?.url);
          const id = collection._id || collection.id;
          return <article className={`collection-editorial-card collection-editorial-${index % 3}`} data-reveal style={{ '--reveal-index': index % 5 }} key={id}>
            <div className="collection-editorial-image">{image ? <CatalogImage src={image} alt={lead?.name || ''} loading="lazy" /> : <span aria-hidden="true">{collection.title?.slice(0, 1)}</span>}</div>
            <div className="collection-editorial-copy"><span className="eyebrow">Collection</span><h3>{collection.title}</h3><p>{collection.subtitle}</p><span className="collection-item-count">{associated.length ? `${associated.length} catalog ${associated.length === 1 ? 'item' : 'items'}` : 'Products will appear when listed in the catalog'}</span><Link to={lead ? `/products/${encodeURIComponent(productId(lead))}` : '/products'} aria-label={`Explore ${collection.title}`}>Explore collection <ArrowUpRight size={16} /></Link></div>
            {associated.length > 1 && <div className="collection-editorial-thumbs" aria-label="Products in this collection">{associated.slice(0, 3).map((item) => <span key={productId(item)}><CatalogImage src={imageUrl(item.images?.[0]?.url)} alt={item.name || ''} loading="lazy" /></span>)}</div>}
          </article>;
        })}
      </div>}
    </section>

    <section className="collections-brand-section" id="brands" aria-labelledby="collections-brand-title">
      <div className="section-heading" data-reveal><div><span className="eyebrow">Discover</span><h2 id="collections-brand-title">Brands in the catalog</h2></div></div>
      {brands.loading ? <CategorySkeletons count={5} /> : brands.error ? <ErrorState message={brands.error} onRetry={brands.retry} /> : brands.value?.length ? <div className="brand-row" data-reveal>{brands.value.map((brand) => <BrandMark key={brand._id || brand.id} brand={brand} />)}</div> : <EmptyState title="No brands available" detail="Brand details will appear when they are published in the catalog." />}
    </section>
  </div>;
}
