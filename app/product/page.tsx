"use client";

import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";

type Product = {
  id: number;
  title: string;
  price: number;
  image: string;
  description: string;
  category?: string;
  rating?: number;
  stock?: number;
};

type Review = {
  id: number;
  product_id: number;
  user_email: string;
  rating: number;
  comment: string;
  created_at: string;
};

type Props = {
  params: {
    id: string;
  };
};

export default function ProductDetails({ params }: Props) {
  const [product, setProduct] = useState<Product | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchProduct();
    fetchReviews();
  }, []);

  const fetchProduct = async () => {
    const { data, error } = await supabase
      .from("products")
      .select("*")
      .eq("id", params.id)
      .single();

    if (error) {
      console.error(error);
    } else {
      setProduct(data);
    }

    setLoading(false);
  };

  const fetchReviews = async () => {
    const { data, error } = await supabase
      .from("reviews")
      .select("*")
      .eq("product_id", params.id)
      .order("created_at", { ascending: false });

    if (error) {
      console.error(error);
    } else {
      setReviews(data || []);
    }
  };

  const submitReview = async () => {
    if (!comment) {
      alert("Please write a review");
      return;
    }

    const { data: userData } = await supabase.auth.getUser();

    if (!userData.user) {
      alert("Please login to submit review");
      return;
    }

    const { error } = await supabase.from("reviews").insert([
      {
        product_id: Number(params.id),
        user_email: userData.user.email,
        rating,
        comment,
      },
    ]);

    if (error) {
      alert(error.message);
      return;
    }

    alert("Review added");
    setComment("");
    setRating(5);
    fetchReviews();
  };

  const addToCart = () => {
    if (!product) return;

    const savedCart = localStorage.getItem("cartItems");
    const cartItems = savedCart ? JSON.parse(savedCart) : [];

    const updatedCart = [...cartItems, product];

    localStorage.setItem("cartItems", JSON.stringify(updatedCart));
    window.dispatchEvent(new Event("cart-updated"));
    alert("Added to cart");
  };

  if (loading) {
    return <p className="p-10 text-xl">Loading product...</p>;
  }

  if (!product) {
    return <p className="p-10 text-xl">Product not found</p>;
  }

  return (
    <main className="max-w-6xl mx-auto p-10 text-gray-900">
      <div className="grid md:grid-cols-2 gap-10">
        <img
          src={product.image}
          alt={product.title}
          className="rounded-2xl w-full max-h-[500px] object-cover shadow-lg"
        />

        <div>
          <p className="text-sm text-gray-500 mb-2">{product.category}</p>

          <h1 className="text-4xl font-bold">{product.title}</h1>

          <p className="text-3xl text-blue-600 font-bold mt-4">
            ₹{product.price}
          </p>

          <p className="mt-6 text-gray-600">{product.description}</p>

          <p className="mt-4 text-yellow-500 font-bold">
            ⭐ {product.rating || 4.5}
          </p>

          <p
            className={`mt-2 font-bold ${product.stock && product.stock > 0
                ? "text-green-600"
                : "text-red-600"
              }`}
          >
            {product.stock && product.stock > 0
              ? `In Stock: ${product.stock}`
              : "Out of Stock"}
          </p>

          <button
            onClick={addToCart}
            className="bg-blue-600 text-white px-6 py-3 rounded-xl mt-8"
          >
            Add to Cart
          </button>
        </div>
      </div>

      <section className="mt-16 border-t pt-10">
        <h2 className="text-3xl font-bold mb-6">Ratings & Reviews</h2>

        <div className="bg-white border rounded-2xl p-5 mb-8 shadow-sm">
          <h3 className="text-xl font-bold mb-4">Write a Review</h3>

          <select
            className="border p-3 rounded-xl mb-3 w-full"
            value={rating}
            onChange={(e) => setRating(Number(e.target.value))}
          >
            <option value={5}>5 ⭐ Excellent</option>
            <option value={4}>4 ⭐ Good</option>
            <option value={3}>3 ⭐ Average</option>
            <option value={2}>2 ⭐ Poor</option>
            <option value={1}>1 ⭐ Bad</option>
          </select>

          <textarea
            className="border p-3 rounded-xl w-full h-28 mb-3"
            placeholder="Write your review..."
            value={comment}
            onChange={(e) => setComment(e.target.value)}
          />

          <button
            onClick={submitReview}
            className="bg-black text-white px-5 py-3 rounded-xl"
          >
            Submit Review
          </button>
        </div>

        {reviews.length === 0 ? (
          <p className="text-gray-500">No reviews yet.</p>
        ) : (
          <div className="space-y-4">
            {reviews.map((review) => (
              <div
                key={review.id}
                className="border rounded-2xl p-5 bg-white shadow-sm"
              >
                <p className="font-bold text-yellow-500">
                  ⭐ {review.rating}
                </p>

                <p className="mt-2 text-gray-700">{review.comment}</p>

                <p className="text-xs text-gray-400 mt-3">
                  By {review.user_email}
                </p>
              </div>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}