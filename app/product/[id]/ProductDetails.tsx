"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { supabase } from "../../lib/supabase";
import Link from "next/link";
import {
  BadgeCheck,
  ChevronRight,
  Heart,
  Minus,
  Plus,
  ShieldCheck,
  Star,
  Truck,
} from "lucide-react";

type Product = {
  id: number;
  title: string;
  price: number;
  image: string;
  description?: string | null;
  category?: string | null;
};

function formatINR(value: number) {
  try {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(value);
  } catch {
    return `₹${value}`;
  }
}

export default function ProductDetails() {
  const params = useParams<{ id: string }>();
  const id = Number(params?.id);
  const router = useRouter();

  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [wishlistItems, setWishlistItems] = useState<Product[]>([]);

  useEffect(() => {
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

  const isWishlisted = product ? wishlistItems.some((item) => item.id === product.id) : false;

  const toggleWishlist = () => {
    if (!product) return;
    let updatedWishlist = [];
    if (isWishlisted) {
      updatedWishlist = wishlistItems.filter((item) => item.id !== product.id);
    } else {
      updatedWishlist = [...wishlistItems, product];
    }
    setWishlistItems(updatedWishlist);
    localStorage.setItem("wishlistItems", JSON.stringify(updatedWishlist));
    window.dispatchEvent(new Event("wishlist-updated"));
  };

  const [activeImage, setActiveImage] = useState<string | null>(null);
  const [qty, setQty] = useState(1);
  const [color, setColor] = useState<"Midnight" | "Stone" | "Ocean">("Midnight");
  const [size, setSize] = useState<"S" | "M" | "L" | "XL">("M");

  const images = useMemo(() => {
    if (!product?.image) return [];
    // If you later store multiple images, just expand this array.
    return [product.image, product.image, product.image].map((url, idx) =>
      idx === 0 ? url : `${url}${url.includes("?") ? "&" : "?"}v=${idx + 1}`
    );
  }, [product?.image]);

  useEffect(() => {
    let cancelled = false;

    async function fetchProduct() {
      setLoading(true);
      setError(null);
      setProduct(null);

      if (!Number.isFinite(id)) {
        setLoading(false);
        setError("Invalid product id.");
        return;
      }

      const { data, error } = await supabase
        .from("products")
        .select("*")
        .eq("id", id)
        .single();

      if (cancelled) return;

      if (error) {
        setError(error.message);
        setLoading(false);
        return;
      }

      setProduct(data as Product);
      setActiveImage((data as Product)?.image ?? null);
      setLoading(false);
    }

    fetchProduct();

    return () => {
      cancelled = true;
    };
  }, [id]);

  if (loading) {
    return (
      <div className="mx-auto w-full max-w-6xl px-4 py-8 md:px-6">
        <div className="h-4 w-64 rounded bg-gray-200" />
        <div className="mt-6 grid gap-8 md:grid-cols-2">
          <div className="space-y-3">
            <div className="aspect-square w-full rounded-2xl bg-gray-200" />
            <div className="grid grid-cols-3 gap-3">
              <div className="aspect-square rounded-xl bg-gray-200" />
              <div className="aspect-square rounded-xl bg-gray-200" />
              <div className="aspect-square rounded-xl bg-gray-200" />
            </div>
          </div>
          <div className="space-y-4">
            <div className="h-9 w-3/4 rounded bg-gray-200" />
            <div className="h-5 w-1/3 rounded bg-gray-200" />
            <div className="h-20 w-full rounded bg-gray-200" />
            <div className="h-12 w-full rounded bg-gray-200" />
            <div className="h-12 w-full rounded bg-gray-200" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="mx-auto w-full max-w-6xl px-4 py-12 md:px-6">
        <p className="text-sm text-gray-600">
          <Link href="/" className="font-medium text-blue-700 hover:underline">
            Home
          </Link>{" "}
          <ChevronRight className="inline h-4 w-4" />{" "}
          <span className="text-gray-900">Product</span>
        </p>

        <div className="mt-6 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-black/5">
          <h1 className="text-xl font-semibold text-gray-900">
            Couldn’t load this product
          </h1>
          <p className="mt-2 text-sm text-gray-600">{error ?? "Not found."}</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href="/"
              className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
            >
              Back to products
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const price = Number(product.price) || 0;
  const mrp = Math.round(price * 1.18);
  const rating = 4.6;
  const reviewCount = 128;

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 md:px-6">
      <nav className="text-sm text-gray-600">
        <Link href="/" className="font-medium text-blue-700 hover:underline">
          Home
        </Link>{" "}
        <ChevronRight className="inline h-4 w-4" />{" "}
        {product.category ? (
          <>
            <span className="text-gray-700">{product.category}</span>{" "}
            <ChevronRight className="inline h-4 w-4" />{" "}
          </>
        ) : null}
        <span className="text-gray-900">{product.title}</span>
      </nav>

      <div className="mt-6 grid gap-10 lg:grid-cols-2">
        <section className="space-y-4">
          <div className="rounded-2xl bg-white p-3 shadow-sm ring-1 ring-black/5">
            <div className="relative aspect-square overflow-hidden rounded-xl bg-gray-50">
              <img
                src={activeImage ?? product.image}
                alt={product.title}
                className="h-full w-full object-cover"
              />
              <button
                type="button"
                className="absolute right-3 top-3 inline-flex items-center gap-2 rounded-full bg-white/95 px-3.5 py-2 text-xs font-bold text-gray-900 shadow-sm border border-gray-150 hover:bg-white cursor-pointer hover:scale-105 transition-all"
                onClick={toggleWishlist}
              >
                <Heart 
                  className={`h-4 w-4 transition-colors ${isWishlisted ? "fill-rose-500 text-rose-500" : "text-gray-650"}`} 
                />
                {isWishlisted ? "Wishlisted" : "Wishlist"}
              </button>
            </div>
          </div>

          {images.length ? (
            <div className="grid grid-cols-3 gap-3">
              {images.map((img, idx) => {
                const selected = (activeImage ?? product.image) === img;
                return (
                  <button
                    key={`${img}-${idx}`}
                    type="button"
                    onClick={() => setActiveImage(img)}
                    className={[
                      "overflow-hidden rounded-xl bg-white shadow-sm ring-1 transition",
                      selected
                        ? "ring-blue-600"
                        : "ring-black/5 hover:ring-black/10",
                    ].join(" ")}
                  >
                    <div className="aspect-square bg-gray-50">
                      <img
                        src={img}
                        alt={`${product.title} ${idx + 1}`}
                        className="h-full w-full object-cover"
                        loading="lazy"
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          ) : null}
        </section>

        <section className="space-y-6">
          <div>
            {product.category ? (
              <p className="text-xs font-medium uppercase tracking-wide text-gray-500">
                {product.category}
              </p>
            ) : null}
            <h1 className="mt-1 text-3xl font-bold tracking-tight text-gray-900">
              {product.title}
            </h1>

            <div className="mt-3 flex flex-wrap items-center gap-3">
              <div className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-sm font-semibold text-emerald-700 ring-1 ring-emerald-600/20">
                <Star className="h-4 w-4 fill-emerald-600 text-emerald-600" />
                {rating}
              </div>
              <p className="text-sm text-gray-600">
                {reviewCount} reviews •{" "}
                <span className="font-medium text-gray-900">In stock</span>
              </p>
              <div className="hidden sm:block h-5 w-px bg-gray-200" />
              <p className="text-sm text-gray-600">
                <span className="font-medium text-gray-900">Free delivery</span>{" "}
                over {formatINR(999)}
              </p>
              <div className="h-5 w-px bg-gray-200" />
              <span className="inline-flex items-center text-xs font-black italic text-blue-600 select-none">
                f<span className="text-yellow-500 font-extrabold">+</span> assured
              </span>
            </div>
          </div>

          <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-black/5">
            <div className="flex items-end justify-between gap-4">
              <div>
                <p className="text-sm text-gray-600">Sale price</p>
                <p className="mt-1 text-3xl font-bold tracking-tight text-gray-900">
                  {formatINR(price)}
                </p>
              </div>
              <div className="text-right">
                <p className="text-sm text-gray-600">
                  MRP{" "}
                  <span className="line-through text-gray-500">
                    {formatINR(mrp)}
                  </span>
                </p>
                <p className="text-sm font-semibold text-emerald-700">
                  Save {formatINR(mrp - price)}
                </p>
              </div>
            </div>

            <div className="mt-3 flex items-center gap-1.5 bg-emerald-50/50 border border-emerald-100/60 rounded-xl px-3.5 py-2 text-xs font-bold text-emerald-800">
              <span className="w-5 h-5 rounded-full bg-yellow-400 text-yellow-950 flex items-center justify-center font-black text-xs leading-none select-none">¢</span>
              Flipkart SuperCoins: Earn 50 SuperCoins on this purchase!
            </div>

            {product.description ? (
              <p className="mt-4 text-sm leading-6 text-gray-700">
                {product.description}
              </p>
            ) : (
              <p className="mt-4 text-sm leading-6 text-gray-700">
                A modern, high-quality product with a clean design and dependable
                performance—built for everyday use.
              </p>
            )}

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl bg-gray-50 p-4 ring-1 ring-black/5">
                <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                  Color
                </p>
                <div className="mt-2 flex gap-2">
                  {(["Midnight", "Stone", "Ocean"] as const).map((c) => {
                    const active = c === color;
                    return (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setColor(c)}
                        className={[
                          "rounded-full px-3 py-1 text-sm font-medium ring-1 transition",
                          active
                            ? "bg-blue-600 text-white ring-blue-600"
                            : "bg-white text-gray-800 ring-black/10 hover:ring-black/20",
                        ].join(" ")}
                      >
                        {c}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="rounded-xl bg-gray-50 p-4 ring-1 ring-black/5">
                <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                  Size
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {(["S", "M", "L", "XL"] as const).map((s) => {
                    const active = s === size;
                    return (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setSize(s)}
                        className={[
                          "min-w-10 rounded-full px-3 py-1 text-sm font-medium ring-1 transition",
                          active
                            ? "bg-gray-900 text-white ring-gray-900"
                            : "bg-white text-gray-800 ring-black/10 hover:ring-black/20",
                        ].join(" ")}
                      >
                        {s}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="inline-flex items-center justify-between rounded-xl bg-gray-50 px-3 py-2 ring-1 ring-black/5 sm:w-[190px]">
                <button
                  type="button"
                  className="rounded-lg p-2 text-gray-700 hover:bg-white hover:text-gray-900"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <div className="text-center">
                  <p className="text-xs text-gray-500">Qty</p>
                  <p className="text-sm font-semibold text-gray-900">{qty}</p>
                </div>
                <button
                  type="button"
                  className="rounded-lg p-2 text-gray-700 hover:bg-white hover:text-gray-900"
                  onClick={() => setQty((q) => Math.min(10, q + 1))}
                  aria-label="Increase quantity"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>

              <div className="flex gap-3">
                <button
                  type="button"
                  className="rounded-xl bg-gray-950 px-5 py-3 text-sm font-bold text-white shadow-sm hover:bg-black transition cursor-pointer"
                  onClick={() => {
                    const savedCart = localStorage.getItem("cartItems");
                    let currentCart: any[] = [];
                    if (savedCart) {
                      try { currentCart = JSON.parse(savedCart); } catch { currentCart = []; }
                    }
                    const updated = [...currentCart];
                    for (let i = 0; i < qty; i++) {
                      updated.push(product);
                    }
                    localStorage.setItem("cartItems", JSON.stringify(updated));
                    window.dispatchEvent(new Event("cart-updated"));
                    alert(`${qty} x "${product.title}" added to cart!`);
                  }}
                >
                  Add to Cart
                </button>
                <button
                  type="button"
                  className="rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white shadow-md shadow-blue-500/10 hover:bg-blue-700 transition cursor-pointer"
                  onClick={() => {
                    const savedCart = localStorage.getItem("cartItems");
                    let currentCart: any[] = [];
                    if (savedCart) {
                      try { currentCart = JSON.parse(savedCart); } catch { currentCart = []; }
                    }
                    const updated = [...currentCart];
                    for (let i = 0; i < qty; i++) {
                      updated.push(product);
                    }
                    localStorage.setItem("cartItems", JSON.stringify(updated));
                    window.dispatchEvent(new Event("cart-updated"));
                    router.push("/checkout");
                  }}
                >
                  Buy Now
                </button>
              </div>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-black/5">
              <Truck className="h-5 w-5 text-blue-700" />
              <p className="mt-2 text-sm font-semibold text-gray-900">
                Fast delivery
              </p>
              <p className="mt-1 text-sm text-gray-600">
                2–4 days in most cities
              </p>
            </div>
            <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-black/5">
              <ShieldCheck className="h-5 w-5 text-blue-700" />
              <p className="mt-2 text-sm font-semibold text-gray-900">
                Secure payments
              </p>
              <p className="mt-1 text-sm text-gray-600">
                UPI, cards, wallets, COD
              </p>
            </div>
            <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-black/5">
              <BadgeCheck className="h-5 w-5 text-blue-700" />
              <p className="mt-2 text-sm font-semibold text-gray-900">
                Easy returns
              </p>
              <p className="mt-1 text-sm text-gray-600">7-day replacement</p>
            </div>
          </div>

          <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-black/5">
            <h2 className="text-base font-semibold text-gray-900">
              Reviews (preview)
            </h2>
            <div className="mt-4 space-y-4">
              {[
                {
                  name: "Aarav",
                  text: "Packaging was great, quality feels premium for the price.",
                  stars: 5,
                },
                {
                  name: "Meera",
                  text: "Looks exactly like the photos. Delivery was quick.",
                  stars: 4,
                },
              ].map((r) => (
                <div key={r.name} className="rounded-xl bg-gray-50 p-4">
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-sm font-semibold text-gray-900">
                      {r.name}
                    </p>
                    <div className="flex items-center gap-0.5">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star
                          key={i}
                          className={[
                            "h-4 w-4",
                            i < r.stars
                              ? "fill-amber-400 text-amber-400"
                              : "text-gray-300",
                          ].join(" ")}
                        />
                      ))}
                    </div>
                  </div>
                  <p className="mt-2 text-sm text-gray-700">{r.text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

