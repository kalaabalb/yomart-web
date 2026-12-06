import { ArrowRight, LogOut, Menu, Search, ShoppingBag, UserRound, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useCart } from '../cart/CartContext.jsx';
import { useAuth } from '../auth/AuthContext.jsx';
import { useRevealOnScroll } from '../hooks.js';
import { RetailerContacts } from './RetailerContacts.jsx';
import { HomepageFooter } from './HomepageFooter.jsx';

export function SiteShell({ children }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [scrolled, setScrolled] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const { itemCount, notice } = useCart();
  const { user, logout } = useAuth();
  useRevealOnScroll(location.pathname);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches ?? false;
    const root = document.documentElement;
    let frame = 0;
    const syncAtmosphere = () => {
      if (reducedMotion || frame) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        const shift = Math.min(window.scrollY, 1200) * 0.12;
        root.style.setProperty('--ambient-scroll-shift', `${-shift.toFixed(1)}px`);
      });
    };
    syncAtmosphere();
    window.addEventListener('scroll', syncAtmosphere, { passive: true });
    return () => {
      window.removeEventListener('scroll', syncAtmosphere);
      if (frame) window.cancelAnimationFrame(frame);
      root.style.removeProperty('--ambient-scroll-shift');
    };
  }, []);

  // Route changes start at the top; in-page navigation lands on its section.
  useEffect(() => {
    setMenuOpen(false);
    if (location.hash) {
      window.requestAnimationFrame(() => document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
    } else {
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    }
  }, [location.pathname, location.hash]);

  function submitSearch(event) {
    event.preventDefault();
    navigate(`/products${search.trim() ? `?q=${encodeURIComponent(search.trim())}` : ''}`);
    setMenuOpen(false);
  }
  const count = itemCount > 99 ? '99+' : itemCount;

  const isHome = location.pathname === '/';
  const isCatalog = location.pathname === '/products';
  const isDeals = isCatalog && new URLSearchParams(location.search).get('deals') === 'true';
  const isShopIndex = isCatalog && !isDeals;
  const isShop = (isCatalog || location.pathname.startsWith('/products/')) && !isDeals;
  const isCollections = location.pathname === '/collections';
  const isSupport = location.pathname === '/support';
  const isAuth = location.pathname === '/login' || location.pathname === '/register';
  const atmosphereTone = isHome ? 'home' : isCatalog ? 'catalog' : isCollections ? 'collections' : isAuth ? 'auth' : isSupport ? 'support' : 'store';
  return <div className={`site-frame${isHome ? ' home-site-frame' : ''}${isCatalog ? ' catalog-site-frame' : ''}${isShopIndex ? ' shop-index-site-frame' : ''}${isCollections ? ' collections-site-frame' : ''}${isSupport ? ' support-site-frame' : ''}${isAuth ? ' auth-site-frame' : ''}`}>
    <div className={`site-atmosphere tone-${atmosphereTone}`} aria-hidden="true">
      <span className="site-atmosphere-orbit site-atmosphere-orbit-outer" />
      <span className="site-atmosphere-orbit site-atmosphere-orbit-inner" />
      <span className="site-atmosphere-sweep" />
    </div>
    {isShopIndex && <div className="catalog-topline"><span>SHOP SMARTER. LIVE BETTER.</span></div>}
    <header className={scrolled ? 'site-header is-scrolled' : 'site-header'}>
      <Link className="wordmark" to="/" aria-label="YoMart home"><img src="/yomart_gold_mark.png" alt="" /><span>YoMart</span></Link>
      <nav id="main-navigation" className={menuOpen ? 'main-nav is-open' : 'main-nav'} aria-label="Main navigation">
        <NavLink to="/" end>Home</NavLink>
        <Link className={isShop ? 'active' : undefined} aria-current={isShop ? 'page' : undefined} to="/products">Shop</Link>
        <Link className={isHome && location.hash === '#categories' ? 'active' : undefined} aria-current={isHome && location.hash === '#categories' ? 'page' : undefined} to="/#categories" onClick={() => setMenuOpen(false)}>Categories</Link>
        <Link className={isDeals ? 'active' : undefined} aria-current={isDeals ? 'page' : undefined} to="/products?deals=true">Deals</Link>
        <Link className={isHome && location.hash === '#about' ? 'active' : undefined} aria-current={isHome && location.hash === '#about' ? 'page' : undefined} to="/#about" onClick={() => setMenuOpen(false)}>About</Link>
        <NavLink to="/support">Contact</NavLink>
        <Link className={isCollections ? 'active' : undefined} aria-current={isCollections ? 'page' : undefined} to="/collections">Collections</Link>
        {user && <NavLink to="/orders">Orders</NavLink>}
        {user && <NavLink to="/account">Account</NavLink>}
        {!user && <NavLink className={isHome ? 'home-nav-auth-link' : undefined} to="/login">Login</NavLink>}
        {!user && <NavLink className={isHome ? 'home-nav-auth-link' : undefined} to="/register">Register</NavLink>}
        {user && <button className="nav-logout" type="button" onClick={() => { logout(); setMenuOpen(false); navigate('/'); }}>Sign out <LogOut size={16} /></button>}
      </nav>
      <form className="header-search" onSubmit={submitSearch} role="search">
        <Search size={17} aria-hidden="true" />
        <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search products" aria-label="Search products by name" enterKeyHint="search" />
        <button aria-label="Submit search">{isShopIndex ? <Search size={16} aria-hidden="true" /> : <ArrowRight size={16} />}</button>
      </form>
      <Link className="account-link" to={user ? '/account' : '/login'} aria-label={user ? `Account for ${user.name}` : 'Sign in or create an account'}><UserRound size={19} /><span>{user ? 'Account' : 'Sign in'}</span></Link>
      <Link className="bag-link" to="/cart" aria-label={`Shopping cart, ${itemCount} items`}><ShoppingBag size={20} />{itemCount > 0 && <span className="cart-count" key={itemCount}>{count}</span>}</Link>
      <button className="menu-toggle" type="button" aria-label={menuOpen ? 'Close navigation' : 'Open navigation'} aria-expanded={menuOpen} aria-controls="main-navigation" onClick={() => setMenuOpen((open) => !open)}>{menuOpen ? <X size={20} /> : <Menu size={20} />}</button>
    </header>
    {notice && <div className="cart-toast" role="status">{notice}</div>}
    <main className="route-stage">{children}</main>
    {isHome ? <HomepageFooter /> : <footer className="site-footer">
      <div className="footer-brand"><img src="/yomart_gold_mark.png" alt="" /><div><strong>YoMart</strong><span>Thoughtful finds, clearly presented.</span></div></div>
      <RetailerContacts placement="storefront_footer" className="footer-contacts" />
      <p>Browse product details from the YoMart catalog.</p>
      <Link to="/products">Explore the catalog <ArrowRight size={16} /></Link>
      <Link to="/collections">Explore collections <ArrowRight size={16} /></Link>
      <div className="footer-legal-links"><a href="/privacy-policy.html">Privacy policy</a><a href="/account-deletion.html">Account deletion</a></div>
    </footer>}
  </div>;
}
