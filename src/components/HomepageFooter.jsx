import { ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { RetailerContacts } from './RetailerContacts.jsx';

export function HomepageFooter() {
  return <footer id="homepage-footer" className="site-footer homepage-footer" aria-label="YoMart footer">
    <div className="homepage-footer-main">
      <Link className="homepage-footer-brand" to="/" aria-label="YoMart home">
        <img src="/yomart_gold_mark.png" alt="" />
        <span><strong>YoMart</strong><small>Thoughtful finds, clearly presented.</small></span>
      </Link>
      <p className="homepage-footer-summary">Browse products and collections currently published in the YoMart catalog.</p>
      <Link className="homepage-footer-top" to="/#homepage-hero-title">Back to top <ArrowUpRight size={16} aria-hidden="true" /></Link>
    </div>
    <nav className="homepage-footer-links" aria-label="Footer navigation">
      <div><strong>Browse</strong><Link to="/#categories">Categories</Link><Link to="/products">Shop all products</Link><Link to="/collections">Collections</Link></div>
      <div><strong>YoMart</strong><Link to="/#about">About</Link><Link to="/support">Help &amp; Support</Link><Link to="/login">Sign in</Link></div>
      <div><strong>Policies</strong><a href="/privacy-policy.html">Privacy policy</a><a href="/account-deletion.html">Account deletion</a></div>
    </nav>
    <RetailerContacts placement="storefront_footer" className="footer-contacts homepage-footer-contacts" homepageFallback />
    <div className="homepage-footer-bottom"><span>© {new Date().getFullYear()} YoMart</span><span>Catalog availability and details are shown on each listing.</span></div>
  </footer>;
}
