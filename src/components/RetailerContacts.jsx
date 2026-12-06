import { ArrowRight, RefreshCw } from 'lucide-react';
import { Link } from 'react-router-dom';
import { getRetailerContacts } from '../api/catalog.js';
import { ErrorState, LoadingState } from './States.jsx';
import { filterContactsForPlacement } from '../retailerContacts.js';
import { RetailerContactRows } from './RetailerContactRows.js';
import { useResource } from '../hooks.js';

export function RetailerContacts({ placement, className = '', emptyMessage = '', homepageFallback = false }) {
  const state = useResource((signal) => getRetailerContacts({ signal }), 'public-retailer-contacts', 'retailer-contacts');
  const contacts = filterContactsForPlacement(state.value || [], placement);
  const homepageContactFallback = homepageFallback && (state.error || !state.loading && !contacts.length);

  if (state.loading) return <section className={`retailer-contacts ${className}`} aria-label="Retailer contacts"><LoadingState label="Loading contact options" /></section>;
  if (homepageContactFallback) return <section className={`retailer-contacts ${className} homepage-contact-fallback`} aria-label="Retailer contacts" role={state.error ? 'alert' : undefined}>
    <div><strong>{state.error ? 'Contact options are temporarily unavailable.' : 'No contact options are currently published.'}</strong><p>Visit Help &amp; Support for available guidance.</p></div>
    <div className="homepage-contact-actions">{state.error && <button type="button" onClick={state.retry}><RefreshCw size={15} aria-hidden="true" /> Try again</button>}<Link to="/support">Help &amp; Support <ArrowRight size={15} aria-hidden="true" /></Link></div>
  </section>;
  if (state.error) return <section className={`retailer-contacts ${className}`} aria-label="Retailer contacts"><ErrorState message="Contact options are temporarily unavailable." onRetry={state.retry} /></section>;
  if (!contacts.length) return emptyMessage ? <section className={`retailer-contacts ${className}`} aria-label="Retailer contacts"><p className="retailer-contact-empty">{emptyMessage}</p></section> : null;
  return <section className={`retailer-contacts ${className}`} aria-label="Retailer contacts">
    <h2>{placement === 'product_details' ? 'Questions about this product?' : 'Contact YoMart'}</h2>
    <RetailerContactRows contacts={contacts} />
  </section>;
}
