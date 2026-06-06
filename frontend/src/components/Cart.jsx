import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useCart } from "../context/CartContext";
import { useAuth } from "../context/AuthContext";
import api from "../api/client";

const Cart = () => {
  const { cartItems, removeFromCart, updateQuantity, clearCart, cartTotal, cartCount } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [paymentLoading, setPaymentLoading] = useState(false);
  const [paymentStatus, setPaymentStatus] = useState("");

  const loadRazorpayScript = () => {
    return new Promise((resolve) => {
      if (window.Razorpay) {
        resolve(true);
        return;
      }
      const script = document.createElement("script");
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });
  };

  const handleCheckout = async () => {
    if (!user) {
      navigate("/login");
      return;
    }

    if (cartItems.length === 0) return;

    setPaymentLoading(true);
    setPaymentStatus("");

    try {
      const scriptLoaded = await loadRazorpayScript();
      if (!scriptLoaded) {
        setPaymentStatus("Failed to load Razorpay SDK");
        setPaymentLoading(false);
        return;
      }

      const orderResponse = await api.post("/payment/create-order", {
        amount: cartTotal,
      });

      const { orderId, amount: orderAmount, currency, key } = orderResponse.data;

      const options = {
        key,
        amount: orderAmount,
        currency,
        name: "A&L",
        description: `Cart checkout (${cartCount} items)`,
        order_id: orderId,
        handler: async function (response) {
          try {
            const cartItemsData = cartItems.map((item) => ({
              productId: item._id,
              productName: item.name,
              quantity: item.quantity,
              price: item.price,
            }));

            await api.post("/payment/verify", {
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
              amount: cartTotal,
              productName: `Cart (${cartItems.length} items)`,
              items: cartItemsData,
            });

            setPaymentStatus(
              "Payment successful! Your order has been placed. Payment ID: " +
                response.razorpay_payment_id
            );
            clearCart();
            setTimeout(() => navigate("/"), 2000);
          } catch (error) {
            console.error("Verification error:", error);
            setPaymentStatus(
              "Payment verification failed: " + (error.response?.data?.message || error.message)
            );
          }
          setPaymentLoading(false);
        },
        prefill: {
          name: user.username,
          email: user.email,
        },
        theme: {
          color: "#3399cc",
        },
        modal: {
          ondismiss: function () {
            setPaymentStatus("Payment cancelled");
            setPaymentLoading(false);
          },
        },
      };

      const razorpay = new window.Razorpay(options);
      razorpay.open();
    } catch (error) {
      console.error("Checkout error:", error);
      setPaymentStatus(error.response?.data?.message || error.message);
      setPaymentLoading(false);
    }
  };

  const formatPrice = (price) => {
    return `₹${Number(price).toLocaleString("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  };

  if (cartItems.length === 0) {
    return (
      <div className="cart-page">
        <div className="cart-empty">
          <div className="cart-empty-icon">
            <svg width="64" height="64" viewBox="0 0 24 24" fill="none">
              <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              <path d="M16 10a4 4 0 0 1-8 0" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
            </svg>
          </div>
          <h2>Your cart is empty</h2>
          <p>Browse products and add items to your cart</p>
          <Link to="/" className="pay-button" style={{ textDecoration: "none", display: "inline-block" }}>
            Browse Products
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="cart-page">
      <div className="cart-header">
        <h1>Shopping Cart ({cartCount} items)</h1>
        <button className="secondary-button" onClick={clearCart}>
          Clear Cart
        </button>
      </div>

      <div className="cart-layout">
        <div className="cart-items">
          {cartItems.map((item) => (
            <div key={item._id} className="cart-item">
              <div className="cart-item-image-wrapper">
                <img
                  src={item.image}
                  alt={item.name}
                  className="cart-item-image"
                  onError={(e) => {
                    e.target.onerror = null;
                    e.target.src = "https://via.placeholder.com/100?text=No+Image";
                  }}
                />
              </div>
              <div className="cart-item-details">
                <Link to={`/product/${item._id}`} className="cart-item-name">
                  {item.name}
                </Link>
                <p className="cart-item-price">{formatPrice(item.price)}</p>
                <p className="cart-item-seller">Sold by {item.username}</p>
              </div>
              <div className="cart-item-quantity">
                <button
                  className="qty-btn"
                  onClick={() => updateQuantity(item._id, item.quantity - 1)}
                >
                  -
                </button>
                <span className="qty-value">{item.quantity}</span>
                <button
                  className="qty-btn"
                  onClick={() => updateQuantity(item._id, item.quantity + 1)}
                >
                  +
                </button>
              </div>
              <div className="cart-item-total">
                <p className="cart-item-total-price">
                  {formatPrice(item.price * item.quantity)}
                </p>
              </div>
              <button
                className="cart-item-remove"
                onClick={() => removeFromCart(item._id)}
                title="Remove item"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                  <path d="M3 6h18" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
                  <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
                  <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
                  <path d="M10 11v6" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
                  <path d="M14 11v6" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
                </svg>
              </button>
            </div>
          ))}
        </div>

        <div className="cart-summary">
          <h3>Order Summary</h3>
          <div className="cart-summary-row">
            <span>Items ({cartCount})</span>
            <span>{formatPrice(cartTotal)}</span>
          </div>
          <div className="cart-summary-row">
            <span>Shipping</span>
            <span className="cart-free-shipping">FREE</span>
          </div>
          <div className="cart-summary-divider" />
          <div className="cart-summary-row cart-summary-total">
            <span>Total</span>
            <span>{formatPrice(cartTotal)}</span>
          </div>
          <button
            className="checkout-button"
            onClick={handleCheckout}
            disabled={paymentLoading}
          >
            {paymentLoading ? (
              <span className="btn-loading">
                <span className="spinner" />
                Processing...
              </span>
            ) : (
              `Proceed to Checkout - ${formatPrice(cartTotal)}`
            )}
          </button>
          {paymentStatus && (
            <p className={`payment-status ${paymentStatus.toLowerCase().includes("successful") ? "success" : "error"}`}>
              {paymentStatus}
            </p>
          )}
          <Link to="/" className="cart-continue-shopping">
            Continue Shopping
          </Link>
        </div>
      </div>
    </div>
  );
};

export default Cart;