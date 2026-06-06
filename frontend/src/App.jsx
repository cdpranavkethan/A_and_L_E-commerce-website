import { useState } from "react";
import { Routes, Route, Link, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "./context/AuthContext";
import { useCart } from "./context/CartContext";
import HomePage from "./components/HomePage";
import AddProduct from "./components/AddProduct";
import Login from "./components/Login";
import Signup from "./components/Signup";
import Profile from "./components/Profile";
import ProductDetail from "./components/ProductDetail";
import Cart from "./components/Cart";
import ThemeToggle from "./components/ThemeToggle";

function App() {
  const { user, logout } = useAuth();
  const { cartCount } = useCart();
  const navigate = useNavigate();
  const location = useLocation();
  const [profileOpen, setProfileOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLogout = () => {
    setProfileOpen(false);
    logout();
    navigate("/");
  };

  const isActive = (path) => (location.pathname === path ? "active" : "");

  const closeMobileMenu = () => setMobileMenuOpen(false);

  return (
    <div>
      <header className="navbar">
        <div className="navbar-inner">
          <Link to="/" className="brand" onClick={closeMobileMenu}>
            A&L
          </Link>
          
          {/* Mobile Menu Toggle Button */}
          <button 
            type="button" 
            className="mobile-menu-toggle"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label="Toggle menu"
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
              {mobileMenuOpen ? (
                <path d="M6 6l12 12M6 18L18 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
              ) : (
                <path d="M4 6h16M4 12h16M4 18h16" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
              )}
            </svg>
          </button>
          
          <nav className={`nav-links ${mobileMenuOpen ? 'open' : ''}`}>
            <Link to="/" className={isActive("/")} onClick={closeMobileMenu}>
              Home
            </Link>
            <Link to="/cart" className={`cart-icon-link ${isActive("/cart")}`} onClick={closeMobileMenu}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                <path d="M16 10a4 4 0 0 1-8 0" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
              </svg>
              <span className="cart-link-text">Cart</span>
              {cartCount > 0 && <span className="cart-badge">{cartCount}</span>}
            </Link>
            {user ? (
              <>
                <Link to="/add-product" className={isActive("/add-product")} onClick={closeMobileMenu}>
                  Add Product
                </Link>
                <div className="profile-dropdown">
                  <button
                    type="button"
                    className="profile-trigger"
                    onClick={() => setProfileOpen((prev) => !prev)}
                    onBlur={() => setTimeout(() => setProfileOpen(false), 150)}
                  >
                    <span className="profile-avatar">
                      {user.username.charAt(0).toUpperCase()}
                    </span>
                    <span className="profile-name">{user.username}</span>
                    <svg
                      className={`chevron ${profileOpen ? "open" : ""}`}
                      width="12"
                      height="12"
                      viewBox="0 0 12 12"
                      fill="none"
                    >
                      <path
                        d="M3 5L6 8L9 5"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </button>
                  {profileOpen && (
                    <div className="dropdown-menu">
                      <Link
                        to="/profile"
                        className="dropdown-item"
                        onClick={() => { setProfileOpen(false); closeMobileMenu(); }}
                      >
                        <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                          <circle cx="8" cy="5" r="3" stroke="currentColor" strokeWidth="1.5"/>
                          <path d="M2 14c0-3.3 2.7-6 6-6s6 2.7 6 6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
                        </svg>
                        Profile
                      </Link>
                      <button
                        type="button"
                        className="dropdown-item"
                        onClick={handleLogout}
                      >
                        <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                          <path d="M6 2H3a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
                          <path d="M11 11l3-3-3-3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                          <path d="M14 8H6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
                        </svg>
                        Logout
                      </button>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <>
                <Link to="/login" className={isActive("/login")} onClick={closeMobileMenu}>
                  Login
                </Link>
                <Link to="/signup" className={isActive("/signup")} onClick={closeMobileMenu}>
                  Sign Up
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>

      <main className="page-content">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/product/:id" element={<ProductDetail />} />
          <Route path="/add-product" element={<AddProduct />} />
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/cart" element={<Cart />} />
        </Routes>
      </main>

      <ThemeToggle />
    </div>
  );
}

export default App;
