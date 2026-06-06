import { useState } from "react";
import api from "../api/client";
import { useAuth } from "../context/AuthContext";

const RazorpayPayment = () => {
  const { user } = useAuth();
  const [amount, setAmount] = useState("");
  const [loading, setLoading] = useState(false);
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

  const handlePayment = async () => {
    if (!user) {
      setPaymentStatus("Please log in before making a payment.");
      return;
    }

    if (!amount || amount <= 0) {
      setPaymentStatus("Please enter a valid amount");
      return;
    }

    setLoading(true);
    setPaymentStatus("");

    try {
      const scriptLoaded = await loadRazorpayScript();
      if (!scriptLoaded) {
        setPaymentStatus("Failed to load Razorpay SDK. Please check your internet connection.");
        setLoading(false);
        return;
      }

      const orderResponse = await api.post("/payment/create-order", {
        amount: parseFloat(amount),
      });

      const { orderId, amount: orderAmount, currency, key } = orderResponse.data;
      const paidAmount = parseFloat(amount);

      const options = {
        key,
        amount: orderAmount,
        currency,
        name: "PayFlow",
        description: `Payment by ${user.username}`,
        order_id: orderId,
        handler: async function (response) {
          try {
            const verifyResponse = await api.post("/payment/verify", {
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
              amount: paidAmount,
            });

            if (verifyResponse.data.success) {
              setPaymentStatus(
                `Payment successful! Saved for user: ${user.username}. Payment ID: ${response.razorpay_payment_id}`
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
            setPaymentStatus("Payment cancelled by user");
            setLoading(false);
          },
        },
      };

      const razorpay = new window.Razorpay(options);
      razorpay.open();
      setLoading(false);
    } catch (error) {
      console.error("Payment error:", error);
      setPaymentStatus(error.response?.data?.message || error.message);
      setLoading(false);
    }
  };

  if (!user) {
    return (
      <div className="payment-container">
        <h2>Razorpay Payment</h2>
        <p className="auth-hint">Log in or sign up to make a payment. Payments are saved with your username.</p>
      </div>
    );
  }

  return (
    <div className="payment-container">
      <h2>Razorpay Payment</h2>
      <p className="auth-hint">Paying as: <strong>{user.username}</strong> ({user.email})</p>
      <div className="payment-form">
        <div className="form-group">
          <label htmlFor="amount">Amount (₹):</label>
          <input
            type="number"
            id="amount"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="Enter amount"
            min="1"
            disabled={loading}
          />
        </div>
        <button onClick={handlePayment} disabled={loading} className="pay-button">
          {loading ? "Processing..." : "Pay Now"}
        </button>
        {paymentStatus && (
          <div
            className={`payment-status ${
              paymentStatus.toLowerCase().includes("successful") ? "success" : "error"
            }`}
          >
            {paymentStatus}
          </div>
        )}
      </div>
    </div>
  );
};

export default RazorpayPayment;
