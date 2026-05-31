"use client";

import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import Link from "next/link";
import { ChevronRight, Check } from "lucide-react";

interface Product {
  id: number;
  title: string;
  price: number;
  image: string;
  description: string;
}

interface Order {
  id: number;
  user_email: string;
  total_price: number;
  items: Product[];
  status: string;
  payment_method: string;
  payment_status: string;
  created_at: string;
  shipping_name?: string;
  shipping_address?: string;
  shipping_city?: string;
  shipping_state?: string;
  shipping_zip?: string;
  shipping_phone?: string;
  coupon_code?: string;
  discount_amount?: number;
}

export default function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchOrders();
  }, []);

  const fetchOrders = async () => {
    const { data: userData } = await supabase.auth.getUser();

    if (!userData.user) {
      setLoading(false);
      return;
    }

    const { data, error } = await supabase
      .from("orders")
      .select("*")
      .eq("user_email", userData.user.email)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Error fetching orders:", error.message);
    } else {
      setOrders(data || []);
    }

    setLoading(false);
  };

  const getStatusBadge = (status: string) => {
    const s = status ? status.toLowerCase() : "pending";
    switch (s) {
      case "delivered":
        return (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 border border-emerald-200">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500"></span>
            Delivered
          </span>
        );
      case "shipped":
        return (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-50 px-2.5 py-1 text-xs font-semibold text-sky-700 border border-sky-200">
            <span className="h-1.5 w-1.5 rounded-full bg-sky-500"></span>
            Shipped
          </span>
        );
      case "cancelled":
        return (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 border border-rose-200">
            <span className="h-1.5 w-1.5 rounded-full bg-rose-500"></span>
            Cancelled
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700 border border-amber-200">
            <span className="h-1.5 w-1.5 rounded-full bg-amber-555"></span>
            Pending
          </span>
        );
    }
  };

  const getPaymentBadge = (method: string, status: string) => {
    const isPaid = status?.toLowerCase() === "paid";
    const m = method ? method.toLowerCase() : "cod";
    
    let methodLabel = "Cash / COD";
    if (m === "card") methodLabel = "Card";
    else if (m === "upi") methodLabel = "UPI";
    else if (m === "netbanking") methodLabel = "Net Banking";

    return (
      <div className="flex items-center gap-1.5">
        <span className="text-xxs font-bold uppercase tracking-wider text-gray-400">
          {methodLabel}
        </span>
        {isPaid ? (
          <span className="inline-flex items-center rounded-md bg-emerald-50 px-1.5 py-0.5 text-xxs font-extrabold text-emerald-700 border border-emerald-250">
            Paid
          </span>
        ) : (
          <span className="inline-flex items-center rounded-md bg-amber-50 px-1.5 py-0.5 text-xxs font-extrabold text-amber-700 border border-amber-250">
            Unpaid
          </span>
        )}
      </div>
    );
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-3">
        <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
        <p className="text-gray-600 font-medium">Loading your orders...</p>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto p-6 md:p-8 text-gray-900 min-h-[85vh] bg-gray-50">
      <div className="flex justify-between items-center mb-8">
        <div>
          <p className="text-xs text-gray-500 font-bold uppercase tracking-wider flex items-center gap-1">
            <Link href="/" className="hover:text-gray-900 transition">Store</Link>
            <ChevronRight size={12} />
            <span className="text-gray-900">Orders</span>
          </p>
          <h1 className="text-4xl font-extrabold tracking-tight mt-1 bg-gradient-to-r from-blue-700 to-indigo-600 bg-clip-text text-transparent">
            My Orders
          </h1>
        </div>
        <Link
          href="/"
          className="hidden sm:inline-flex items-center justify-center rounded-xl border border-gray-300 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50 hover:text-gray-950 transition-all shadow-sm"
        >
          Back to Store
        </Link>
      </div>

      {orders.length === 0 ? (
        <div className="text-center bg-white border border-gray-150 rounded-3xl p-12 shadow-sm max-w-lg mx-auto">
          <div className="text-6xl mb-4">🛍️</div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">No Orders Found</h2>
          <p className="text-gray-600 mb-6 max-w-sm mx-auto">
            You haven&apos;t placed any orders yet. Start exploring our premium collection today!
          </p>
          <Link
            href="/"
            className="inline-flex items-center justify-center rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white hover:bg-blue-700 shadow-lg shadow-blue-500/20 transition-all"
          >
            Start Shopping
          </Link>
        </div>
      ) : (
        <div className="space-y-6">
          {orders.map((order) => {
            const orderItems: Product[] = Array.isArray(order.items)
              ? order.items
              : [];

            return (
              <div
                key={order.id}
                className="bg-white border border-gray-150 rounded-2xl shadow-sm hover:shadow-md transition-all overflow-hidden"
              >
                {/* Header */}
                <div className="bg-gray-50 border-b border-gray-100 px-6 py-4 flex flex-wrap justify-between items-center gap-4">
                  <div className="flex items-center gap-5">
                    <div>
                      <p className="text-xxs font-bold text-gray-400 uppercase tracking-wider">
                        Order ID
                      </p>
                      <p className="text-sm font-mono font-bold text-gray-750">
                        #{order.id}
                      </p>
                    </div>
                    <div>
                      <p className="text-xxs font-bold text-gray-400 uppercase tracking-wider">
                        Date Placed
                      </p>
                      <p className="text-sm font-semibold text-gray-600">
                        {new Date(order.created_at).toLocaleDateString(undefined, {
                          year: "numeric",
                          month: "short",
                          day: "numeric",
                        })}
                      </p>
                    </div>
                    <div>
                      <p className="text-xxs font-bold text-gray-400 uppercase tracking-wider">
                        Payment details
                      </p>
                      <div className="mt-0.5">
                        {getPaymentBadge(order.payment_method, order.payment_status)}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    {getStatusBadge(order.status)}
                    <span className="text-xl font-extrabold text-blue-700">
                      ₹{order.total_price.toLocaleString()}
                    </span>
                  </div>
                </div>

                {/* Order Progress Stepper Tracker */}
                {order.status?.toLowerCase() !== "cancelled" ? (
                  <div className="px-6 py-6 border-b border-gray-100 bg-white">
                    <div className="flex flex-col md:flex-row justify-between items-center md:items-start gap-4 md:gap-2 relative">
                      
                      {/* Desktop connecting lines */}
                      <div className="hidden md:block absolute top-[18px] left-[12%] right-[12%] h-[3px] bg-gray-100 -z-10 rounded-full">
                        <div 
                          className="h-full bg-blue-600 transition-all duration-500 rounded-full"
                          style={{
                            width: 
                              order.status?.toLowerCase() === "delivered" 
                                ? "100%" 
                                : order.status?.toLowerCase() === "shipped" 
                                  ? "50%" 
                                  : "0%"
                          }}
                        />
                      </div>

                      {/* Step 1: Placed */}
                      <div className="flex md:flex-col items-center gap-3 md:gap-2 text-center w-full md:w-1/4">
                        <div className="flex items-center justify-center w-9 h-9 rounded-full bg-blue-600 text-white font-bold shadow-sm shadow-blue-500/20">
                          <Check size={14} className="stroke-[3]" />
                        </div>
                        <div className="text-left md:text-center">
                          <p className="text-xs font-bold text-gray-900">Order Placed</p>
                          <p className="text-xxs text-gray-400 font-semibold mt-0.5">Confirmed & Paid</p>
                        </div>
                      </div>

                      {/* Step 2: Shipped */}
                      <div className="flex md:flex-col items-center gap-3 md:gap-2 text-center w-full md:w-1/4">
                        <div className={`flex items-center justify-center w-9 h-9 rounded-full font-bold transition-all ${
                          order.status?.toLowerCase() === "shipped" || order.status?.toLowerCase() === "delivered"
                            ? "bg-blue-600 text-white shadow-sm shadow-blue-500/20"
                            : "bg-gray-50 text-gray-400 border border-gray-200"
                        }`}>
                          {order.status?.toLowerCase() === "shipped" || order.status?.toLowerCase() === "delivered" ? (
                            <Check size={14} className="stroke-[3]" />
                          ) : (
                            <span className="text-xs">2</span>
                          )}
                        </div>
                        <div className="text-left md:text-center">
                          <p className={`text-xs font-bold ${
                            order.status?.toLowerCase() === "shipped" || order.status?.toLowerCase() === "delivered"
                              ? "text-gray-900"
                              : "text-gray-400"
                          }`}>Shipped</p>
                          <p className="text-xxs text-gray-400 font-semibold mt-0.5">In Transit</p>
                        </div>
                      </div>

                      {/* Step 3: Out for Delivery */}
                      <div className="flex md:flex-col items-center gap-3 md:gap-2 text-center w-full md:w-1/4">
                        <div className={`flex items-center justify-center w-9 h-9 rounded-full font-bold transition-all ${
                          order.status?.toLowerCase() === "shipped" || order.status?.toLowerCase() === "delivered"
                            ? order.status?.toLowerCase() === "delivered"
                              ? "bg-blue-600 text-white shadow-sm shadow-blue-500/20"
                              : "bg-blue-50 text-blue-600 border border-blue-200 animate-pulse"
                            : "bg-gray-50 text-gray-400 border border-gray-200"
                        }`}>
                          {order.status?.toLowerCase() === "delivered" ? (
                            <Check size={14} className="stroke-[3]" />
                          ) : (
                            <span className="text-xs">3</span>
                          )}
                        </div>
                        <div className="text-left md:text-center">
                          <p className={`text-xs font-bold ${
                            order.status?.toLowerCase() === "shipped" || order.status?.toLowerCase() === "delivered"
                              ? "text-gray-900"
                              : "text-gray-400"
                          }`}>Out for Delivery</p>
                          <p className="text-xxs text-gray-400 font-semibold mt-0.5">Near Your Location</p>
                        </div>
                      </div>

                      {/* Step 4: Delivered */}
                      <div className="flex md:flex-col items-center gap-3 md:gap-2 text-center w-full md:w-1/4">
                        <div className={`flex items-center justify-center w-9 h-9 rounded-full font-bold transition-all ${
                          order.status?.toLowerCase() === "delivered"
                            ? "bg-emerald-600 text-white shadow-sm shadow-emerald-500/20"
                            : "bg-gray-50 text-gray-400 border border-gray-200"
                        }`}>
                          {order.status?.toLowerCase() === "delivered" ? (
                            <Check size={14} className="stroke-[3]" />
                          ) : (
                            <span className="text-xs">4</span>
                          )}
                        </div>
                        <div className="text-left md:text-center">
                          <p className={`text-xs font-bold ${
                            order.status?.toLowerCase() === "delivered"
                              ? "text-emerald-700 font-extrabold"
                              : "text-gray-400"
                          }`}>Delivered</p>
                          <p className="text-xxs text-gray-400 font-semibold mt-0.5">Handed over</p>
                        </div>
                      </div>

                    </div>
                  </div>
                ) : (
                  /* Cancelled State Notice */
                  <div className="px-6 py-4 border-b border-rose-100 bg-rose-50/20 flex items-center gap-3 text-xs text-rose-700 font-semibold">
                    <span className="w-6 h-6 rounded-full bg-rose-100 text-rose-700 flex items-center justify-center flex-shrink-0 text-xxs">✕</span>
                    <div>
                      <p className="font-bold text-rose-900">This order has been cancelled</p>
                      <p className="text-xxs text-rose-600 mt-0.5 font-medium">Refund will be credited back in 3-5 business days if paid online.</p>
                    </div>
                  </div>
                )}

                {/* Body (Items List) */}
                <div className="p-6 divide-y divide-gray-100">
                  {orderItems.map((item, idx) => (
                    <div
                      key={`${item.id}-${idx}`}
                      className="py-4 first:pt-0 last:pb-0 flex items-center justify-between gap-4"
                    >
                      <div className="flex items-center gap-4">
                        <img
                          src={item.image}
                          alt={item.title}
                          className="w-14 h-14 rounded-xl object-cover border border-gray-100 flex-shrink-0"
                        />
                        <div>
                          <h3 className="font-bold text-gray-900 text-sm line-clamp-1">
                            {item.title}
                          </h3>
                          <p className="text-xs text-gray-500 line-clamp-1 mt-0.5">
                            {item.description}
                          </p>
                        </div>
                      </div>
                      <span className="font-bold text-gray-900 text-sm">
                        ₹{item.price.toLocaleString()}
                      </span>
                    </div>
                  ))}
                  {order.discount_amount && order.discount_amount > 0 ? (
                    <div className="py-3.5 border-t border-gray-100 flex justify-between items-center text-xs font-semibold text-gray-650">
                      <span className="flex items-center gap-1.5">
                        <span className="bg-blue-50 text-blue-700 px-2 py-0.5 rounded text-xxs font-bold uppercase">
                          Coupon: {order.coupon_code}
                        </span>
                        Applied
                      </span>
                      <span className="text-rose-600 font-bold">
                        -₹{Number(order.discount_amount).toLocaleString()}
                      </span>
                    </div>
                  ) : null}
                </div>

                {/* Shipping Details */}
                {order.shipping_address && (
                  <div className="bg-gray-50/80 border-t border-gray-100 px-6 py-4 flex flex-col md:flex-row md:justify-between md:items-center gap-4 text-xs">
                    <div>
                      <span className="block text-xxs font-bold text-gray-400 uppercase tracking-wider mb-1">
                        Delivery Address
                      </span>
                      <p className="font-bold text-gray-800">
                        {order.shipping_name}
                      </p>
                      <p className="text-gray-650 mt-0.5 font-semibold">
                        {order.shipping_address}, {order.shipping_city}, {order.shipping_state} - {order.shipping_zip}
                      </p>
                    </div>
                    {order.shipping_phone && (
                      <div className="md:text-right">
                        <span className="block text-xxs font-bold text-gray-400 uppercase tracking-wider mb-1">
                          Contact Phone
                        </span>
                        <p className="font-bold text-gray-700 font-mono">
                          {order.shipping_phone}
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
