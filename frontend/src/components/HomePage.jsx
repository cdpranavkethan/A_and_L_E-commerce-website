import { useEffect, useMemo, useState, useCallback } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import api from "../api/client";

const ProductImageCarousel = ({ product }) => {
  const images = (product.images && product.images.length > 0) ? product.images : [product.image];
  const [currentIndex, setCurrentIndex] = useState(0);

  const goToPrev = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    setCurrentIndex((prev) => (prev === 0 ? images.length - 1 : prev - 1));
  }, [images.length]);

  const goToNext = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    setCurrentIndex((prev) => (prev === images.length - 1 ? 0 : prev + 1));
  }, [images.length]);

  return (
    <div className="product-image-carousel">
      <div className="product-image-wrapper">
        <img
          src={images[currentIndex]}
          alt={product.name}
          className="product-image"
          onError={(e) => {
            e.target.onerror = null;
            e.target.src = "https://via.placeholder.com/300x200?text=No+Image";
          }}
        />
        {images.length > 1 && (
          <>
            <button className="carousel-arrow carousel-arrow-left" onClick={goToPrev}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
                <path d="M15 18l-6-6 6-6" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </button>
            <button className="carousel-arrow carousel-arrow-right" onClick={goToNext}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
                <path d="M9 18l6-6-6-6" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </button>
            <div className="carousel-dots">
              {images.map((_, idx) => (
                <span key={idx} className={`carousel-dot ${idx === currentIndex ? "active" : ""}`} />
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
};

const HomePage = () => {
  const { user } = useAuth();
  const { cartItems, addToCart, updateQuantity, removeFromCart: removeCartItem } = useCart();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchQuery, setSearchQuery] = useState("");

  const filteredProducts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return products;

    return products.filter((product) => {
      const name = (product.name || "").toLowerCase();
      const description = (product.description || "").toLowerCase();
      const username = (product.username || "").toLowerCase();
      const price = String(product.price ?? "");
      return (
        name.includes(query) ||
        description.includes(query) ||
        username.includes(query) ||
        price.includes(query)
      );
    });
  }, [products, searchQuery]);

  const fetchProducts = async () => {
    try {
      setLoading(true);
      const { data } = await api.get("/products");
      setProducts(data.products);
    } catch (err) {
      setError("Failed to load products");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  const handleDelete = async (productId) => {
    if (!window.confirm("Are you sure you want to delete this product?")) return;
    try {
      await api.delete(`/products/${productId}`);
      setProducts((prev) => prev.filter((p) => p._id !== productId));
    } catch (err) {
      console.error("Delete failed:", err);
      alert("Failed to delete product");
    }
  };

  const formatPrice = (price) => {
    return `₹${Number(price).toLocaleString("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  };

  return (
    <div className="home-container">
      <div className="home-header">
        <h1>Welcome to A&L</h1>
        <p>Discover amazing products from our community</p>
        <div className="home-search">
          <svg className="home-search-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="2" />
            <path d="M20 20l-3-3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
          <input
            type="search"
            className="home-search-input"
            placeholder="Search products by name, description, or seller..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            aria-label="Search products"
          />
          {searchQuery && (
            <button
              type="button"
              className="home-search-clear"
              onClick={() => setSearchQuery("")}
              aria-label="Clear search"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path d="M6 6l12 12M6 18L18 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              </svg>
            </button>
          )}
        </div>
      </div>

      {loading && (
        <div className="products-loading">
          <p>Loading products...</p>
        </div>
      )}

      {error && (
        <div className="products-error">
          <p>{error}</p>
          <button className="secondary-button" onClick={fetchProducts}>
            Retry
          </button>
        </div>
      )}

      {!loading && !error && products.length === 0 && (
        <div className="products-empty">
          <h2>No products yet</h2>
          <p>Be the first to add a product!</p>
        </div>
      )}

      {!loading && !error && products.length > 0 && filteredProducts.length === 0 && (
        <div className="products-empty">
          <h2>No products found</h2>
          <p>No results for &ldquo;{searchQuery.trim()}&rdquo;</p>
          <button className="secondary-button" onClick={() => setSearchQuery("")}>
            Clear search
          </button>
        </div>
      )}

      {!loading && !error && filteredProducts.length > 0 && (
        <div className="products-grid">
          {filteredProducts.map((product) => {
            const cartItem = cartItems.find((item) => item._id === product._id);
            return (
              <div key={product._id} className="product-card-wrapper">
                <div className="product-card">
                  <Link to={`/product/${product._id}`} className="product-card-link">
                    <ProductImageCarousel product={product} />
                    <div className="product-info">
                      <h3 className="product-name">{product.name}</h3>
                      <p className="product-price">{formatPrice(product.price)}</p>
                      <p className="product-description">{product.description}</p>
                      <p className="product-seller">
                        Added by <strong>{product.username}</strong>
                      </p>
                    </div>
                  </Link>
                  <div className="product-card-footer">
                    {cartItem ? (
                      <div className="cart-qty-inline">
                        <button
                          className="qty-btn"
                          onClick={(e) => {
                            e.preventDefault();
                            updateQuantity(product._id, cartItem.quantity - 1);
                          }}
                        >
                          -
                        </button>
                        <span className="qty-value">{cartItem.quantity}</span>
                        <button
                          className="qty-btn"
                          onClick={(e) => {
                            e.preventDefault();
                            updateQuantity(product._id, cartItem.quantity + 1);
                          }}
                        >
                          +
                        </button>
                        <span className="cart-added-label">added to cart</span>
                      </div>
                    ) : (
                      <button
                        className="add-to-cart-btn"
                        onClick={(e) => {
                          e.preventDefault();
                          addToCart(product);
                        }}
                      >
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                          <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                          <path d="M16 10a4 4 0 0 1-8 0" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
                        </svg>
                        Add to Cart
                      </button>
                    )}
                    {user && user.id === product.userId && (
                      <span className="owner-badge">Your Product</span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default HomePage;