"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Heart, Trash2, ShoppingBag, Star, ChevronRight } from "lucide-react";

interface Product {
  id: number;
  title: string;
  price: number;
  image: string;
  description: string;
  category?: string;
  rating?: number;
  stock?: number;
}

export default function WishlistPage() {
  const [wishlist, setWishlist] = useState<Product[]>([]);

  useEffect(() => {
    const savedWishlist = localStorage.getItem("wishlistItems");
    if (savedWishlist) {
      setWishlist(JSON.parse(savedWishlist));
    }
  }, []);

  const removeFromWishlist = (id: number) => {
    const updatedWishlist = wishlist.filter((item) => item.id !== id);
    setWishlist(updatedWishlist);
    localStorage.setItem("wishlistItems", JSON.stringify(updatedWishlist));
    window.dispatchEvent(new Event("wishlist-updated"));
  };

  const addToCart = (product: Product) => {
    const savedCart = localStorage.getItem("cartItems");
    let currentCart: any[] = [];
    if (savedCart) {
      try {
        currentCart = JSON.parse(savedCart);
      } catch {
        currentCart = [];
      }
    }
    const updated = [...currentCart, product];
    localStorage.setItem("cartItems", JSON.stringify(updated));
    window.dispatchEvent(new Event("cart-updated"));
    alert(`"${product.title}" added to cart!`);
  };

  return (
    <div className="max-w-6xl mx-auto p-6 md:p-8 text-gray-900 min-h-[80vh] flex flex-col justify-start bg-gray-50">
      
      {/* Breadcrumb / Header */}
      <div className="mb-8">
        <p className="text-xs text-gray-500 font-bold uppercase tracking-wider flex items-center gap-1">
          <Link href="/" className="hover:text-gray-900 transition">Store</Link>
          <ChevronRight size={12} />
          <span className="text-gray-900">Wishlist</span>
        </p>
        <h1 className="text-4xl font-extrabold tracking-tight mt-1 text-gray-900 flex items-center gap-2">
          My Wishlist
          <Heart className="fill-rose-500 text-rose-500 animate-pulse" size={28} />
        </h1>
      </div>

      {wishlist.length === 0 ? (
        <div className="text-center bg-white border border-gray-150 rounded-3xl p-16 shadow-sm flex flex-col items-center justify-center max-w-xl mx-auto w-full my-auto">
          <div className="text-6xl mb-6">❤️</div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Your Wishlist is Empty</h2>
          <p className="text-gray-500 mb-8 max-w-sm">
            Save items to your wishlist to keep track of products you love.
          </p>
          <Link
            href="/"
            className="inline-flex items-center justify-center rounded-2xl bg-blue-600 px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-blue-500/20 hover:bg-blue-700 hover:shadow-blue-500/30 transition-all w-full sm:w-auto"
          >
            Find Products
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {wishlist.map((item) => (
            <div 
              key={item.id} 
              className="bg-white border border-gray-150 rounded-3xl overflow-hidden shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all duration-300 flex flex-col h-full group"
            >
              <div className="relative">
                <img
                  src={item.image}
                  alt={item.title}
                  className="h-52 w-full object-cover group-hover:scale-105 transition-all duration-500 border-b border-gray-100"
                />
                <span className="absolute top-3 right-3 bg-white/95 backdrop-blur shadow px-3 py-1.5 rounded-xl text-sm font-extrabold text-blue-700">
                  ₹{item.price.toLocaleString()}
                </span>
              </div>

              <div className="p-5 flex-1 flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-1.5 mb-2">
                    <span className="inline-flex items-center gap-0.5 rounded-lg bg-emerald-50 px-1.5 py-0.5 text-xxs font-extrabold text-emerald-700 ring-1 ring-emerald-600/10">
                      <Star size={10} className="fill-emerald-600 text-emerald-600" />
                      4.6
                    </span>
                    <span className="text-xxs font-semibold text-gray-400">In Stock</span>
                  </div>
                  <h2 className="text-base font-bold text-gray-900 line-clamp-1">{item.title}</h2>
                  <p className="text-xs text-gray-550 mt-2 line-clamp-2 leading-relaxed">{item.description}</p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-6">
                  <button
                    onClick={() => addToCart(item)}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-gray-905 px-4 py-2.5 text-xs font-bold text-white hover:bg-black transition cursor-pointer shadow-sm"
                  >
                    <ShoppingBag size={14} />
                    Add to Cart
                  </button>
                  <button
                    onClick={() => removeFromWishlist(item.id)}
                    className="inline-flex items-center justify-center gap-1.5 border border-rose-250 bg-rose-50 rounded-xl px-4 py-2.5 text-xs font-bold text-rose-700 hover:bg-rose-100 transition cursor-pointer"
                  >
                    <Trash2 size={14} />
                    Remove
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}