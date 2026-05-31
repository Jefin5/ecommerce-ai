"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "../hooks/useAuth";
import { getLoginUrl, CHECKOUT_PATH } from "../lib/checkout";
import { supabase } from "../lib/supabase";
import { Trash2, ArrowRight, ShoppingBag, CreditCard, ChevronRight } from "lucide-react";

interface Product {
  id: number;
  title: string;
  price: number;
  image: string;
  description: string;
}

export default function CartPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [cartItems, setCartItems] = useState<Product[]>([]);

  useEffect(() => {
    const savedCart = localStorage.getItem("cartItems");
    if (savedCart) {
      setCartItems(JSON.parse(savedCart));
    }
  }, []);

  const saveCart = (items: Product[]) => {
    setCartItems(items);
    localStorage.setItem("cartItems", JSON.stringify(items));
    window.dispatchEvent(new Event("cart-updated"));
  };

  const removeFromCart = (indexToRemove: number) => {
    const updatedCart = cartItems.filter((_, index) => index !== indexToRemove);
    saveCart(updatedCart);
  };

  const totalPrice = cartItems.reduce((total, item) => total + item.price, 0);
  const shippingFee = totalPrice > 999 || totalPrice === 0 ? 0 : 99;

  const goToCheckout = async () => {
    if (cartItems.length === 0) return;

    const { data } = await supabase.auth.getUser();
    if (!data.user) {
      alert("Please login or sign up to checkout.");
      router.push(getLoginUrl(CHECKOUT_PATH));
      return;
    }

    router.push(CHECKOUT_PATH);
  };

  return (
    <div className="mx-auto max-w-6xl p-6 md:p-8 text-gray-900 min-h-[80vh] flex flex-col justify-start bg-gray-50">
      
      {/* Breadcrumb / Header */}
      <div className="mb-8">
        <p className="text-xs text-gray-500 font-bold uppercase tracking-wider flex items-center gap-1">
          <Link href="/" className="hover:text-gray-900 transition">Store</Link>
          <ChevronRight size={12} />
          <span className="text-gray-900">Cart</span>
        </p>
        <h1 className="text-4xl font-extrabold tracking-tight mt-1 text-gray-900">Your Shopping Cart</h1>
      </div>

      {cartItems.length === 0 ? (
        <div className="text-center bg-white border border-gray-150 rounded-3xl p-16 shadow-sm flex flex-col items-center justify-center max-w-xl mx-auto w-full my-auto">
          <div className="text-6xl mb-6">🛒</div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Your Cart is Empty</h2>
          <p className="text-gray-500 mb-8 max-w-sm">
            Looks like you haven&apos;t added anything to your cart yet. Browse our store to discover amazing items!
          </p>
          <Link
            href="/"
            className="inline-flex items-center justify-center rounded-2xl bg-blue-600 px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-blue-500/20 hover:bg-blue-700 hover:shadow-blue-500/30 transition-all w-full sm:w-auto"
          >
            Go Shopping
          </Link>
        </div>
      ) : (
        <div className="flex flex-col lg:flex-row gap-8 items-start">
          
          {/* Left Column: Cart Items List */}
          <div className="w-full lg:w-2/3 space-y-4">
            {cartItems.map((item, index) => (
              <div
                key={`${item.id}-${index}`}
                className="bg-white border border-gray-150 rounded-2xl p-4 shadow-sm hover:shadow-md transition-all flex flex-col sm:flex-row items-center justify-between gap-4"
              >
                <div className="flex items-center gap-4 w-full sm:w-auto">
                  <img
                    src={item.image}
                    alt={item.title}
                    className="h-20 w-20 rounded-xl object-cover border border-gray-100 flex-shrink-0"
                  />
                  <div className="min-w-0">
                    <h2 className="text-base font-bold text-gray-900 truncate">
                      {item.title}
                    </h2>
                    <p className="text-xs text-gray-500 mt-1 line-clamp-1">
                      {item.description}
                    </p>
                    <p className="text-sm font-black text-blue-700 mt-1 sm:hidden">
                      ₹{item.price.toLocaleString()}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-6 w-full sm:w-auto border-t sm:border-t-0 pt-3 sm:pt-0">
                  <span className="hidden sm:block text-base font-extrabold text-gray-900">
                    ₹{item.price.toLocaleString()}
                  </span>
                  
                  <button
                    type="button"
                    onClick={() => removeFromCart(index)}
                    className="inline-flex items-center gap-1.5 bg-rose-50 border border-rose-150 text-rose-700 px-3.5 py-2 rounded-xl text-xs font-bold hover:bg-rose-100 hover:text-rose-800 transition cursor-pointer"
                  >
                    <Trash2 size={13} />
                    Remove
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Right Column: Order Summary Card */}
          <div className="w-full lg:w-1/3 bg-white border border-gray-150 rounded-3xl p-6 shadow-sm space-y-6">
            <h3 className="text-lg font-extrabold text-gray-900 border-b border-gray-100 pb-3">
              Order Summary
            </h3>

            {/* Calculations */}
            <div className="space-y-3">
              <div className="flex justify-between items-center text-sm font-medium text-gray-600">
                <span>Subtotal</span>
                <span className="text-gray-950 font-bold">₹{totalPrice.toLocaleString()}</span>
              </div>
              <div className="flex justify-between items-center text-sm font-medium text-gray-600">
                <span>Shipping</span>
                {shippingFee === 0 ? (
                  <span className="text-emerald-600 font-bold">FREE</span>
                ) : (
                  <span className="text-gray-950 font-bold">₹{shippingFee}</span>
                )}
              </div>
              
              {shippingFee > 0 && (
                <p className="text-xxs text-amber-700 font-semibold bg-amber-50 border border-amber-100 p-2 rounded-lg">
                  💡 Add ₹{(1000 - totalPrice).toLocaleString()} more to get FREE shipping!
                </p>
              )}

              <div className="h-px bg-gray-100 my-4"></div>

              <div className="flex justify-between items-center">
                <span className="text-base font-bold text-gray-900">Order Total</span>
                <span className="text-2xl font-black text-blue-750">
                  ₹{(totalPrice + shippingFee).toLocaleString()}
                </span>
              </div>
            </div>

            {/* Notification messages */}
            {!authLoading && !user && (
              <div className="rounded-2xl bg-amber-50 border border-amber-150 p-4 text-xs text-amber-800 leading-relaxed font-semibold">
                ⚠️ Login or sign up is required to check out. We will preserve your items in the meantime.
              </div>
            )}

            {/* CTAs */}
            <div className="space-y-2">
              <button
                type="button"
                onClick={goToCheckout}
                className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-blue-600 py-3.5 text-sm font-bold text-white hover:bg-blue-700 transition cursor-pointer shadow-md shadow-blue-500/10"
              >
                <CreditCard size={16} />
                {user ? "Proceed to Checkout" : "Login to Checkout"}
              </button>

              {!user && (
                <Link
                  href="/signup"
                  className="w-full inline-flex items-center justify-center rounded-2xl bg-gray-100 py-3 text-sm font-bold text-gray-800 hover:bg-gray-200 transition text-center shadow-sm"
                >
                  Create an Account
                </Link>
              )}

              <Link
                href="/"
                className="w-full inline-flex items-center justify-center rounded-2xl border border-gray-250 bg-white py-3 text-sm font-bold text-gray-700 hover:bg-gray-50 transition text-center shadow-sm"
              >
                Continue Shopping
              </Link>
            </div>
          </div>

        </div>
      )}
    </div>
  );
}
