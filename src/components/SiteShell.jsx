import { ArrowRight, ChevronDown, LogOut, Menu, Search, ShoppingBag, UserRound, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { getCategories } from '../api/catalog.js';
import { useCart } from '../cart/CartContext.jsx';
import { useAuth } from '../auth/AuthContext.jsx';
import { useResource, useRevealOnScroll } from '../hooks.js';
import { HomepageFooter } from './HomepageFooter.jsx';
import { VintageLampSwitch } from './VintageLampSwitch.jsx';
import { readThemePreference, saveThemePreference } from '../theme.js';

export function SiteShell({ children }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [categoriesOpen, setCategoriesOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [scrolled, setScrolled] = useState(false);
  const [theme, setTheme] = useState(readThemePreference);
  const categoryMenuRef = useRef(null);
  const categoryTriggerRef = useRef(null);
  const navigate = useNavigate();
  const location = useLocation();
  const { itemCount, notice } = useCart();
  const { user, logout } = useAuth();
  const categories = useResource((signal) => getCategories({ signal }), 'catalog-categories', 'categories');
  const visibleCategories = (categories.value || []).filter((category) => category?.isActive !== false && category?.active !== false && !/\b(staging|test|demo|sample)\b/i.test(category?.name || ''));
  useRevealOnScroll(location.pathname);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'light' ? '#f4ecdf' : '#08090a');
  }, [theme]);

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

  // Use the browser's View Transition API for a real outgoing + incoming route transition.
  useEffect(() => {
    const onInternalNavigation = (event) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const anchor = event.target instanceof Element ? event.target.closest('a[href]') : null;
      if (!anchor || anchor.target || anchor.hasAttribute('download') || anchor.getAttribute('aria-disabled') === 'true') return;
      const destination = new URL(anchor.href, window.location.href);
      if (destination.origin !== window.location.origin) return;
      const next = `${destination.pathname}${destination.search}${destination.hash}`;
      const current = `${location.pathname}${location.search}${location.hash}`;
      if (next === current || (destination.pathname === location.pathname && destination.search === location.search) || typeof document.startViewTransition !== 'function') return;
      event.preventDefault();
      document.startViewTransition(() => navigate(next));
    };
    document.addEventListener('click', onInternalNavigation, true);
    return () => document.removeEventListener('click', onInternalNavigation, true);
  }, [location.pathname, location.search, location.hash, navigate]);

  // Route changes start at the top; in-page navigation lands on its section.
  useEffect(() => {
    setMenuOpen(false);
    setCategoriesOpen(false);
    if (location.hash) {
      window.requestAnimationFrame(() => document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
    } else {
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    }
  }, [location.pathname, location.hash]);

  useEffect(() => {
    if (!categoriesOpen) return undefined;
    const closeOutside = (event) => {
      if (!categoryMenuRef.current?.contains(event.target)) setCategoriesOpen(false);
    };
    const closeOnEscape = (event) => {
      if (event.key !== 'Escape') return;
      setCategoriesOpen(false);
      categoryTriggerRef.current?.focus();
    };
    document.addEventListener('pointerdown', closeOutside);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('pointerdown', closeOutside);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [categoriesOpen]);

  function submitSearch(event) {
    event.preventDefault();
    navigate(`/products${search.trim() ? `?q=${encodeURIComponent(search.trim())}` : ''}`);
    setMenuOpen(false);
  }
  const count = itemCount > 99 ? '99+' : itemCount;

  function toggleLighting() {
    const next = theme === 'dark' ? 'light' : 'dark';
    const bulb = document.querySelector('.vintage-lamp .lamp-bulb-art');
    const bounds = bulb?.getBoundingClientRect();
    const x = bounds ? bounds.left + bounds.width / 2 : 56;
    const y = bounds ? bounds.top + bounds.height / 2 : 178;
    const root = document.documentElement;
    root.style.setProperty('--theme-wave-x', x + 'px');
    root.style.setProperty('--theme-wave-y', y + 'px');
    const applyTheme = () => {
      setTheme(next);
      saveThemePreference(next);
    };
    if (document.startViewTransition && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      document.startViewTransition(applyTheme);
    } else {
      applyTheme();
    }
  }

  const isHome = location.pathname === '/';
  const isCatalog = location.pathname === '/products';
  const isShopIndex = isCatalog;
  const isCategoryView = isCatalog && Boolean(new URLSearchParams(location.search).get('category'));
  const isShop = (isCatalog || location.pathname.startsWith('/products/')) && !isCategoryView;
  const isCollections = location.pathname === '/collections';
  const isSupport = location.pathname === '/support';
  const isAuth = location.pathname === '/login' || location.pathname === '/register';
  const atmosphereTone = isHome ? 'home' : isCatalog ? 'catalog' : isCollections ? 'collections' : isAuth ? 'auth' : isSupport ? 'support' : 'store';
  return <div className={`site-frame${isHome ? ' home-site-frame' : ''}${isCatalog ? ' catalog-site-frame' : ''}${isShopIndex ? ' shop-index-site-frame' : ''}${isCollections ? ' collections-site-frame' : ''}${isSupport ? ' support-site-frame' : ''}${isAuth ? ' auth-site-frame' : ''}`}>
    <VintageLampSwitch theme={theme} onToggle={toggleLighting} />
    <div className={`site-atmosphere tone-${atmosphereTone}`} aria-hidden="true">
      <span className="site-atmosphere-orbit site-atmosphere-orbit-outer" />
      <span className="site-atmosphere-orbit site-atmosphere-orbit-inner" />
      <span className="site-atmosphere-sweep" />
      <span className="site-atmosphere-glass-ribbon site-atmosphere-glass-ribbon-one" />
      <span className="site-atmosphere-glass-ribbon site-atmosphere-glass-ribbon-two" />
    </div>
    {themeWave > 0 && <span key={themeWave} className="lamp-theme-wave" data-theme={theme} aria-hidden="true" />}
    <header className={scrolled ? 'site-header is-scrolled' : 'site-header'}>
      <Link className="wordmark" to="/" aria-label="YoMart home"><img src="/yomart_gold_mark.png" alt="" /><span>YoMart</span></Link>
      <nav id="main-navigation" className={menuOpen ? 'main-nav is-open' : 'main-nav'} aria-label="Main navigation">
        <NavLink to="/" end>Home</NavLink>
        <Link className={isShop ? 'active' : undefined} aria-current={isShop ? 'page' : undefined} to="/products">Shop</Link>
        <div className={`nav-dropdown${categoriesOpen ? ' is-open' : ''}`} ref={categoryMenuRef} onPointerEnter={() => setCategoriesOpen(true)} onPointerLeave={() => {
          if (!categoryMenuRef.current?.contains(document.activeElement)) setCategoriesOpen(false);
        }}>
          <button className={`nav-dropdown-trigger${(isHome && location.hash === '#categories') || (isCatalog && new URLSearchParams(location.search).has('category')) ? ' active' : ''}`} type="button" aria-expanded={categoriesOpen} aria-controls="category-navigation-panel" ref={categoryTriggerRef} onClick={() => setCategoriesOpen((open) => !open)} onKeyDown={(event) => {
            if (event.key === 'ArrowDown') { event.preventDefault(); setCategoriesOpen(true); requestAnimationFrame(() => categoryMenuRef.current?.querySelector('.nav-dropdown-panel a')?.focus()); }
          }}>
            <span>Categories</span> <ChevronDown size={14} aria-hidden="true" />
          </button>
          <div className="nav-dropdown-panel" id="category-navigation-panel" aria-label="Browse categories" aria-hidden={!categoriesOpen}>
            <div className="nav-dropdown-tab" aria-hidden="true">Browse categories</div>
            <Link className="nav-dropdown-all" to="/#categories" onClick={() => { setCategoriesOpen(false); setMenuOpen(false); }}>All categories <ArrowRight size={15} aria-hidden="true" /></Link>
            {categories.loading ? <span className="nav-dropdown-status">Loading categories…</span> : categories.error ? <span className="nav-dropdown-status">Categories are temporarily unavailable.</span> : visibleCategories.map((category) => <Link key={category._id || category.id} to={`/products?category=${encodeURIComponent(category._id || category.id || '')}`} onClick={() => { setCategoriesOpen(false); setMenuOpen(false); }}>{category.name}</Link>)}
          </div>
        </div>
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
        <button aria-label="Submit search"><Search size={16} aria-hidden="true" /></button>
      </form>
      <Link className="account-link" to={user ? '/account' : '/login'} aria-label={user ? `Account for ${user.name}` : 'Sign in or create an account'}><UserRound size={19} /><span>{user ? 'Account' : 'Sign in'}</span></Link>
      <Link className="bag-link" to="/cart" aria-label={`Shopping cart, ${itemCount} items`}><ShoppingBag size={20} />{itemCount > 0 && <span className="cart-count" key={itemCount}>{count}</span>}</Link>
      <button className="menu-toggle" type="button" aria-label={menuOpen ? 'Close navigation' : 'Open navigation'} aria-expanded={menuOpen} aria-controls="main-navigation" onClick={() => setMenuOpen((open) => !open)}>{menuOpen ? <X size={20} /> : <Menu size={20} />}</button>
    </header>
    {notice && <div className="cart-toast" role="status">{notice}</div>}
    <main className="route-stage" key={location.pathname}>{children}</main>
    <HomepageFooter />
  </div>;
}
