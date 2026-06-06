import { useEffect, useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import api from "../api/client";

const ProductDetail = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const { cartItems, addToCart, updateQuantity } = useCart();
  const navigate = useNavigate();

  const handleDelete = async () => {
    if (!window.confirm("Are you sure you want to delete this product?")) return;
    try {
      const token = localStorage.getItem("token");
      await api.delete(`/products/${product._id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      navigate("/", { state: { message: "Product deleted successfully!" } });
    } catch (err) {
      console.error("Delete failed:", err);
      alert("Failed to delete product");
    }
  };
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [paymentLoading, setPaymentLoading] = useState(false);
  const [paymentStatus, setPaymentStatus] = useState("");
  const [editing, setEditing] = useState(false);
  const [editName, setEditName] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editPrice, setEditPrice] = useState("");
  const [editImage, setEditImage] = useState(null);
  const [editImagePreview, setEditImagePreview] = useState(null);
  const [editLoading, setEditLoading] = useState(false);
  const [editStatus, setEditStatus] = useState("");
  const [currentImageIndex, setCurrentImageIndex] = useState(0);

  // Review state
  const [reviews, setReviews] = useState([]);
  const [averageRating, setAverageRating] = useState(0);
  const [totalReviews, setTotalReviews] = useState(0);
  const [reviewsLoading, setReviewsLoading] = useState(true);
  const [reviewComment, setReviewComment] = useState("");
  const [reviewRating, setReviewRating] = useState(5);
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewStatus, setReviewStatus] = useState("");
  const [userReview, setUserReview] = useState(null);

  const fetchReviews = async () => {
    try {
      const { data } = await api.get(`/reviews/product/${id}`);
      if (data.success) {
        setReviews(data.reviews);
        setAverageRating(data.averageRating);
        setTotalReviews(data.totalReviews);
        // Check if current user has already reviewed
        if (user) {
          const existing = data.reviews.find(r => r.userId === user.id);
          if (existing) {
            setUserReview(existing);
            setReviewRating(existing.rating);
            setReviewComment(existing.comment);
          }
        }
      }
    } catch (err) {
      console.error("Failed to load reviews:", err);
    } finally {
      setReviewsLoading(false);
    }
  };

  useEffect(() => {
    const fetchProduct = async () => {
      try {
        const { data } = await api.get(`/products/${id}`);
        setProduct(data.product);
      } catch (err) {
        setError("Failed to load product details");
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchProduct();
    fetchReviews();
  }, [id, user]);

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (!user) {
      navigate("/login");
      return;
    }
    setSubmittingReview(true);
    setReviewStatus("");

    try {
      const token = localStorage.getItem("token");
      if (userReview) {
        // Update existing review
        const { data } = await api.put(`/reviews/${userReview._id}`, {
          rating: reviewRating,
          comment: reviewComment,
        }, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (data.success) {
          setReviewStatus("Review updated successfully!");
          fetchReviews();
        } else {
          setReviewStatus(data.message || "Failed to update review");
        }
      } else {
        // Add new review
        const { data } = await api.post("/reviews", {
          productId: id,
          rating: reviewRating,
          comment: reviewComment,
        }, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (data.success) {
          setReviewStatus("Review added successfully!");
          setReviewComment("");
          setReviewRating(5);
          fetchReviews();
        } else {
          setReviewStatus(data.message || "Failed to add review");
        }
      }
    } catch (err) {
      setReviewStatus(err.response?.data?.message || "Failed to submit review");
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleDeleteReview = async (reviewId) => {
    if (!window.confirm("Are you sure you want to delete your review?")) return;
    try {
      const token = localStorage.getItem("token");
      const { data } = await api.delete(`/reviews/${reviewId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (data.success) {
        setUserReview(null);
        setReviewComment("");
        setReviewRating(5);
        setReviewStatus("Review deleted successfully!");
        fetchReviews();
      }
    } catch (err) {
      console.error("Failed to delete review:", err);
    }
  };

  const renderStars = (rating, size = 16) => {
    return (
      <div className="star-rating" style={{ display: "flex", gap: "2px" }}>
        {[1, 2, 3, 4, 5].map((star) => (
          <svg
            key={star}
            width={size}
            height={size}
            viewBox="0 0 24 24"
            fill={star <= rating ? "#FFD700" : "none"}
            stroke={star <= rating ? "#FFD700" : "currentColor"}
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
          </svg>
        ))}
      </div>
    );
  };

  const cartItem = product ? cartItems.find((item) => item._id === product._id) : null;
  const isOwner = user && product && user.id === product.userId;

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

  const handleBuy = async () => {
    if (!user) {
      navigate("/login");
      return;
    }

    setPaymentLoading(true);
    setPaymentStatus("");

    try {
      const scriptLoaded = await loadRazorpayScript();
      if (!scriptLoaded) {
        setPaymentStatus("Failed to load Razorpay SDK. Please check your internet connection.");
        setPaymentLoading(false);
        return;
      }

      const orderResponse = await api.post("/payment/create-order", {
        amount: product.price,
        productId: product._id,
      });

      const { orderId, amount: orderAmount, currency, key } = orderResponse.data;

      const options = {
        key,
        amount: orderAmount,
        currency,
        name: "A&L",
        description: `Buying: ${product.name}`,
        order_id: orderId,
        handler: async function (response) {
          try {
            const verifyResponse = await api.post("/payment/verify", {
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
              amount: product.price,
              productId: product._id,
              productName: product.name,
            });

            if (verifyResponse.data.success) {
              setPaymentStatus(
                "Payment successful! You have purchased this product. Payment ID: " +
                  response.razorpay_payment_id
              );
            } else {
              setPaymentStatus("Payment verification failed");
            }
          } catch (error) {
            console.error("Verification error:", error);
            setPaymentStatus(
              "Payment verification failed: " +
                (error.response?.data?.message || error.message)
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
      console.error("Payment error:", error);
      setPaymentStatus(error.response?.data?.message || error.message);
      setPaymentLoading(false);
    }
  };

  const startEditing = () => {
    setEditName(product.name);
    setEditDescription(product.description);
    setEditPrice(product.price.toString());
    setEditImage(null);
    setEditImagePreview(null);
    setEditStatus("");
    setEditing(true);
  };

  const handleEditImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setEditImage(file);
      const reader = new FileReader();
      reader.onloadend = () => setEditImagePreview(reader.result);
      reader.readAsDataURL(file);
    }
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    setEditLoading(true);
    setEditStatus("");

    const token = localStorage.getItem("token");

    try {
      const formData = new FormData();
      formData.append("name", editName);
      formData.append("description", editDescription);
      formData.append("price", editPrice);
      if (editImage) formData.append("image", editImage);

      const response = await fetch(`/api/products/${product._id}`, {
        method: "PUT",
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      });

      const data = await response.json();
      if (data.success) {
        setProduct(data.product);
        setEditing(false);
        setEditStatus("Product updated successfully!");
      } else {
        setEditStatus(data.message || "Failed to update product");
      }
    } catch (err) {
      setEditStatus("Failed to update product");
    } finally {
      setEditLoading(false);
    }
  };

  const formatPrice = (price) => {
    return `₹${Number(price).toLocaleString("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  };

  if (loading) {
    return (
      <div className="product-detail-page">
        <div className="products-loading"><p>Loading product...</p></div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="product-detail-page">
        <div className="products-error">
          <p>{error || "Product not found"}</p>
          <Link to="/" className="secondary-button" style={{ textDecoration: "none", display: "inline-block" }}>Back to Home</Link>
        </div>
      </div>
    );
  }

  if (editing) {
    return (
      <div className="product-detail-page">
        <Link to={`/product/${product._id}`} className="back-link" onClick={() => setEditing(false)}>
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <path d="M10 12L6 8l4-4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
          Cancel Editing
        </Link>
        <div className="edit-product-container">
          <h1>Edit Product</h1>
          <form className="add-product-form" onSubmit={handleEditSubmit}>
            <div className="form-group">
              <label>Product Name</label>
              <input type="text" value={editName} onChange={(e) => setEditName(e.target.value)} required disabled={editLoading} />
            </div>
            <div className="form-group">
              <label>Description</label>
              <textarea value={editDescription} onChange={(e) => setEditDescription(e.target.value)} required disabled={editLoading} rows="4" />
            </div>
            <div className="form-group">
              <label>Price (₹)</label>
              <input type="number" value={editPrice} onChange={(e) => setEditPrice(e.target.value)} required min="0" step="0.01" disabled={editLoading} />
            </div>
            <div className="form-group">
              <label>Product Image (optional)</label>
              <input type="file" accept="image/jpeg,image/jpg,image/png,image/gif,image/webp" onChange={handleEditImageChange} disabled={editLoading} />
              {editImagePreview && (
                <div className="image-preview"><img src={editImagePreview} alt="Preview" /></div>
              )}
            </div>
            <button type="submit" className="pay-button" disabled={editLoading}>
              {editLoading ? "Saving..." : "Save Changes"}
            </button>
          </form>
          {editStatus && (
            <p className={`add-product-status ${editStatus.includes("successfully") ? "success" : "error"}`}>{editStatus}</p>
          )}
        </div>
      </div>
    );
  }

  const detailImages = (product.images && product.images.length > 0) ? product.images : [product.image];

  const goToPrevImage = () => {
    setCurrentImageIndex((prev) => (prev === 0 ? detailImages.length - 1 : prev - 1));
  };

  const goToNextImage = () => {
    setCurrentImageIndex((prev) => (prev === detailImages.length - 1 ? 0 : prev + 1));
  };

  return (
    <div className="product-detail-page">
      <Link to="/" className="back-link">
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
          <path d="M10 12L6 8l4-4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
        Back to Products
      </Link>

      {isOwner && (
        <div className="product-owner-actions">
          <button className="edit-product-btn" onClick={startEditing}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
              <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
            Edit
          </button>
          <button className="delete-product-btn" onClick={handleDelete}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
              <path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
            Delete
          </button>
        </div>
      )}

      <div className="product-detail-card">
        <div className="product-detail-image-wrapper">
          <img
            src={detailImages[currentImageIndex]}
            alt={product.name}
            className="product-detail-image"
            onError={(e) => {
              e.target.onerror = null;
              e.target.src = "https://via.placeholder.com/500x400?text=No+Image";
            }}
          />
          {detailImages.length > 1 && (
            <>
              <button className="detail-carousel-arrow detail-carousel-arrow-left" onClick={goToPrevImage}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                  <path d="M15 18l-6-6 6-6" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </button>
              <button className="detail-carousel-arrow detail-carousel-arrow-right" onClick={goToNextImage}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                  <path d="M9 18l6-6-6-6" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </button>
              <div className="detail-carousel-dots">
                {detailImages.map((_, idx) => (
                  <button
                    key={idx}
                    className={`detail-carousel-dot ${idx === currentImageIndex ? "active" : ""}`}
                    onClick={() => setCurrentImageIndex(idx)}
                  />
                ))}
              </div>
            </>
          )}
        </div>
        <div className="product-detail-info">
          <h1 className="product-detail-name">{product.name}</h1>
          <p className="product-detail-price">{formatPrice(product.price)}</p>
          <div className="product-detail-seller">
            <span className="seller-label">Sold by</span>
            <span className="seller-name">{product.username}</span>
            {isOwner && <span className="owner-badge">You</span>}
          </div>
          <div className="product-detail-description-section">
            <h3>Description</h3>
            <p className="product-detail-description">{product.description}</p>
          </div>

          <div className="product-detail-actions">
            {!isOwner && !cartItem ? (
              <button
                className="add-to-cart-detail-btn"
                onClick={() => addToCart(product)}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                  <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                  <path d="M16 10a4 4 0 0 1-8 0" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
                </svg>
                Add to Cart
              </button>
            ) : !isOwner && cartItem ? (
              <div className="detail-cart-qty">
                <button className="qty-btn" onClick={() => updateQuantity(product._id, cartItem.quantity - 1)}>-</button>
                <span className="qty-value">{cartItem.quantity}</span>
                <button className="qty-btn" onClick={() => updateQuantity(product._id, cartItem.quantity + 1)}>+</button>
                <span className="cart-added-label">in cart</span>
              </div>
            ) : null}

            {!isOwner && (
              <button className="buy-now-detail-btn" onClick={handleBuy} disabled={paymentLoading}>
                {paymentLoading ? (
                  <span className="btn-loading"><span className="spinner" />Processing...</span>
                ) : (
                  <span className="buy-button-content">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                      <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                      <path d="M16 10a4 4 0 0 1-8 0" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
                    </svg>
                    Buy Now - {formatPrice(product.price)}
                  </span>
                )}
              </button>
            )}
          </div>

          {paymentStatus && (
            <p className={`payment-status ${paymentStatus.toLowerCase().includes("successful") ? "success" : "error"}`}>
              {paymentStatus}
            </p>
          )}
        </div>
      </div>

      {/* Reviews Section */}
      <div className="product-reviews-section">
        <h2 className="reviews-section-title">Reviews</h2>
        
        {/* Average Rating Display */}
        <div className="average-rating-display">
          {renderStars(Math.round(averageRating), 24)}
          <span className="average-rating-value">{averageRating}</span>
          <span className="total-reviews-count">({totalReviews} {totalReviews === 1 ? "review" : "reviews"})</span>
        </div>

        {/* Review Submission Form */}
        {user && !isOwner && (
          <div className="review-form-container">
            <h3>{userReview ? "Update Your Review" : "Write a Review"}</h3>
            <form className="review-form" onSubmit={handleSubmitReview}>
              <div className="form-group">
                <label>Rating</label>
                <div className="rating-select">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      className={`star-btn ${star <= reviewRating ? "active" : ""}`}
                      onClick={() => setReviewRating(star)}
                    >
                      <svg
                        width="24"
                        height="24"
                        viewBox="0 0 24 24"
                        fill={star <= reviewRating ? "#FFD700" : "none"}
                        stroke={star <= reviewRating ? "#FFD700" : "currentColor"}
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                      </svg>
                    </button>
                  ))}
                </div>
              </div>
              <div className="form-group">
                <label>Your Review</label>
                <textarea
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  required
                  rows="3"
                  placeholder="Share your experience with this product..."
                  disabled={submittingReview}
                />
              </div>
              <button type="submit" className="submit-review-btn" disabled={submittingReview}>
                {submittingReview ? "Submitting..." : userReview ? "Update Review" : "Submit Review"}
              </button>
              {userReview && (
                <button
                  type="button"
                  className="delete-review-btn"
                  onClick={() => handleDeleteReview(userReview._id)}
                  disabled={submittingReview}
                >
                  Delete Review
                </button>
              )}
            </form>
            {reviewStatus && (
              <p className={`review-status ${reviewStatus.includes("successfully") ? "success" : "error"}`}>
                {reviewStatus}
              </p>
            )}
          </div>
        )}

        {!user && (
          <div className="login-to-review">
            <p>Please <Link to="/login">login</Link> to write a review.</p>
          </div>
        )}

        {/* Reviews List */}
        <div className="reviews-list">
          {reviewsLoading ? (
            <p className="reviews-loading">Loading reviews...</p>
          ) : reviews.length === 0 ? (
            <p className="no-reviews">No reviews yet. Be the first to review this product!</p>
          ) : (
            reviews.map((review) => (
              <div key={review._id} className="review-card">
                <div className="review-header">
                  <span className="review-username">{review.username}</span>
                  {renderStars(review.rating, 16)}
                </div>
                <p className="review-comment">{review.comment}</p>
                <span className="review-date">
                  {new Date(review.createdAt).toLocaleDateString("en-IN", {
                    year: "numeric",
                    month: "short",
                    day: "numeric",
                  })}
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default ProductDetail;
