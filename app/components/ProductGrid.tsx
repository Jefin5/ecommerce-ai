"use client";

import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "../hooks/useAuth";
import { getLoginUrl, CHECKOUT_PATH } from "../lib/checkout";
import { Search, ShoppingBag, ArrowRight, Trash2, ShoppingCart, Star, Heart } from "lucide-react";


interface Product {
  id: number;
  title: string;
  price: number;
  image: string;
  description: string;
}

export default function ProductGrid() {
  const router = useRouter();
  const { user } = useAuth();
  const [products, setProducts] = useState<Product[]>([]);
  const [cartItems, setCartItems] = useState<Product[]>([]);
  const [wishlistItems, setWishlistItems] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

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

  useEffect(() => {
    fetchProducts();

    const savedCart = localStorage.getItem("cartItems");
    if (savedCart) {
      setCartItems(JSON.parse(savedCart));
    }

    const updateWishlist = () => {
      const savedWishlist = localStorage.getItem("wishlistItems");
      if (savedWishlist) {
        setWishlistItems(JSON.parse(savedWishlist));
      } else {
        setWishlistItems([]);
      }
    };

    updateWishlist();
    window.addEventListener("wishlist-updated", updateWishlist);

    return () => {
      window.removeEventListener("wishlist-updated", updateWishlist);
    };
  }, []);

  const isWishlisted = (productId: number) => {
    return wishlistItems.some((item) => item.id === productId);
  };

  const toggleWishlist = (product: Product, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    let updatedWishlist = [];
    if (isWishlisted(product.id)) {
      updatedWishlist = wishlistItems.filter((item) => item.id !== product.id);
    } else {
      updatedWishlist = [...wishlistItems, product];
    }
    setWishlistItems(updatedWishlist);
    localStorage.setItem("wishlistItems", JSON.stringify(updatedWishlist));
    window.dispatchEvent(new Event("wishlist-updated"));
  };

  const fetchProducts = async () => {
    const { data, error } = await supabase.from("products").select("*");

    if (error) {
      console.error("Error fetching products:", error);
    } else {
      setProducts(data || []);
    }

    setLoading(false);
  };

  const addToCart = (product: Product) => {
    const updated = [...cartItems, product];
    setCartItems(updated);
    localStorage.setItem("cartItems", JSON.stringify(updated));
    window.dispatchEvent(new Event("cart-updated"));
  };

  const removeFromCart = (indexToRemove: number) => {
    const updated = cartItems.filter((_, index) => index !== indexToRemove);
    setCartItems(updated);
    localStorage.setItem("cartItems", JSON.stringify(updated));
    window.dispatchEvent(new Event("cart-updated"));
  };

  const totalPrice = cartItems.reduce(
    (total, item) => total + item.price,
    0
  );

  const filteredProducts = products.filter((product) =>
    product.title.toLowerCase().includes(search.toLowerCase())
  );

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[40vh] gap-3">
        <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
        <p className="text-gray-500 font-medium">Loading catalog...</p>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-6 mt-12 text-gray-900">
      
      {/* Header bar with title and cart count */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
        <div>
          <h2 className="text-3xl font-black text-gray-900 tracking-tight">Our Collection</h2>
          <p className="text-gray-500 mt-1">Select from our verified premium products</p>
        </div>

        {cartItems.length > 0 && (
          <div className="bg-blue-50 border border-blue-100 rounded-2xl px-5 py-3 flex items-center gap-4 shadow-sm animate-fadeIn">
            <div className="flex items-center gap-2">
              <ShoppingCart size={18} className="text-blue-600" />
              <span className="text-sm font-bold text-blue-900">
                Cart Items: {cartItems.length}
              </span>
            </div>
            <div className="h-4 w-px bg-blue-200"></div>
            <span className="text-sm font-black text-blue-950">₹{totalPrice.toLocaleString()}</span>
          </div>
        )}
      </div>

      {/* Search Input */}
      <div className="relative mb-10 max-w-xl">
        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
        <input
          type="text"
          placeholder="Search catalog products..."
          className="pl-11 pr-4 py-3 w-full rounded-2xl border border-gray-250 bg-white text-sm text-gray-900 placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all shadow-sm"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {/* Main Grid & Sidebar Layout */}
      <div className="flex flex-col lg:flex-row gap-8 items-start">
        
        {/* Products Grid (75% width if cart not empty, 100% otherwise) */}
        <div className={`w-full ${cartItems.length > 0 ? "lg:w-3/4" : ""}`}>
          {filteredProducts.length === 0 ? (
            <div className="bg-white border border-gray-150 rounded-3xl p-10 text-center text-gray-500 shadow-sm">
              No products found matching your search.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredProducts.map((product) => (
                <div
                  key={product.id}
                  className="bg-white border border-gray-150 rounded-3xl overflow-hidden shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all duration-300 flex flex-col h-full group"
                >
                  <div className="relative overflow-hidden">
                    <Link href={`/product/${product.id}`} className="block">
                      <img
                        src={product.image}
                        alt={product.title}
                        className="h-52 w-full object-cover group-hover:scale-105 transition-all duration-500 border-b border-gray-100"
                      />
                    </Link>
                    <span className="absolute top-3 right-3 bg-white/95 backdrop-blur shadow px-3 py-1.5 rounded-xl text-sm font-extrabold text-blue-700">
                      ₹{product.price.toLocaleString()}
                    </span>
                    <button
                      type="button"
                      onClick={(e) => toggleWishlist(product, e)}
                      className="absolute top-3 left-3 w-9 h-9 rounded-full bg-white/95 backdrop-blur shadow-sm border border-gray-150 flex items-center justify-center transition-all hover:scale-110 cursor-pointer z-10"
                      aria-label={isWishlisted(product.id) ? "Remove from Wishlist" : "Add to Wishlist"}
                    >
                      <Heart 
                        size={16} 
                        className={isWishlisted(product.id) ? "fill-rose-500 text-rose-500" : "text-gray-400 hover:text-rose-500 transition-colors"} 
                      />
                    </button>
                  </div>

                  <div className="p-5 flex-1 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between gap-1.5 mb-2">
                        <div className="flex items-center gap-1.5">
                          <span className="inline-flex items-center gap-0.5 rounded-lg bg-emerald-50 px-1.5 py-0.5 text-xxs font-extrabold text-emerald-700 ring-1 ring-emerald-600/10">
                            <Star size={10} className="fill-emerald-600 text-emerald-600" />
                            4.6
                          </span>
                          <span className="text-xxs font-semibold text-gray-400">Verified Seller</span>
                        </div>
                        <span className="inline-flex items-center text-[10px] font-black italic text-blue-600 select-none">
                          f<span className="text-yellow-500 font-extrabold">+</span> assured
                        </span>
                      </div>
                      <Link href={`/product/${product.id}`} className="block">
                        <h3 className="text-base font-bold text-gray-900 group-hover:text-blue-600 transition line-clamp-1">
                          {product.title}
                        </h3>
                      </Link>
                      <p className="text-xs text-gray-550 mt-2 line-clamp-2 leading-relaxed">
                        {product.description}
                      </p>
                      <p className="text-xxs font-bold text-emerald-600 flex items-center gap-1 mt-2.5">
                        <span className="w-3.5 h-3.5 rounded-full bg-yellow-400 text-yellow-950 flex items-center justify-center font-black text-xxs leading-none select-none">¢</span>
                        Earn 50 SuperCoins
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => addToCart(product)}
                      className="mt-6 w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gray-900 px-4 py-2.5 text-xs font-bold text-white hover:bg-black transition cursor-pointer shadow-sm"
                    >
                      <ShoppingBag size={14} />
                      Add to Cart
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Dynamic Sidebar Quick Cart (25% width, sticky) */}
        {cartItems.length > 0 && (
          <div className="w-full lg:w-1/4 sticky top-24 bg-white border border-gray-150 rounded-3xl p-5 shadow-sm animate-slideIn">
            <h3 className="text-lg font-extrabold text-gray-900 border-b border-gray-100 pb-3 mb-4">
              Quick Cart
            </h3>

            {/* Cart Items List */}
            <div className="max-h-[300px] overflow-y-auto divide-y divide-gray-100 pr-1 select-none">
              {cartItems.map((item, index) => (
                <div key={`${item.id}-${index}`} className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-gray-850 truncate">{item.title}</p>
                    <p className="text-xxs text-gray-500 font-medium">₹{item.price.toLocaleString()}</p>
                  </div>
                  <button
                    onClick={() => removeFromCart(index)}
                    className="p-1.5 text-gray-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
                    aria-label="Remove item"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>

            {/* Cart Summary Totals */}
            <div className="border-t border-gray-100 pt-4 mt-4 space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">Subtotal</span>
                <span className="text-lg font-black text-blue-750">₹{totalPrice.toLocaleString()}</span>
              </div>

              <div className="grid grid-cols-1 gap-2">
                <button
                  type="button"
                  onClick={goToCheckout}
                  className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-blue-700 transition cursor-pointer shadow-md shadow-blue-500/10"
                >
                  {user ? "Checkout" : "Login to Checkout"}
                  <ArrowRight size={12} />
                </button>
                
                <Link
                  href="/cart"
                  className="w-full inline-flex items-center justify-center rounded-xl border border-gray-250 bg-white px-4 py-2.5 text-xs font-bold text-gray-700 hover:bg-gray-50 transition text-center shadow-sm"
                >
                  View Full Cart
                </Link>
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}