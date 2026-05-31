"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "../lib/supabase";
import { getLoginUrl, CHECKOUT_PATH } from "../lib/checkout";
import { 
  CheckCircle, 
  ShoppingCart, 
  CreditCard, 
  ChevronRight, 
  AlertCircle, 
  ArrowLeft,
  Smartphone,
  Building,
  DollarSign,
  ShieldCheck,
  Loader2
} from "lucide-react";

interface Product {
  id: number;
  title: string;
  price: number;
  image: string;
  description: string;
}

interface Address {
  id: number;
  label: string;
  shipping_name: string;
  shipping_address: string;
  shipping_city: string;
  shipping_state: string;
  shipping_zip: string;
  shipping_phone: string;
  is_default: boolean;
}

export default function CheckoutPage() {
  const router = useRouter();
  
  // App States
  const [cartItems, setCartItems] = useState<Product[]>([]);
  const [orderPlaced, setOrderPlaced] = useState(false);
  const [authChecked, setAuthChecked] = useState(false);
  const [placingOrder, setPlacingOrder] = useState(false);
  
  // Saved Addresses State
  const [savedAddresses, setSavedAddresses] = useState<Address[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<number | null>(null);

  // Payment Processing Mock Animation States
  const [paymentStep, setPaymentStep] = useState<string | null>(null);

  // Form Fields - Shipping Address
  const [fullName, setFullName] = useState("");
  const [address, setAddress] = useState("");
  const [city, setCity] = useState("");
  const [state, setState] = useState("");
  const [zip, setZip] = useState("");
  const [phone, setPhone] = useState("");

  // Payment Selection
  const [paymentMethod, setPaymentMethod] = useState<"COD" | "Card" | "UPI" | "NetBanking">("COD");

  // Form Fields - Card Details
  const [cardNumber, setCardNumber] = useState("");
  const [cardExpiry, setCardExpiry] = useState("");
  const [cardCvv, setCardCvv] = useState("");
  const [cardName, setCardName] = useState("");

  // Form Fields - UPI
  const [upiId, setUpiId] = useState("");

  // Form Fields - Net Banking
  const [bank, setBank] = useState("");

  // Coupon System State
  const [couponCodeInput, setCouponCodeInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<string | null>(null);
  const [discountAmount, setDiscountAmount] = useState(0);
  const [couponError, setCouponError] = useState<string | null>(null);
  const [checkingCoupon, setCheckingCoupon] = useState(false);

  useEffect(() => {
    const init = async () => {
      const { data } = await supabase.auth.getUser();

      if (!data.user) {
        router.replace(getLoginUrl(CHECKOUT_PATH));
        return;
      }

      const email = data.user.email || "";

      // 1. Load profile data as fallback name & phone
      const { data: profileData } = await supabase
        .from("profiles")
        .select("*")
        .eq("user_email", email)
        .single();

      if (profileData) {
        setFullName(profileData.full_name || "");
        setPhone(profileData.phone || "");
      }

      // 2. Load saved addresses
      const { data: addressData } = await supabase
        .from("addresses")
        .select("*")
        .eq("user_email", email)
        .order("is_default", { ascending: false })
        .order("created_at", { ascending: false });

      if (addressData && addressData.length > 0) {
        setSavedAddresses(addressData);
        // Find default address to pre-fill
        const defaultAddr = addressData.find(a => a.is_default) || addressData[0];
        setSelectedAddressId(defaultAddr.id);
        setFullName(defaultAddr.shipping_name);
        setAddress(defaultAddr.shipping_address);
        setCity(defaultAddr.shipping_city);
        setState(defaultAddr.shipping_state || "");
        setZip(defaultAddr.shipping_zip);
        setPhone(defaultAddr.shipping_phone);
      }

      const savedCart = localStorage.getItem("cartItems");
      if (savedCart) {
        setCartItems(JSON.parse(savedCart));
      }

      setAuthChecked(true);
    };

    init();
  }, [router]);

  const totalPrice = cartItems.reduce((total, item) => total + item.price, 0);
  const shippingFee = totalPrice > 999 ? 0 : 99;
  const finalTotal = Math.max(0, totalPrice - discountAmount + shippingFee);

  const handleApplyCoupon = async () => {
    const code = couponCodeInput.toUpperCase().trim();
    if (!code) return;

    setCheckingCoupon(true);
    setCouponError(null);

    try {
      const { data, error } = await supabase
        .from("coupons")
        .select("*")
        .eq("code", code)
        .single();

      if (error || !data) {
        setCouponError("Invalid promo code. Please check and try again.");
        setDiscountAmount(0);
        setAppliedCoupon(null);
        return;
      }

      if (!data.active) {
        setCouponError("This promo code is no longer active.");
        setDiscountAmount(0);
        setAppliedCoupon(null);
        return;
      }

      setAppliedCoupon(data.code);
      let discount = 0;
      if (data.discount_type === "percentage") {
        discount = Math.round(totalPrice * (Number(data.discount_value) / 100));
      } else {
        discount = Number(data.discount_value);
      }

      // Cap discount at total price
      if (discount > totalPrice) {
        discount = totalPrice;
      }

      setDiscountAmount(discount);
      setCouponError(null);
    } catch (err: any) {
      setCouponError("Failed to verify coupon code.");
    } finally {
      setCheckingCoupon(false);
    }
  };

  const handleRemoveCoupon = () => {
    setAppliedCoupon(null);
    setDiscountAmount(0);
    setCouponCodeInput("");
    setCouponError(null);
  };

  const validateForm = () => {
    if (!fullName || !address || !city || !state || !zip || !phone) {
      alert("Please fill all shipping details.");
      return false;
    }
    if (phone.length < 10) {
      alert("Please enter a valid 10-digit phone number.");
      return false;
    }

    if (paymentMethod === "Card") {
      if (!cardNumber || !cardExpiry || !cardCvv || !cardName) {
        alert("Please fill all credit card fields.");
        return false;
      }
      if (cardNumber.replace(/\s/g, "").length !== 16) {
        alert("Card number must be exactly 16 digits.");
        return false;
      }
      if (cardCvv.length !== 3) {
        alert("CVV must be exactly 3 digits.");
        return false;
      }
      if (!cardExpiry.includes("/")) {
        alert("Expiry date must be in MM/YY format.");
        return false;
      }
    } else if (paymentMethod === "UPI") {
      if (!upiId) {
        alert("Please enter your UPI ID.");
        return false;
      }
      if (!upiId.includes("@")) {
        alert("Please enter a valid UPI ID (containing '@').");
        return false;
      }
    } else if (paymentMethod === "NetBanking") {
      if (!bank) {
        alert("Please select your bank.");
        return false;
      }
    }

    return true;
  };

  const handlePlaceOrder = async () => {
    if (cartItems.length === 0) return;
    if (!validateForm()) return;

    setPlacingOrder(true);

    try {
      const { data: userData, error: userError } = await supabase.auth.getUser();
      if (userError || !userData.user) {
        alert("Authentication error: Please log in again.");
        router.replace(getLoginUrl(CHECKOUT_PATH));
        return;
      }
      const userEmail = userData.user.email;

      // Online Payment Processing Animation Flow
      if (paymentMethod !== "COD") {
        setPaymentStep("connecting");
        await new Promise((resolve) => setTimeout(resolve, 1500));
        
        setPaymentStep("authorizing");
        await new Promise((resolve) => setTimeout(resolve, 1500));
        
        setPaymentStep("success");
        await new Promise((resolve) => setTimeout(resolve, 1000));
      }

      // Write to Database
      const paymentStatus = paymentMethod === "COD" ? "Pending" : "Paid";
      const { error: insertError } = await supabase.from("orders").insert([
        {
          user_email: userEmail,
          total_price: finalTotal,
          items: cartItems,
          status: "Pending",
          payment_method: paymentMethod,
          payment_status: paymentStatus,
          shipping_name: fullName,
          shipping_address: address,
          shipping_city: city,
          shipping_state: state,
          shipping_zip: zip,
          shipping_phone: phone,
          coupon_code: appliedCoupon,
          discount_amount: discountAmount
        }
      ]);

      if (insertError) {
        throw new Error(insertError.message);
      }

      localStorage.removeItem("cartItems");
      window.dispatchEvent(new Event("cart-updated"));
      setOrderPlaced(true);
      setCartItems([]);
    } catch (error: any) {
      alert("Failed to place order: " + (error?.message || error));
    } finally {
      setPlacingOrder(false);
      setPaymentStep(null);
    }
  };

  // Card formatting helpers
  const handleCardNumberChange = (value: string) => {
    const cleaned = value.replace(/\D/g, "").slice(0, 16);
    const matches = cleaned.match(/\d{4,16}/g);
    const match = (matches && matches[0]) || "";
    const parts = [];

    for (let i = 0, len = match.length; i < len; i += 4) {
      parts.push(match.substring(i, i + 4));
    }

    if (parts.length > 0) {
      setCardNumber(parts.join(" "));
    } else {
      setCardNumber(cleaned);
    }
  };

  const handleExpiryChange = (value: string) => {
    const cleaned = value.replace(/\D/g, "").slice(0, 4);
    if (cleaned.length >= 2) {
      setCardExpiry(`${cleaned.slice(0, 2)}/${cleaned.slice(2)}`);
    } else {
      setCardExpiry(cleaned);
    }
  };

  if (!authChecked) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-3 bg-gray-50 text-gray-900">
        <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
        <p className="text-gray-500 font-medium">Checking authorization status...</p>
      </div>
    );
  }

  if (orderPlaced) {
    return (
      <div className="flex min-h-[75vh] items-center justify-center p-6 bg-gray-50">
        <div className="w-full max-w-md rounded-3xl bg-white p-8 text-center shadow-lg border border-gray-150 flex flex-col items-center justify-center animate-scaleIn">
          <div className="bg-emerald-50 text-emerald-600 p-4 rounded-full border border-emerald-100 mb-6">
            <CheckCircle size={48} />
          </div>
          <h1 className="mb-3 text-3xl font-black text-gray-900 tracking-tight">
            Order Placed!
          </h1>
          <p className="mb-8 text-gray-500 text-sm leading-relaxed max-w-xs mx-auto">
            Your purchase was completed successfully. You can track this order in your accounts tab.
          </p>
          <div className="grid grid-cols-1 gap-3 w-full">
            <Link
              href="/orders"
              className="inline-flex items-center justify-center w-full rounded-2xl bg-blue-600 py-3.5 text-sm font-bold text-white hover:bg-blue-700 shadow-md shadow-blue-500/10 transition cursor-pointer"
            >
              Track Orders
            </Link>
            <Link
              href="/"
              className="inline-flex items-center justify-center w-full rounded-2xl border border-gray-250 bg-white py-3 text-sm font-bold text-gray-700 hover:bg-gray-50 transition cursor-pointer"
            >
              Continue Shopping
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl p-6 md:p-8 text-gray-900 bg-gray-50 min-h-[85vh]">
      
      {/* Payment Processing Overlay */}
      {paymentStep && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-6 select-none animate-fadeIn">
          <div className="w-full max-w-sm bg-white rounded-3xl p-8 border border-gray-200 text-center shadow-2xl flex flex-col items-center justify-center animate-scaleIn">
            
            {paymentStep !== "success" ? (
              <Loader2 className="w-12 h-12 text-blue-600 animate-spin mb-6" />
            ) : (
              <div className="bg-emerald-50 text-emerald-600 p-4 rounded-full border border-emerald-100 mb-6">
                <CheckCircle size={32} />
              </div>
            )}

            <h3 className="text-xl font-black text-gray-950 mb-2">Secure Online Payment</h3>

            <div className="space-y-1.5 mt-2">
              <p className={`text-sm transition-all font-semibold ${paymentStep === "connecting" ? "text-blue-600 font-bold" : "text-gray-400"}`}>
                {paymentStep === "connecting" ? "● " : "✓ "} Connecting to secure gateway...
              </p>
              <p className={`text-sm transition-all font-semibold ${paymentStep === "authorizing" ? "text-blue-600 font-bold" : paymentStep === "connecting" ? "text-gray-300" : "text-gray-400"}`}>
                {paymentStep === "authorizing" ? "● " : paymentStep === "success" ? "✓ " : "○ "} Authorizing ₹{finalTotal.toLocaleString()}...
              </p>
              <p className={`text-sm transition-all font-semibold ${paymentStep === "success" ? "text-emerald-600 font-bold" : "text-gray-350"}`}>
                {paymentStep === "success" ? "✓ Payment Successful!" : "○ Complete Transaction"}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Breadcrumb / Header */}
      <div className="mb-8">
        <p className="text-xs text-gray-500 font-bold uppercase tracking-wider flex items-center gap-1">
          <Link href="/" className="hover:text-gray-900 transition">Store</Link>
          <ChevronRight size={12} />
          <Link href="/cart" className="hover:text-gray-900 transition">Cart</Link>
          <ChevronRight size={12} />
          <span className="text-gray-900">Checkout</span>
        </p>
        <h1 className="text-4xl font-extrabold tracking-tight mt-1 text-gray-900">Complete Purchase</h1>
      </div>

      <div className="flex flex-col lg:flex-row gap-8 items-start">
        
        {/* Left Column: Forms */}
        <div className="w-full lg:w-2/3 space-y-6">
          
          {/* Shipping Address Card */}
          <div className="bg-white border border-gray-150 rounded-3xl p-6 shadow-sm">
            <h2 className="text-lg font-extrabold text-gray-900 border-b border-gray-100 pb-3 mb-5">
              Shipping Address
            </h2>

            {savedAddresses.length > 0 && (
              <div className="mb-6">
                <label className="block text-xxs font-bold text-gray-400 uppercase tracking-wider mb-2.5">
                  Select from Saved Addresses
                </label>
                <div className="flex gap-3 overflow-x-auto pb-3 -mx-1 px-1 scrollbar-thin">
                  {savedAddresses.map((addr) => {
                    const isSelected = selectedAddressId === addr.id;
                    return (
                      <button
                        key={addr.id}
                        type="button"
                        onClick={() => {
                          setSelectedAddressId(addr.id);
                          setFullName(addr.shipping_name);
                          setAddress(addr.shipping_address);
                          setCity(addr.shipping_city);
                          setState(addr.shipping_state || "");
                          setZip(addr.shipping_zip);
                          setPhone(addr.shipping_phone);
                        }}
                        className={`flex-shrink-0 w-60 border text-left p-4 rounded-2xl transition cursor-pointer select-none relative ${
                          isSelected
                            ? "border-blue-600 bg-blue-50/50 shadow-sm ring-1 ring-blue-600/10"
                            : "border-gray-200 hover:border-gray-300 bg-white"
                        }`}
                      >
                        <div className="flex items-center justify-between mb-2">
                          <span className={`px-2 py-0.5 rounded text-xxs font-bold uppercase tracking-wider ${
                            isSelected ? "bg-blue-100 text-blue-800" : "bg-gray-100 text-gray-650"
                          }`}>
                            {addr.label}
                          </span>
                          {addr.is_default && (
                            <span className="text-xxs font-extrabold text-blue-600">Default</span>
                          )}
                        </div>
                        <p className="font-extrabold text-gray-900 text-xs truncate mb-0.5">{addr.shipping_name}</p>
                        <p className="text-xxs text-gray-500 font-semibold truncate mb-0.5">{addr.shipping_address}</p>
                        <p className="text-xxs text-gray-500 font-semibold">{addr.shipping_city}, {addr.shipping_state} - {addr.shipping_zip}</p>
                      </button>
                    );
                  })}
                </div>
                
                <div className="relative flex py-3 items-center">
                  <div className="flex-grow border-t border-gray-100"></div>
                  <span className="flex-shrink mx-4 text-xxs font-bold text-gray-450 uppercase tracking-wider">Or Enter Address Details</span>
                  <div className="flex-grow border-t border-gray-100"></div>
                </div>
              </div>
            )}

            <div className="space-y-4">
              <div>
                <label className="block text-xxs font-bold text-gray-450 uppercase mb-2">Recipient Name</label>
                <input
                  type="text"
                  placeholder="Full Name"
                  className="px-4 py-3 w-full rounded-2xl border border-gray-250 bg-white text-sm text-gray-905 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all shadow-sm"
                  value={fullName}
                  onChange={(e) => {
                    setFullName(e.target.value);
                    setSelectedAddressId(null);
                  }}
                />
              </div>

              <div>
                <label className="block text-xxs font-bold text-gray-450 uppercase mb-2">Street Address</label>
                <input
                  type="text"
                  placeholder="House Number, Street Name, Locality"
                  className="px-4 py-3 w-full rounded-2xl border border-gray-250 bg-white text-sm text-gray-905 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all shadow-sm"
                  value={address}
                  onChange={(e) => {
                    setAddress(e.target.value);
                    setSelectedAddressId(null);
                  }}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xxs font-bold text-gray-450 uppercase mb-2">City</label>
                  <input
                    type="text"
                    placeholder="City"
                    className="px-4 py-3 w-full rounded-2xl border border-gray-250 bg-white text-sm text-gray-905 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all shadow-sm"
                    value={city}
                    onChange={(e) => {
                      setCity(e.target.value);
                      setSelectedAddressId(null);
                    }}
                  />
                </div>
                <div>
                  <label className="block text-xxs font-bold text-gray-450 uppercase mb-2">State</label>
                  <input
                    type="text"
                    placeholder="State"
                    className="px-4 py-3 w-full rounded-2xl border border-gray-250 bg-white text-sm text-gray-905 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all shadow-sm"
                    value={state}
                    onChange={(e) => {
                      setState(e.target.value);
                      setSelectedAddressId(null);
                    }}
                  />
                </div>
                <div>
                  <label className="block text-xxs font-bold text-gray-450 uppercase mb-2">PIN / Postal Code</label>
                  <input
                    type="text"
                    placeholder="PIN Code"
                    className="px-4 py-3 w-full rounded-2xl border border-gray-250 bg-white text-sm text-gray-905 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all shadow-sm"
                    value={zip}
                    onChange={(e) => {
                      setZip(e.target.value.replace(/\D/g, "").slice(0, 6));
                      setSelectedAddressId(null);
                    }}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xxs font-bold text-gray-450 uppercase mb-2">Contact Phone Number</label>
                <input
                  type="tel"
                  placeholder="10-digit number"
                  className="px-4 py-3 w-full rounded-2xl border border-gray-250 bg-white text-sm text-gray-905 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all shadow-sm"
                  value={phone}
                  onChange={(e) => {
                    setPhone(e.target.value.replace(/\D/g, "").slice(0, 10));
                    setSelectedAddressId(null);
                  }}
                />
              </div>
            </div>
          </div>

          {/* Payment Method Selector Card */}
          <div className="bg-white border border-gray-150 rounded-3xl p-6 shadow-sm">
            <h2 className="text-lg font-extrabold text-gray-900 border-b border-gray-100 pb-3 mb-5">
              Payment Method
            </h2>

            {/* Selector Grid */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
              {/* COD */}
              <button
                type="button"
                onClick={() => setPaymentMethod("COD")}
                className={`p-4 border rounded-2xl flex flex-col items-center justify-center gap-2 cursor-pointer transition ${
                  paymentMethod === "COD"
                    ? "border-blue-600 bg-blue-50/50 text-blue-700"
                    : "border-gray-200 hover:border-gray-300 text-gray-500 hover:text-gray-900"
                }`}
              >
                <DollarSign size={20} />
                <span className="text-xs font-bold whitespace-nowrap">Cash / COD</span>
              </button>

              {/* Card */}
              <button
                type="button"
                onClick={() => setPaymentMethod("Card")}
                className={`p-4 border rounded-2xl flex flex-col items-center justify-center gap-2 cursor-pointer transition ${
                  paymentMethod === "Card"
                    ? "border-blue-600 bg-blue-50/50 text-blue-700"
                    : "border-gray-200 hover:border-gray-300 text-gray-500 hover:text-gray-900"
                }`}
              >
                <CreditCard size={20} />
                <span className="text-xs font-bold whitespace-nowrap">Credit Card</span>
              </button>

              {/* UPI */}
              <button
                type="button"
                onClick={() => setPaymentMethod("UPI")}
                className={`p-4 border rounded-2xl flex flex-col items-center justify-center gap-2 cursor-pointer transition ${
                  paymentMethod === "UPI"
                    ? "border-blue-600 bg-blue-50/50 text-blue-700"
                    : "border-gray-200 hover:border-gray-300 text-gray-500 hover:text-gray-900"
                }`}
              >
                <Smartphone size={20} />
                <span className="text-xs font-bold whitespace-nowrap">UPI Apps</span>
              </button>

              {/* NetBanking */}
              <button
                type="button"
                onClick={() => setPaymentMethod("NetBanking")}
                className={`p-4 border rounded-2xl flex flex-col items-center justify-center gap-2 cursor-pointer transition ${
                  paymentMethod === "NetBanking"
                    ? "border-blue-600 bg-blue-50/50 text-blue-700"
                    : "border-gray-200 hover:border-gray-300 text-gray-500 hover:text-gray-900"
                }`}
              >
                <Building size={20} />
                <span className="text-xs font-bold whitespace-nowrap">Net Banking</span>
              </button>
            </div>

            {/* Dynamic payment sub-forms */}
            <div className="bg-gray-50 rounded-2xl p-4 border border-gray-150/60 animate-fadeIn">
              
              {/* COD description */}
              {paymentMethod === "COD" && (
                <div className="text-xs text-gray-600 font-semibold leading-relaxed">
                  ✓ Pay at your doorstep with Cash, UPI, or Card upon delivery. No advance processing needed.
                </div>
              )}

              {/* Card sub-form */}
              {paymentMethod === "Card" && (
                <div className="space-y-4">
                  <div className="flex items-center gap-2 text-xs font-bold text-blue-700 mb-2">
                    <ShieldCheck size={16} /> Secure Payment Gateway Enabled
                  </div>
                  
                  <div>
                    <label className="block text-xxs font-bold text-gray-450 uppercase mb-2">Cardholder Name</label>
                    <input
                      type="text"
                      placeholder="Name on card"
                      className="px-4 py-2.5 w-full rounded-xl border border-gray-250 bg-white text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
                      value={cardName}
                      onChange={(e) => setCardName(e.target.value)}
                    />
                  </div>

                  <div>
                    <label className="block text-xxs font-bold text-gray-450 uppercase mb-2">Card Number</label>
                    <input
                      type="text"
                      placeholder="1234 5678 1234 5678"
                      className="px-4 py-2.5 w-full rounded-xl border border-gray-250 bg-white text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 font-mono"
                      value={cardNumber}
                      onChange={(e) => handleCardNumberChange(e.target.value)}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xxs font-bold text-gray-450 uppercase mb-2">Expiry Date</label>
                      <input
                        type="text"
                        placeholder="MM/YY"
                        className="px-4 py-2.5 w-full rounded-xl border border-gray-250 bg-white text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 font-mono"
                        value={cardExpiry}
                        onChange={(e) => handleExpiryChange(e.target.value)}
                      />
                    </div>
                    <div>
                      <label className="block text-xxs font-bold text-gray-450 uppercase mb-2">CVV</label>
                      <input
                        type="password"
                        placeholder="123"
                        className="px-4 py-2.5 w-full rounded-xl border border-gray-250 bg-white text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 font-mono"
                        value={cardCvv}
                        onChange={(e) => setCardCvv(e.target.value.replace(/\D/g, "").slice(0, 3))}
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* UPI sub-form */}
              {paymentMethod === "UPI" && (
                <div className="space-y-4">
                  <div>
                    <label className="block text-xxs font-bold text-gray-450 uppercase mb-2">UPI ID</label>
                    <input
                      type="text"
                      placeholder="username@bank"
                      className="px-4 py-2.5 w-full rounded-xl border border-gray-250 bg-white text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 font-mono"
                      value={upiId}
                      onChange={(e) => setUpiId(e.target.value.trim())}
                    />
                    <p className="text-xxs text-gray-450 font-semibold mt-2">
                      Enter your virtual payment address (VPA) to receive a request on your payment app.
                    </p>
                  </div>
                </div>
              )}

              {/* Net banking sub-form */}
              {paymentMethod === "NetBanking" && (
                <div className="space-y-4">
                  <div>
                    <label className="block text-xxs font-bold text-gray-450 uppercase mb-2">Select Bank</label>
                    <select
                      className="px-4 py-2.5 w-full rounded-xl border border-gray-250 bg-white text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 font-bold text-gray-700"
                      value={bank}
                      onChange={(e) => setBank(e.target.value)}
                    >
                      <option value="">Choose your bank</option>
                      <option value="SBI">State Bank of India</option>
                      <option value="HDFC">HDFC Bank</option>
                      <option value="ICICI">ICICI Bank</option>
                      <option value="Axis">Axis Bank</option>
                    </select>
                  </div>
                </div>
              )}

            </div>
          </div>
        </div>

        {/* Right Column: Order Summary & Place Order */}
        <div className="w-full lg:w-1/3 space-y-6">
          
          {/* Items Summary */}
          <div className="bg-white border border-gray-150 rounded-3xl p-6 shadow-sm">
            <h2 className="text-lg font-extrabold text-gray-900 border-b border-gray-100 pb-3 mb-4 flex items-center gap-2">
              <ShoppingCart size={18} className="text-gray-500" />
              Order Items
            </h2>

            <div className="max-h-60 overflow-y-auto divide-y divide-gray-100 pr-1 mb-4">
              {cartItems.map((item, index) => (
                <div
                  key={`${item.id}-${index}`}
                  className="py-3 first:pt-0 last:pb-0 flex justify-between items-center gap-4"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={item.image}
                      alt={item.title}
                      className="h-10 w-10 rounded-lg object-cover border border-gray-100 flex-shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-gray-800 truncate">{item.title}</p>
                      <p className="text-xxs text-gray-400 font-semibold">Qty: 1</p>
                    </div>
                  </div>
                  <span className="text-xs font-bold text-gray-900">₹{item.price.toLocaleString()}</span>
                </div>
              ))}
            </div>

            {/* Promo Code section */}
            <div className="border-t border-gray-100 py-4">
              <label className="block text-xxs font-bold text-gray-450 uppercase mb-2">Promo Code / Coupon</label>
              {appliedCoupon ? (
                <div className="flex items-center justify-between bg-blue-50 border border-blue-200 rounded-2xl px-4 py-2 text-sm">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-blue-700 font-mono uppercase">{appliedCoupon}</span>
                    <span className="text-xxs text-emerald-600 font-bold font-sans">Applied</span>
                  </div>
                  <button
                    type="button"
                    onClick={handleRemoveCoupon}
                    className="text-xs text-rose-600 hover:text-rose-800 font-bold transition cursor-pointer"
                  >
                    Remove
                  </button>
                </div>
              ) : (
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Enter Code (e.g. WELCOME10)"
                    value={couponCodeInput}
                    onChange={(e) => setCouponCodeInput(e.target.value)}
                    className="px-3 py-2 border border-gray-250 bg-white rounded-xl text-xs uppercase focus:outline-none focus:ring-1 focus:ring-blue-500 flex-1 min-w-0"
                  />
                  <button
                    type="button"
                    onClick={handleApplyCoupon}
                    disabled={checkingCoupon || !couponCodeInput}
                    className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 transition cursor-pointer"
                  >
                    {checkingCoupon ? "Checking..." : "Apply"}
                  </button>
                </div>
              )}
              {couponError && (
                <p className="text-xxs text-rose-600 font-semibold mt-1">{couponError}</p>
              )}
            </div>

            {/* Price Calculations */}
            <div className="border-t border-gray-100 pt-4 space-y-2 mb-4">
              <div className="flex justify-between items-center text-xs font-medium text-gray-650">
                <span>Items Subtotal</span>
                <span>₹{totalPrice.toLocaleString()}</span>
              </div>
              {discountAmount > 0 && (
                <div className="flex justify-between items-center text-xs font-medium text-rose-600">
                  <span>Coupon Discount</span>
                  <span>-₹{discountAmount.toLocaleString()}</span>
                </div>
              )}
              <div className="flex justify-between items-center text-xs font-medium text-gray-650">
                <span>Shipping Fee</span>
                <span>{shippingFee === 0 ? "FREE" : `₹${shippingFee}`}</span>
              </div>
            </div>

            <div className="border-t border-gray-100 pt-4 flex justify-between items-center">
              <span className="text-sm font-bold text-gray-850">Order Total</span>
              <span className="text-xl font-black text-blue-750">
                ₹{finalTotal.toLocaleString()}
              </span>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col gap-3">
            <button
              type="button"
              onClick={handlePlaceOrder}
              disabled={placingOrder}
              className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-green-600 py-3.5 text-sm font-bold text-white hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition cursor-pointer shadow-md shadow-green-500/10"
            >
              <CreditCard size={16} />
              {placingOrder 
                ? "Processing..." 
                : paymentMethod === "COD" 
                  ? "Place Order (COD)" 
                  : "Pay & Place Order"
              }
            </button>

            <Link
              href="/cart"
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-2xl bg-gray-100 py-3.5 text-sm font-bold text-gray-700 hover:bg-gray-200 transition"
            >
              <ArrowLeft size={14} />
              Back to Cart
            </Link>
          </div>

        </div>

      </div>
    </div>
  );
}
