import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../api/client";
import { useAuth } from "../context/AuthContext";

const Profile = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [payments, setPayments] = useState([]);
  const [myProducts, setMyProducts] = useState([]);
  const [sales, setSales] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!user) {
      setPayments([]);
      setMyProducts([]);
      setSales([]);
      return;
    }

    const fetchData = async () => {
      setLoading(true);
      try {
        // Fetch purchases (what user bought)
        const { data: paymentData } = await api.get(`/payment/by-username/${user.username}`);
        setPayments(paymentData.payments || []);
        
        // Fetch user's added products
        const { data: productsData } = await api.get("/products/my/list");
        setMyProducts(productsData.products || []);
        
        // Fetch sales (who bought user's products)
        try {
          const { data: salesData } = await api.get("/payment/sales");
          setSales(salesData.sales || []);
        } catch {
          setSales([]);
        }
      } catch (_error) {
        setPayments([]);
        setMyProducts([]);
        setSales([]);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [user]);

  const formatPrice = (price) => {
    return `₹${Number(price).toLocaleString("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  };

  // Format date like Amazon/Flipkart
  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  if (!user) {
    return (
      <div className="profile-page">
        <h2>Profile</h2>
        <p>Log in to view your account and payment history.</p>
      </div>
    );
  };

  const getProductId = (itemOrPayment) => {
    if (itemOrPayment.productId && itemOrPayment.productId._id) {
      return itemOrPayment.productId._id;
    }
    return itemOrPayment.productId;
  };

  const getItems = (payment) => {
    // New format: payment has items array
    if (payment.items && payment.items.length > 0) {
      return payment.items;
    }
    // Old format: single productId
    if (payment.productId) {
      return [payment];
    }
    return [];
  };

  // Fetch product details for purchase items to get images
  const getPurchaseProductImage = async (productId) => {
    if (!productId) return null;
    try {
      const response = await api.get(`/products/${productId}`);
      return response.data.product.image;
    } catch {
      return null;
    }
  };

  // Redirect to product detail page
  const handleProductClick = (productId) => {
    if (productId) {
      navigate(`/product/${productId}`);
    }
  };

  // Render purchase card with full details (like Amazon/Flipkart)
  const renderPurchaseCard = (payment) => {
    const items = getItems(payment);
    
    return (
      <div key={payment._id} className="profile-purchase-card">
        {items.length === 1 ? (
          < PurchaseItemCard 
            item={items[0]} 
            payment={payment} 
            formatPrice={formatPrice} 
            formatDate={formatDate}
            getProductImage={getPurchaseProductImage}
            getProductId={getProductId}
            onProductClick={handleProductClick}
          />
        ) : (
          <CartOrderCard 
            items={items} 
            payment={payment} 
            formatPrice={formatPrice} 
            formatDate={formatDate}
            getProductImage={getPurchaseProductImage}
            getProductId={getProductId}
            onProductClick={handleProductClick}
          />
        )}
      </div>
    );
  };

  // Render sales card (who bought user's products)
  const renderSaleCard = (sale) => {
    const productId = sale.productId?._id || sale.productId;
    const productName = sale.productId?.name || sale.productName || "Product";
    const productImage = sale.productId?.image;
    
    return (
      <div key={sale._id} className="purchase-item-card">
        {/* Product Image */}
        <div 
          className="purchase-item-image-wrapper"
          onClick={() => handleProductClick(productId)}
          style={{ cursor: productId ? 'pointer' : 'default' }}
        >
          {productImage ? (
            <img 
              src={productImage} 
              alt={productName}
              className="purchase-item-card-image"
              onError={(e) => { 
                e.target.onerror = null; 
                e.target.src = "https://via.placeholder.com/80?text=No+Image"; 
              }}
            />
          ) : (
            <div className="purchase-item-card-fallback">
              {productName?.charAt(0).toUpperCase() || 'P'}
            </div>
          )}
        </div>
        
        {/* Buyer Info (middle section) */}
        <div className="purchase-item-card-details">
          <div 
            className="purchase-item-card-name-link"
            onClick={() => handleProductClick(productId)}
            style={{ cursor: productId ? 'pointer' : 'default' }}
          >
            <span className="purchase-item-card-name">{productName}</span>
          </div>
          <p className="purchase-item-card-price">{formatPrice(sale.unitPrice)}</p>
          <p className="purchase-item-seller">Buyer: {sale.buyer}</p>
        </div>
        
        {/* Total Price (right section) */}
        <div className="purchase-item-card-total">
          <p className="purchase-item-card-total-price">
            {formatPrice(sale.amount)}
          </p>
        </div>
        
        {/* Footer with payment ID and quantity */}
        <div className="purchase-item-card-footer">
          <span className="purchase-item-card-payment">
            Payment ID: {sale.razorpayPaymentId} • Qty: {sale.quantity} • {formatDate(sale.createdAt)}
          </span>
          {productId && (
            <button 
              type="button" 
              className="purchase-item-card-view-btn"
              onClick={() => handleProductClick(productId)}
            >
              View
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="profile-page">
      {/* Profile Header at Top */}
      <div className="profile-header-card">
        <div className="profile-avatar-large">
          {user.username.charAt(0).toUpperCase()}
        </div>
        <div className="profile-details">
          <h2>{user.username}</h2>
          <p className="profile-email">{user.email}</p>
        </div>
        <button type="button" className="secondary-button" onClick={logout}>
          Log out
        </button>
      </div>

      {/* Three Column Layout */}
      <div className="profile-columns profile-columns-3">
        {/* Column 1: Your Purchases */}
        <div className="profile-column">
          <h3 className="column-title">Your Purchases ({payments.length})</h3>
          
          {loading && <p className="loading-text">Loading...</p>}
          
          {!loading && payments.length === 0 && (
            <div className="empty-state">
              <p>No purchases yet</p>
              <Link to="/" className="browse-link">Browse Products</Link>
            </div>
          )}
          
          {!loading && payments.length > 0 && (
            <div className="purchases-list">
              {payments.map(renderPurchaseCard)}
            </div>
          )}
        </div>

        {/* Column 2: Sales (Who bought my products) */}
        <div className="profile-column">
          <h3 className="column-title">Sales ({sales.length})</h3>
          
          {!loading && sales.length === 0 && (
            <div className="empty-state">
              <p>No sales yet</p>
              <p className="empty-hint">Add products to start selling</p>
            </div>
          )}
          
          {!loading && sales.length > 0 && (
            <div className="purchases-list">
              {sales.map(renderSaleCard)}
            </div>
          )}
        </div>

        {/* Column 3: Added Products */}
        <div className="profile-column">
          <h3 className="column-title">My Products ({myProducts.length})</h3>
          
          {!loading && myProducts.length === 0 && (
            <div className="empty-state">
              <p>No products added yet</p>
              <Link to="/add-product" className="browse-link">Add Product</Link>
            </div>
          )}
          
          {!loading && myProducts.length > 0 && (
            <div className="added-products-list">
              {myProducts.map((product) => (
                <Link key={product._id} to={`/product/${product._id}`} className="added-product-card">
                  <div className="added-product-img">
                    {product.image ? (
                      <img 
                        src={product.image} 
                        alt={product.name}
                        onError={(e) => {
                          e.target.onerror = null;
                          e.target.src = "https://via.placeholder.com/150?text=No+Image";
                        }}
                      />
                    ) : (
                      <div className="img-placeholder">{product.name.charAt(0).toUpperCase()}</div>
                    )}
                  </div>
                  <div className="added-product-details">
                    <span className="added-product-name">{product.name}</span>
                    <span className="added-product-price">{formatPrice(product.price)}</span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// Component for single purchase item - cart-like uniform layout
const PurchaseItemCard = ({ item, payment, formatPrice, formatDate, getProductImage, getProductId, onProductClick }) => {
  const [imgUrl, setImgUrl] = useState(null);
  const [loading, setLoading] = useState(true);
  const productId = getProductId(item);
  
  useEffect(() => {
    const loadImage = async () => {
      if (productId) {
        const img = await getProductImage(productId);
        setImgUrl(img);
      }
      setLoading(false);
    };
    loadImage();
  }, [productId]);

  const qty = item.quantity || 1;

  return (
    <div className="purchase-item-card">
      {/* Product Image - Clickable (left side) */}
      <div 
        className="purchase-item-image-wrapper"
        onClick={() => onProductClick(productId)}
        style={{ cursor: productId ? 'pointer' : 'default' }}
      >
        {loading ? (
          <div className="purchase-item-image-loading"></div>
        ) : imgUrl ? (
          <img 
            src={imgUrl} 
            alt={item.productName}
            className="purchase-item-card-image"
            onError={(e) => { 
              e.target.onerror = null; 
              e.target.src = "https://via.placeholder.com/80?text=No+Image"; 
            }}
          />
        ) : (
          <div className="purchase-item-card-fallback">
            {item.productName?.charAt(0).toUpperCase() || 'P'}
          </div>
        )}
      </div>
      
      {/* Product Details (middle section) */}
      <div className="purchase-item-card-details">
        <div 
          className="purchase-item-card-name-link"
          onClick={() => onProductClick(productId)}
          style={{ cursor: productId ? 'pointer' : 'default' }}
        >
          <span className="purchase-item-card-name">{item.productName || 'Product'}</span>
        </div>
        <p className="purchase-item-card-price">{formatPrice(item.price)}</p>
        <p className="purchase-item-seller">Qty: {qty}</p>
      </div>
      
      {/* Total Price (right section) */}
      <div className="purchase-item-card-total">
        <p className="purchase-item-card-total-price">
          {formatPrice(item.price * qty)}
        </p>
      </div>
      
      {/* Remove/Action Button area - shows payment ID at bottom */}
      <div className="purchase-item-card-footer">
        <span className="purchase-item-card-payment">Payment ID: {payment.razorpayPaymentId}</span>
        {productId && (
          <button 
            type="button" 
            className="purchase-item-card-view-btn"
            onClick={() => onProductClick(productId)}
          >
            View
          </button>
        )}
      </div>
    </div>
  );
};

// Component for cart order (multiple items) - enhanced like Amazon/Flipkart
const CartOrderCard = ({ items, payment, formatPrice, formatDate, getProductImage, getProductId, onProductClick }) => {
  const [images, setImages] = useState({});
  const [loading, setLoading] = useState(true);
  
  useEffect(() => {
    const loadImages = async () => {
      const imgs = {};
      for (const item of items) {
        const pid = getProductId(item);
        if (pid) {
          imgs[pid] = await getProductImage(pid);
        }
      }
      setImages(imgs);
      setLoading(false);
    };
    loadImages();
  }, [items]);
  
  return (
    <div className="amazon-purchase-card">
      {/* Order Status Header */}
      <div className="order-header-row">
        <span className="order-status-badge">ORDER PLACED</span>
        <span className="order-status-date">{formatDate(payment.createdAt)}</span>
        <span className="order-total-label">Total</span>
        <span className="order-total-amount">{formatPrice(payment.amount)}</span>
      </div>
      
      {/* Multiple Items Section */}
      <div className="order-items-grid">
        {items.map((item, idx) => {
          const pid = getProductId(item);
          return (
            <div key={idx} className="order-item-row">
              {/* Product Image - Clickable */}
              <div 
                className="order-item-image-wrapper"
                onClick={() => onProductClick(pid)}
                style={{ cursor: pid ? 'pointer' : 'default' }}
              >
                {loading ? (
                  <div className="order-item-image-skeleton"></div>
                ) : images[pid] ? (
                  <img 
                    src={images[pid]} 
                    alt={item.productName}
                    className="order-item-image"
                    onError={(e) => { e.target.onerror = null; }}
                  />
                ) : (
                  <div className="order-item-image-fallback">
                    {item.productName?.charAt(0).toUpperCase() || 'P'}
                  </div>
                )}
              </div>
              
              {/* Item Details */}
              <div className="order-item-details">
                <div 
                  className="order-item-name-link"
                  onClick={() => onProductClick(pid)}
                  style={{ cursor: pid ? 'pointer' : 'default' }}
                >
                  <span className="order-item-name">{item.productName}</span>
                </div>
                
                <div className="order-item-price-row">
                  <span className="order-item-price">{formatPrice(item.price)} × {item.quantity}</span>
                  <span className="order-item-subtotal">{formatPrice(item.price * item.quantity)}</span>
                </div>
                
                <div className="order-item-quantity">Qty: {item.quantity}</div>
              </div>
              
              {/* View Button */}
              <div className="order-item-action">
                {pid && (
                  <button 
                    type="button" 
                    className="view-product-btn-small"
                    onClick={() => onProductClick(pid)}
                  >
                    View
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
      
      {/* Payment Info Footer */}
      <div className="order-payment-footer">
        <span className="payment-id-label">Payment ID:</span>
        <span className="payment-id-value">{payment.razorpayPaymentId}</span>
      </div>
    </div>
  );
};

export default Profile;
