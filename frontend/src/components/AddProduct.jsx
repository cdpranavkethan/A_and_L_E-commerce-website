import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const AddProduct = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [images, setImages] = useState([]);
  const [imagePreviews, setImagePreviews] = useState([]);
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState("");

  if (!user) {
    return (
      <div className="add-product-container">
        <div className="auth-required">
          <h2>Login Required</h2>
          <p>You need to be logged in to add products.</p>
          <button className="pay-button" onClick={() => navigate("/login")}>
            Go to Login
          </button>
        </div>
      </div>
    );
  }

  const handleImageChange = (e) => {
    const files = Array.from(e.target.files);
    if (files.length === 0) return;

    const newImages = [...images, ...files].slice(0, 10);
    setImages(newImages);

    const newPreviews = [];
    newImages.forEach((file) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        newPreviews.push(reader.result);
        if (newPreviews.length === newImages.length) {
          setImagePreviews([...newPreviews]);
        }
      };
      reader.readAsDataURL(file);
    });
  };

  const removeImage = (index) => {
    const newImages = images.filter((_, i) => i !== index);
    const newPreviews = imagePreviews.filter((_, i) => i !== index);
    setImages(newImages);
    setImagePreviews(newPreviews);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setLoading(true);
    setStatus("");

    if (!name || !description || !price || images.length === 0) {
      setStatus("All fields including at least one image are required");
      setLoading(false);
      return;
    }

    if (Number(price) <= 0) {
      setStatus("Price must be greater than 0");
      setLoading(false);
      return;
    }

    const token = localStorage.getItem("token");

    try {
      const formData = new FormData();
      formData.append("name", name);
      formData.append("description", description);
      formData.append("price", price);
      images.forEach((image) => {
        formData.append("images", image);
      });

      const response = await fetch("/api/products", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      });

      const data = await response.json();

      if (data.success) {
        setStatus("Product added successfully!");
        setName("");
        setDescription("");
        setPrice("");
        setImages([]);
        setImagePreviews([]);
        setTimeout(() => navigate("/"), 1500);
      } else {
        setStatus(data.message || "Failed to add product");
      }
    } catch (error) {
      setStatus("Failed to add product. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="add-product-container">
      <h1>Add a Product</h1>
      <p className="add-product-subtitle">
        Share your product with the A&L community
      </p>

      <form className="add-product-form" onSubmit={handleSubmit}>
        <div className="form-group">
          <label htmlFor="product-name">Product Name</label>
          <input
            id="product-name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Enter product name"
            required
            disabled={loading}
          />
        </div>

        <div className="form-group">
          <label htmlFor="product-description">Description</label>
          <textarea
            id="product-description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe your product..."
            required
            disabled={loading}
            rows="4"
          />
        </div>

        <div className="form-group">
          <label htmlFor="product-price">Price (₹)</label>
          <input
            id="product-price"
            type="number"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            placeholder="Enter price"
            required
            min="0"
            step="0.01"
            disabled={loading}
          />
        </div>

        <div className="form-group">
          <label htmlFor="product-images">
            Product Images {images.length > 0 && `(${images.length}/10)`}
          </label>
          <input
            id="product-images"
            type="file"
            accept="image/jpeg,image/jpg,image/png,image/gif,image/webp"
            multiple
            onChange={handleImageChange}
            disabled={loading || images.length >= 10}
          />
          {imagePreviews.length > 0 && (
            <div className="multi-image-preview">
              {imagePreviews.map((preview, index) => (
                <div key={index} className="multi-image-preview-item">
                  <img src={preview} alt={`Preview ${index + 1}`} />
                  <button
                    type="button"
                    className="multi-image-remove-btn"
                    onClick={() => removeImage(index)}
                    disabled={loading}
                  >
                    ×
                  </button>
                  {index === 0 && <span className="multi-image-main-badge">Main</span>}
                </div>
              ))}
            </div>
          )}
        </div>

        <button type="submit" className="pay-button" disabled={loading}>
          {loading ? "Adding Product..." : "Add Product"}
        </button>
      </form>

      {status && (
        <p
          className={`add-product-status ${
            status.includes("successfully") ? "success" : "error"
          }`}
        >
          {status}
        </p>
      )}
    </div>
  );
};

export default AddProduct;