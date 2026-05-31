"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../lib/supabase";
import { 
  TrendingUp, 
  ShoppingBag, 
  Package, 
  DollarSign, 
  LogOut, 
  Plus, 
  Edit, 
  Trash2, 
  Search, 
  CheckCircle,
  XCircle,
  Truck,
  Clock,
  ChevronRight,
  Save,
  AlertCircle
} from "lucide-react";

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

interface Coupon {
  code: string;
  discount_type: "percentage" | "fixed";
  discount_value: number;
  active: boolean;
  created_at: string;
}

export default function AdminDashboard() {
  const router = useRouter();

  // Navigation
  const [activeTab, setActiveTab] = useState<"overview" | "products" | "orders" | "coupons" | "admins">("overview");

  // Data State
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [ordersTableError, setOrdersTableError] = useState<string | null>(null);
  const [adminsTableError, setAdminsTableError] = useState<string | null>(null);
  const [couponsTableError, setCouponsTableError] = useState<string | null>(null);

  // Form State - Add Product
  const [title, setTitle] = useState("");
  const [price, setPrice] = useState("");
  const [image, setImage] = useState("");
  const [description, setDescription] = useState("");
  const [showAddForm, setShowAddForm] = useState(false);
  const [uploading, setUploading] = useState(false);

  // Form State - Edit Product
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editPrice, setEditPrice] = useState("");
  const [editImage, setEditImage] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editUploading, setEditUploading] = useState(false);

  // Search/Filters
  const [productSearch, setProductSearch] = useState("");
  const [orderSearch, setOrderSearch] = useState("");
  const [orderFilter, setOrderFilter] = useState<string>("all");

  // Admins & Coupons States
  const [adminEmail, setAdminEmail] = useState("");
  const [adminsList, setAdminsList] = useState<string[]>([]);
  const [newAdminEmail, setNewAdminEmail] = useState("");
  const [adminsLoading, setAdminsLoading] = useState(false);

  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [newCouponCode, setNewCouponCode] = useState("");
  const [newCouponType, setNewCouponType] = useState<"percentage" | "fixed">("percentage");
  const [newCouponValue, setNewCouponValue] = useState("");
  const [showAddCouponForm, setShowAddCouponForm] = useState(false);
  const [couponsLoading, setCouponsLoading] = useState(false);

  useEffect(() => {
    const checkAdmin = async () => {
      const { data: { user } } = await supabase.auth.getUser();

      if (!user || !user.email) {
        router.push("/");
        return;
      }

      const email = user.email.toLowerCase().trim();
      const isSuperAdminEmail = email === "admin@gmail.com";

      const { data, error } = await supabase
        .from("admins")
        .select("email")
        .eq("email", email)
        .single();

      if (error) {
        console.error("Admins table check error:", error);
        
        // If table doesn't exist, allow access to admin@gmail.com as emergency fallback
        const isTableMissing = error.code === "PGRST205" || error.message.includes("does not exist") || error.message.includes("Could not find");
        if (isTableMissing && isSuperAdminEmail) {
          setAdminsTableError("The 'admins' table is not yet created in your Supabase database.");
          setAdminEmail(email);
          await loadData();
          setLoading(false);
          return;
        }

        router.push("/");
        return;
      }

      if (!data) {
        router.push("/");
        return;
      }

      setAdminEmail(email);
      await loadData();
      setLoading(false);
    };

    checkAdmin();
  }, [router]);

  const loadData = async () => {
    await fetchProducts();
    await fetchOrders();
    await fetchCoupons();
    await fetchAdmins();
  };

  const handleImageUpload = async (file: File, isEdit: boolean) => {
    if (!file) return;
    try {
      if (isEdit) setEditUploading(true);
      else setUploading(true);

      const fileExt = file.name.split('.').pop();
      const fileName = `${Date.now()}-${Math.random().toString(36).substring(2)}.${fileExt}`;
      const filePath = `products/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from("product-images")
        .upload(filePath, file, {
          cacheControl: '3600',
          upsert: false
        });

      if (uploadError) {
        throw uploadError;
      }

      const { data: { publicUrl } } = supabase.storage
        .from("product-images")
        .getPublicUrl(filePath);

      if (isEdit) {
        setEditImage(publicUrl);
      } else {
        setImage(publicUrl);
      }
      alert("Image uploaded successfully!");
    } catch (error: any) {
      alert("Error uploading image: " + error.message);
    } finally {
      if (isEdit) setEditUploading(false);
      else setUploading(false);
    }
  };

  const fetchAdmins = async () => {
    setAdminsLoading(true);
    const { data, error } = await supabase
      .from("admins")
      .select("email")
      .order("created_at", { ascending: true });

    if (error) {
      console.error("Error fetching admins:", error.message);
      if (error.code === "PGRST205" || error.message.includes("does not exist") || error.message.includes("Could not find")) {
        setAdminsTableError("The 'admins' table is not yet created in your Supabase database.");
      }
    } else {
      setAdminsTableError(null);
      setAdminsList((data || []).map((a) => a.email));
    }
    setAdminsLoading(false);
  };

  const addAdmin = async () => {
    const email = newAdminEmail.toLowerCase().trim();
    if (!email) {
      alert("Please enter a valid email address");
      return;
    }

    const { error } = await supabase
      .from("admins")
      .insert([{ email }]);

    if (error) {
      alert(error.message);
      return;
    }

    setNewAdminEmail("");
    alert("Admin email added successfully!");
    fetchAdmins();
  };

  const deleteAdmin = async (emailToDelete: string) => {
    const email = emailToDelete.toLowerCase().trim();
    if (email === adminEmail.toLowerCase().trim()) {
      alert("You cannot delete your own admin account while logged in!");
      return;
    }

    if (adminsList.length <= 1) {
      alert("You cannot delete the last administrator! At least one admin must remain.");
      return;
    }

    if (!confirm(`Are you sure you want to remove ${emailToDelete} from administrators?`)) {
      return;
    }

    const { error } = await supabase
      .from("admins")
      .delete()
      .eq("email", email);

    if (error) {
      alert(error.message);
      return;
    }

    alert("Admin removed successfully!");
    fetchAdmins();
  };

  const fetchCoupons = async () => {
    setCouponsLoading(true);
    const { data, error } = await supabase
      .from("coupons")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Error fetching coupons:", error.message);
      if (error.code === "PGRST205" || error.message.includes("does not exist") || error.message.includes("Could not find")) {
        setCouponsTableError("The 'coupons' table is not yet created in your Supabase database.");
      }
    } else {
      setCouponsTableError(null);
      setCoupons(data || []);
    }
    setCouponsLoading(false);
  };

  const addCoupon = async () => {
    const code = newCouponCode.toUpperCase().trim();
    const value = Number(newCouponValue);

    if (!code || isNaN(value) || value <= 0) {
      alert("Please fill all fields with valid data");
      return;
    }

    if (newCouponType === "percentage" && value > 100) {
      alert("Percentage discount cannot be greater than 100%");
      return;
    }

    const { error } = await supabase
      .from("coupons")
      .insert([
        {
          code,
          discount_type: newCouponType,
          discount_value: value,
          active: true,
        },
      ]);

    if (error) {
      alert(error.message);
      return;
    }

    setNewCouponCode("");
    setNewCouponValue("");
    setShowAddCouponForm(false);
    alert("Coupon added successfully!");
    fetchCoupons();
  };

  const toggleCouponStatus = async (code: string, currentStatus: boolean) => {
    const { error } = await supabase
      .from("coupons")
      .update({ active: !currentStatus })
      .eq("code", code);

    if (error) {
      alert(error.message);
      return;
    }

    fetchCoupons();
  };

  const deleteCoupon = async (code: string) => {
    if (!confirm(`Are you sure you want to delete coupon ${code}?`)) return;

    const { error } = await supabase
      .from("coupons")
      .delete()
      .eq("code", code);

    if (error) {
      alert(error.message);
      return;
    }

    alert("Coupon deleted successfully!");
    fetchCoupons();
  };

  const fetchProducts = async () => {
    const { data, error } = await supabase
      .from("products")
      .select("*")
      .order("id", { ascending: false });

    if (error) {
      console.error("Error fetching products:", error.message);
      return;
    }

    setProducts(data || []);
  };

  const fetchOrders = async () => {
    const { data, error } = await supabase
      .from("orders")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Error fetching orders:", error.message);
      if (error.code === "PGRST205" || error.message.includes("does not exist") || error.message.includes("Could not find")) {
        setOrdersTableError("The 'orders' table is not yet created in your Supabase database.");
      } else {
        setOrdersTableError(error.message);
      }
      return;
    }

    setOrdersTableError(null);
    setOrders(data || []);
  };

  // Product Actions
  const addProduct = async () => {
    if (!title || !price || !image || !description) {
      alert("Please fill all fields");
      return;
    }

    const { error } = await supabase.from("products").insert([
      {
        title,
        price: Number(price),
        image,
        description,
      },
    ]);

    if (error) {
      alert(error.message);
      return;
    }

    setTitle("");
    setPrice("");
    setImage("");
    setDescription("");
    setShowAddForm(false);
    
    alert("Product added successfully!");
    fetchProducts();
  };

  const startEditProduct = (product: Product) => {
    setEditingProduct(product);
    setEditTitle(product.title);
    setEditPrice(String(product.price));
    setEditImage(product.image);
    setEditDescription(product.description);
  };

  const saveProductEdit = async () => {
    if (!editingProduct) return;
    if (!editTitle || !editPrice || !editImage || !editDescription) {
      alert("Please fill all fields");
      return;
    }

    const { error } = await supabase
      .from("products")
      .update({
        title: editTitle,
        price: Number(editPrice),
        image: editImage,
        description: editDescription,
      })
      .eq("id", editingProduct.id);

    if (error) {
      alert(error.message);
      return;
    }

    setEditingProduct(null);
    alert("Product updated successfully!");
    fetchProducts();
  };

  const deleteProduct = async (id: number) => {
    if (!confirm("Are you sure you want to delete this product?")) return;

    const { error } = await supabase
      .from("products")
      .delete()
      .eq("id", id);

    if (error) {
      alert(error.message);
      return;
    }

    fetchProducts();
  };

  // Order Actions
  const updateOrderStatus = async (orderId: number, status: string) => {
    const { error } = await supabase
      .from("orders")
      .update({ status })
      .eq("id", orderId);

    if (error) {
      alert("Error updating order status: " + error.message);
      return;
    }

    alert(`Order #${orderId} status updated to ${status}`);
    fetchOrders();
  };

  const updateOrderPaymentStatus = async (orderId: number, paymentStatus: string) => {
    const { error } = await supabase
      .from("orders")
      .update({ payment_status: paymentStatus })
      .eq("id", orderId);

    if (error) {
      alert("Error updating payment status: " + error.message);
      return;
    }

    alert(`Order #${orderId} payment status updated to ${paymentStatus}`);
    fetchOrders();
  };

  const logoutAdmin = async () => {
    await supabase.auth.signOut();
    router.push("/login");
  };

  // Stats Calculations
  const activeProductsCount = products.length;
  
  // Calculate revenue from non-cancelled orders
  const validOrders = orders.filter(o => o.status.toLowerCase() !== "cancelled");
  const totalRevenue = validOrders.reduce((sum, o) => sum + o.total_price, 0);
  const totalOrdersCount = orders.length;
  const averageOrderValue = totalOrdersCount > 0 ? Math.round(totalRevenue / totalOrdersCount) : 0;

  const getOrderStatusIcon = (status: string) => {
    const s = status ? status.toLowerCase() : "pending";
    switch (s) {
      case "delivered":
        return <CheckCircle className="text-emerald-500 w-5 h-5" />;
      case "shipped":
        return <Truck className="text-sky-500 w-5 h-5" />;
      case "cancelled":
        return <XCircle className="text-rose-500 w-5 h-5" />;
      default:
        return <Clock className="text-amber-500 w-5 h-5" />;
    }
  };

  const getOrderStatusBadgeClass = (status: string) => {
    const s = status ? status.toLowerCase() : "pending";
    switch (s) {
      case "delivered":
        return "bg-emerald-50 text-emerald-700 border-emerald-200";
      case "shipped":
        return "bg-sky-50 text-sky-700 border-sky-200";
      case "cancelled":
        return "bg-rose-50 text-rose-700 border-rose-200";
      default:
        return "bg-amber-50 text-amber-700 border-amber-200";
    }
  };

  const getPaymentStatusBadgeClass = (status: string) => {
    const s = status ? status.toLowerCase() : "pending";
    switch (s) {
      case "paid":
        return "bg-emerald-50 text-emerald-700 border-emerald-200";
      default:
        return "bg-amber-50 text-amber-750 border-amber-250";
    }
  };

  const getPaymentMethodLabel = (method: string) => {
    const m = method ? method.toLowerCase() : "cod";
    switch (m) {
      case "card":
        return "Credit Card";
      case "upi":
        return "UPI";
      case "netbanking":
        return "Net Banking";
      default:
        return "Cash / COD";
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen gap-3 bg-gray-50">
        <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
        <p className="text-gray-600 font-semibold">Loading Admin Dashboard...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900 pb-12">
      {/* Top Banner / Navbar */}
      <div className="bg-white border-b border-gray-150 px-6 py-5 shadow-sm">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight bg-gradient-to-r from-blue-700 via-indigo-600 to-blue-500 bg-clip-text text-transparent">
              Admin Portal
            </h1>
            <p className="text-sm text-gray-500 font-medium">Manage your products, orders, and review store performance</p>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-xs font-bold uppercase tracking-wider bg-gray-100 text-gray-700 px-3 py-1.5 rounded-full border border-gray-200">
              Admin: {adminEmail || "Loading..."}
            </span>
            <button
              onClick={logoutAdmin}
              className="inline-flex items-center gap-2 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 px-4 py-2 text-sm font-semibold hover:bg-rose-100 hover:text-rose-800 transition-all cursor-pointer shadow-sm"
            >
              <LogOut size={16} />
              Logout
            </button>
          </div>
        </div>
      </div>

      {/* Main Container */}
      <div className="max-w-7xl mx-auto px-6 mt-8">
        
        {/* Supabase Missing Tables/Columns Alert */}
        {(ordersTableError || adminsTableError || couponsTableError) && (
          <div className="mb-8 border border-amber-200 bg-amber-50 rounded-2xl p-5 text-amber-800 shadow-sm flex items-start gap-4">
            <AlertCircle className="flex-shrink-0 mt-0.5 text-amber-600" size={24} />
            <div className="flex-1">
              <h3 className="text-lg font-bold text-amber-900">Database Schema Setup Required</h3>
              <p className="mt-1 text-sm text-amber-800 font-medium">
                One or more required database tables or columns are missing from your Supabase database.
                Please run the following SQL script in your **Supabase Dashboard SQL Editor** to complete the database setup:
              </p>
              <div className="mt-4 bg-white border border-amber-200 rounded-xl p-3.5 shadow-inner">
                <p className="text-xs font-semibold text-gray-500 mb-2 uppercase tracking-wider">Run this SQL in Supabase SQL Editor:</p>
                <pre className="text-xs font-mono bg-gray-50 text-gray-800 p-3 rounded-lg overflow-x-auto border border-gray-250 select-all max-h-60 leading-relaxed">{`-- 1. Create admins table
CREATE TABLE IF NOT EXISTS public.admins (
    email TEXT PRIMARY KEY,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

-- Insert default admin email
INSERT INTO public.admins (email) 
VALUES ('admin@gmail.com') 
ON CONFLICT DO NOTHING;

-- 2. Create coupons table
CREATE TABLE IF NOT EXISTS public.coupons (
    code TEXT PRIMARY KEY,
    discount_type TEXT NOT NULL CHECK (discount_type IN ('percentage', 'fixed')),
    discount_value NUMERIC NOT NULL,
    active BOOLEAN DEFAULT true NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

-- Insert sample coupons
INSERT INTO public.coupons (code, discount_type, discount_value, active)
VALUES 
  ('WELCOME10', 'percentage', 10, true),
  ('FLAT500', 'fixed', 500, true)
ON CONFLICT DO NOTHING;

-- 3. Add coupon/discount tracking columns to orders table
ALTER TABLE public.orders 
ADD COLUMN IF NOT EXISTS coupon_code TEXT,
ADD COLUMN IF NOT EXISTS discount_amount NUMERIC DEFAULT 0;

-- 4. Create orders table if not exists
CREATE TABLE IF NOT EXISTS public.orders (
    id BIGINT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
    user_email TEXT NOT NULL,
    total_price NUMERIC NOT NULL,
    items JSONB NOT NULL,
    status TEXT DEFAULT 'Pending' NOT NULL,
    payment_method TEXT DEFAULT 'COD' NOT NULL,
    payment_status TEXT DEFAULT 'Pending' NOT NULL,
    shipping_name TEXT,
    shipping_address TEXT,
    shipping_city TEXT,
    shipping_state TEXT,
    shipping_zip TEXT,
    shipping_phone TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);`}</pre>
              </div>
            </div>
          </div>
        )}

        {/* Tab Selection */}
        <div className="flex border-b border-gray-200 mb-8 gap-4 overflow-x-auto pb-1">
          <button
            onClick={() => setActiveTab("overview")}
            className={`py-3.5 px-5 font-bold text-sm tracking-wide border-b-2 transition-all cursor-pointer whitespace-nowrap rounded-t-xl ${
              activeTab === "overview"
                ? "border-blue-600 text-blue-600 bg-blue-50/50"
                : "border-transparent text-gray-500 hover:text-gray-900 hover:bg-gray-100/50"
            }`}
          >
            Overview & Analytics
          </button>
          <button
            onClick={() => setActiveTab("products")}
            className={`py-3.5 px-5 font-bold text-sm tracking-wide border-b-2 transition-all cursor-pointer whitespace-nowrap rounded-t-xl ${
              activeTab === "products"
                ? "border-blue-600 text-blue-600 bg-blue-50/50"
                : "border-transparent text-gray-500 hover:text-gray-900 hover:bg-gray-100/50"
            }`}
          >
            Products ({activeProductsCount})
          </button>
          <button
            onClick={() => setActiveTab("orders")}
            className={`py-3.5 px-5 font-bold text-sm tracking-wide border-b-2 transition-all cursor-pointer whitespace-nowrap rounded-t-xl ${
              activeTab === "orders"
                ? "border-blue-600 text-blue-600 bg-blue-50/50"
                : "border-transparent text-gray-500 hover:text-gray-900 hover:bg-gray-100/50"
            }`}
          >
            Orders ({ordersTableError ? "Error" : totalOrdersCount})
          </button>
          <button
            onClick={() => setActiveTab("coupons")}
            className={`py-3.5 px-5 font-bold text-sm tracking-wide border-b-2 transition-all cursor-pointer whitespace-nowrap rounded-t-xl ${
              activeTab === "coupons"
                ? "border-blue-600 text-blue-600 bg-blue-50/50"
                : "border-transparent text-gray-500 hover:text-gray-900 hover:bg-gray-100/50"
            }`}
          >
            Coupons ({coupons.length})
          </button>
          <button
            onClick={() => setActiveTab("admins")}
            className={`py-3.5 px-5 font-bold text-sm tracking-wide border-b-2 transition-all cursor-pointer whitespace-nowrap rounded-t-xl ${
              activeTab === "admins"
                ? "border-blue-600 text-blue-600 bg-blue-50/50"
                : "border-transparent text-gray-500 hover:text-gray-900 hover:bg-gray-100/50"
            }`}
          >
            Administrators ({adminsList.length})
          </button>
        </div>

        {/* ================= TAB: OVERVIEW ================= */}
        {activeTab === "overview" && (
          <div className="space-y-8 animate-fadeIn">
            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              {/* Stat 1 */}
              <div className="bg-white border border-gray-150 rounded-3xl p-6 shadow-sm flex items-center justify-between">
                <div>
                  <p className="text-sm font-bold text-gray-400 uppercase tracking-wider">Total Sales</p>
                  <h3 className="text-3xl font-extrabold mt-1 text-gray-900">
                    ₹{totalRevenue.toLocaleString()}
                  </h3>
                  <p className="text-xs text-gray-500 mt-1">Excludes cancelled orders</p>
                </div>
                <div className="bg-emerald-50 text-emerald-600 p-4 rounded-2xl border border-emerald-100">
                  <DollarSign size={28} />
                </div>
              </div>

              {/* Stat 2 */}
              <div className="bg-white border border-gray-150 rounded-3xl p-6 shadow-sm flex items-center justify-between">
                <div>
                  <p className="text-sm font-bold text-gray-400 uppercase tracking-wider">Total Orders</p>
                  <h3 className="text-3xl font-extrabold mt-1 text-gray-900">
                    {totalOrdersCount}
                  </h3>
                  <p className="text-xs text-gray-500 mt-1">All states included</p>
                </div>
                <div className="bg-blue-50 text-blue-600 p-4 rounded-2xl border border-blue-100">
                  <ShoppingBag size={28} />
                </div>
              </div>

              {/* Stat 3 */}
              <div className="bg-white border border-gray-150 rounded-3xl p-6 shadow-sm flex items-center justify-between">
                <div>
                  <p className="text-sm font-bold text-gray-400 uppercase tracking-wider">Avg Order Value</p>
                  <h3 className="text-3xl font-extrabold mt-1 text-gray-900">
                    ₹{averageOrderValue.toLocaleString()}
                  </h3>
                  <p className="text-xs text-gray-500 mt-1">Per transaction average</p>
                </div>
                <div className="bg-purple-50 text-purple-600 p-4 rounded-2xl border border-purple-100">
                  <TrendingUp size={28} />
                </div>
              </div>

              {/* Stat 4 */}
              <div className="bg-white border border-gray-150 rounded-3xl p-6 shadow-sm flex items-center justify-between">
                <div>
                  <p className="text-sm font-bold text-gray-400 uppercase tracking-wider">Active Products</p>
                  <h3 className="text-3xl font-extrabold mt-1 text-gray-900">
                    {activeProductsCount}
                  </h3>
                  <p className="text-xs text-gray-500 mt-1">Live in store directory</p>
                </div>
                <div className="bg-amber-50 text-amber-600 p-4 rounded-2xl border border-amber-100">
                  <Package size={28} />
                </div>
              </div>
            </div>

            {/* Split Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              {/* Recent Orders */}
              <div className="lg:col-span-2 bg-white border border-gray-150 rounded-3xl p-6 shadow-sm">
                <div className="flex justify-between items-center mb-6">
                  <h3 className="text-lg font-extrabold text-gray-900">Recent Orders</h3>
                  <button 
                    onClick={() => setActiveTab("orders")}
                    className="text-xs font-bold text-blue-600 hover:text-blue-700 flex items-center gap-1 cursor-pointer"
                  >
                    View All Orders <ChevronRight size={14} />
                  </button>
                </div>

                {ordersTableError ? (
                  <div className="text-center py-10 text-gray-450 font-medium">Orders unavailable (Table missing)</div>
                ) : orders.length === 0 ? (
                  <div className="text-center py-10 text-gray-400 font-medium">No orders placed yet</div>
                ) : (
                  <div className="divide-y divide-gray-100">
                    {orders.slice(0, 5).map((order) => (
                      <div key={order.id} className="py-4 first:pt-0 last:pb-0 flex items-center justify-between gap-4">
                        <div className="flex items-center gap-3">
                          <div className="p-2.5 bg-gray-50 border border-gray-150 rounded-xl">
                            {getOrderStatusIcon(order.status)}
                          </div>
                          <div>
                            <p className="text-sm font-bold text-gray-800">Order #{order.id}</p>
                            <p className="text-xs text-gray-550 font-semibold">{order.payment_method} • {order.payment_status}</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="text-sm font-extrabold text-gray-900">₹{order.total_price.toLocaleString()}</p>
                          <p className="text-xxs font-bold text-gray-400 mt-0.5">
                            {new Date(order.created_at).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Quick Products Glance */}
              <div className="bg-white border border-gray-150 rounded-3xl p-6 shadow-sm">
                <div className="flex justify-between items-center mb-6">
                  <h3 className="text-lg font-extrabold text-gray-900">Recently Added Products</h3>
                  <button 
                    onClick={() => setActiveTab("products")}
                    className="text-xs font-bold text-blue-600 hover:text-blue-700 flex items-center gap-1 cursor-pointer"
                  >
                    Manage <ChevronRight size={14} />
                  </button>
                </div>

                {products.length === 0 ? (
                  <div className="text-center py-10 text-gray-400 font-medium">No products available</div>
                ) : (
                  <div className="space-y-4">
                    {products.slice(0, 4).map((product) => (
                      <div key={product.id} className="flex items-center gap-4 bg-gray-50/50 border border-gray-100 p-3 rounded-2xl">
                        <img 
                          src={product.image} 
                          alt={product.title} 
                          className="w-12 h-12 rounded-xl object-cover border border-gray-100 flex-shrink-0"
                        />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-bold text-gray-855 truncate">{product.title}</p>
                          <p className="text-xs text-blue-600 font-bold">₹{product.price.toLocaleString()}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ================= TAB: PRODUCTS ================= */}
        {activeTab === "products" && (
          <div className="space-y-8 animate-fadeIn">
            {/* Header / Add Button */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-5 border border-gray-150 rounded-3xl shadow-sm">
              <div className="relative flex-1 w-full max-w-md">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                <input
                  type="text"
                  placeholder="Search products by title..."
                  value={productSearch}
                  onChange={(e) => setProductSearch(e.target.value)}
                  className="pl-10 pr-4 py-2.5 w-full rounded-2xl border border-gray-250 bg-white text-sm text-gray-900 placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {!showAddForm && !editingProduct && (
                <button
                  onClick={() => setShowAddForm(true)}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-2xl bg-blue-600 text-white px-5 py-3 text-sm font-semibold hover:bg-blue-700 transition-all cursor-pointer shadow-md shadow-blue-500/10 hover:shadow-blue-500/25"
                >
                  <Plus size={18} />
                  Add New Product
                </button>
              )}
            </div>

            {/* Form: Add Product */}
            {showAddForm && (
              <div className="bg-white border border-gray-150 rounded-3xl p-6 shadow-md animate-slideDown">
                <div className="flex justify-between items-center mb-6">
                  <h2 className="text-xl font-extrabold text-gray-900">Add New Product</h2>
                  <button 
                    onClick={() => setShowAddForm(false)}
                    className="text-sm font-bold text-gray-500 hover:text-gray-800 cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                  <div>
                    <label className="block text-xs font-bold text-gray-450 uppercase mb-2">Product Title</label>
                    <input
                      className="border border-gray-250 p-3 rounded-2xl w-full bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="e.g. iPhone 15 Pro Max"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-450 uppercase mb-2">Price (INR)</label>
                    <input
                      type="number"
                      className="border border-gray-250 p-3 rounded-2xl w-full bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="e.g. 139900"
                      value={price}
                      onChange={(e) => setPrice(e.target.value)}
                    />
                  </div>

                  <div className="md:col-span-2">
                    <label className="block text-xs font-bold text-gray-450 uppercase mb-2">Product Image</label>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <span className="block text-xxs font-semibold text-gray-450 mb-1">Upload Local Image File</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => {
                            if (e.target.files && e.target.files[0]) {
                              handleImageUpload(e.target.files[0], false);
                            }
                          }}
                          className="border border-gray-250 p-2.5 rounded-2xl w-full bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 file:mr-4 file:py-1.5 file:px-3.5 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 cursor-pointer"
                          disabled={uploading}
                        />
                        {uploading && <p className="text-xs text-blue-600 font-semibold mt-1">Uploading image...</p>}
                      </div>
                      <div>
                        <span className="block text-xxs font-semibold text-gray-450 mb-1">Or paste Image URL</span>
                        <input
                          className="border border-gray-250 p-3 rounded-2xl w-full bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                          placeholder="e.g. https://images.unsplash.com/photo-..."
                          value={image}
                          onChange={(e) => setImage(e.target.value)}
                        />
                      </div>
                    </div>
                    {image && (
                      <div className="mt-3 relative w-32 h-24 border border-gray-200 rounded-xl overflow-hidden bg-gray-50">
                        <img src={image} alt="Preview" className="w-full h-full object-cover" />
                        <button
                          type="button"
                          onClick={() => setImage("")}
                          className="absolute top-1 right-1 bg-red-650 text-white rounded-full p-1 hover:bg-red-800 transition cursor-pointer"
                          aria-label="Remove Image"
                        >
                          <XCircle size={14} />
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="md:col-span-2">
                    <label className="block text-xs font-bold text-gray-450 uppercase mb-2">Description</label>
                    <textarea
                      rows={3}
                      className="border border-gray-250 p-3 rounded-2xl w-full bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="Product details, specs, package inclusions..."
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                    />
                  </div>
                </div>

                <div className="flex justify-end gap-3">
                  <button
                    onClick={() => setShowAddForm(false)}
                    className="border border-gray-300 rounded-2xl px-5 py-3 text-sm font-semibold text-gray-700 hover:bg-gray-150 transition cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={addProduct}
                    className="bg-blue-600 text-white px-6 py-3 rounded-2xl text-sm font-semibold hover:bg-blue-700 transition cursor-pointer shadow-md shadow-blue-500/15"
                  >
                    Add Product
                  </button>
                </div>
              </div>
            )}

            {/* Form: Edit Product */}
            {editingProduct && (
              <div className="bg-white border border-blue-200 rounded-3xl p-6 shadow-md animate-slideDown ring-2 ring-blue-500/20">
                <div className="flex justify-between items-center mb-6">
                  <div className="flex items-center gap-2">
                    <span className="p-1.5 bg-blue-50 text-blue-600 rounded-lg"><Edit size={16} /></span>
                    <h2 className="text-xl font-extrabold text-gray-900">Edit Product: {editingProduct.title}</h2>
                  </div>
                  <button 
                    onClick={() => setEditingProduct(null)}
                    className="text-sm font-bold text-gray-500 hover:text-gray-800 cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                  <div>
                    <label className="block text-xs font-bold text-gray-450 uppercase mb-2">Product Title</label>
                    <input
                      className="border border-gray-250 p-3 rounded-2xl w-full bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                      value={editTitle}
                      onChange={(e) => setEditTitle(e.target.value)}
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-450 uppercase mb-2">Price (INR)</label>
                    <input
                      type="number"
                      className="border border-gray-250 p-3 rounded-2xl w-full bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                      value={editPrice}
                      onChange={(e) => setEditPrice(e.target.value)}
                    />
                  </div>

                  <div className="md:col-span-2">
                    <label className="block text-xs font-bold text-gray-450 uppercase mb-2">Product Image</label>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <span className="block text-xxs font-semibold text-gray-450 mb-1">Upload Local Image File</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => {
                            if (e.target.files && e.target.files[0]) {
                              handleImageUpload(e.target.files[0], true);
                            }
                          }}
                          className="border border-gray-250 p-2.5 rounded-2xl w-full bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 file:mr-4 file:py-1.5 file:px-3.5 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 cursor-pointer"
                          disabled={editUploading}
                        />
                        {editUploading && <p className="text-xs text-blue-600 font-semibold mt-1">Uploading image...</p>}
                      </div>
                      <div>
                        <span className="block text-xxs font-semibold text-gray-450 mb-1">Or paste Image URL</span>
                        <input
                          className="border border-gray-250 p-3 rounded-2xl w-full bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                          placeholder="e.g. https://images.unsplash.com/photo-..."
                          value={editImage}
                          onChange={(e) => setEditImage(e.target.value)}
                        />
                      </div>
                    </div>
                    {editImage && (
                      <div className="mt-3 relative w-32 h-24 border border-gray-200 rounded-xl overflow-hidden bg-gray-50">
                        <img src={editImage} alt="Preview" className="w-full h-full object-cover" />
                        <button
                          type="button"
                          onClick={() => setEditImage("")}
                          className="absolute top-1 right-1 bg-red-650 text-white rounded-full p-1 hover:bg-red-800 transition cursor-pointer"
                          aria-label="Remove Image"
                        >
                          <XCircle size={14} />
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="md:col-span-2">
                    <label className="block text-xs font-bold text-gray-450 uppercase mb-2">Description</label>
                    <textarea
                      rows={3}
                      className="border border-gray-250 p-3 rounded-2xl w-full bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                      value={editDescription}
                      onChange={(e) => setEditDescription(e.target.value)}
                    />
                  </div>
                </div>

                <div className="flex justify-end gap-3">
                  <button
                    onClick={() => setEditingProduct(null)}
                    className="border border-gray-300 rounded-2xl px-5 py-3 text-sm font-semibold text-gray-700 hover:bg-gray-150 transition cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={saveProductEdit}
                    className="bg-blue-600 text-white px-6 py-3 rounded-2xl inline-flex items-center gap-2 text-sm font-semibold hover:bg-blue-700 transition cursor-pointer shadow-md shadow-blue-500/15"
                  >
                    <Save size={16} />
                    Save Changes
                  </button>
                </div>
              </div>
            )}

            {/* Products Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {products
                .filter((p) => p.title.toLowerCase().includes(productSearch.toLowerCase()))
                .map((product) => (
                  <div
                    key={product.id}
                    className="bg-white border border-gray-150 rounded-3xl overflow-hidden shadow-sm hover:shadow-md transition-all flex flex-col h-full"
                  >
                    <div className="relative">
                      <img
                        src={product.image}
                        alt={product.title}
                        className="w-full h-48 object-cover border-b border-gray-100"
                      />
                      <span className="absolute top-3 right-3 bg-white/95 backdrop-blur shadow px-3 py-1.5 rounded-xl text-sm font-extrabold text-blue-700">
                        ₹{product.price.toLocaleString()}
                      </span>
                    </div>

                    <div className="p-5 flex-1 flex flex-col justify-between">
                      <div>
                        <h3 className="text-lg font-bold text-gray-900 line-clamp-1">
                          {product.title}
                        </h3>
                        <p className="text-xs text-gray-500 line-clamp-2 mt-2 leading-relaxed">
                          {product.description}
                        </p>
                      </div>

                      <div className="grid grid-cols-2 gap-3 mt-6">
                        <button
                          onClick={() => startEditProduct(product)}
                          className="inline-flex items-center justify-center gap-2 border border-gray-250 rounded-xl px-4 py-2.5 text-xs font-semibold text-gray-700 hover:bg-gray-50 hover:text-gray-950 transition cursor-pointer"
                        >
                          <Edit size={14} />
                          Edit
                        </button>
                        <button
                          onClick={() => deleteProduct(product.id)}
                          className="inline-flex items-center justify-center gap-2 border border-rose-200 bg-rose-50 rounded-xl px-4 py-2.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 transition cursor-pointer"
                        >
                          <Trash2 size={14} />
                          Delete
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        )}

        {/* ================= TAB: ORDERS ================= */}
        {activeTab === "orders" && (
          <div className="space-y-8 animate-fadeIn">
            {/* Search and filter bar */}
            <div className="flex flex-col md:flex-row gap-4 bg-white p-5 border border-gray-150 rounded-3xl shadow-sm justify-between">
              <div className="relative flex-1 w-full max-w-md">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                <input
                  type="text"
                  placeholder="Search orders by customer email..."
                  value={orderSearch}
                  onChange={(e) => setOrderSearch(e.target.value)}
                  className="pl-10 pr-4 py-2.5 w-full rounded-2xl border border-gray-250 bg-white text-sm text-gray-900 placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="flex items-center gap-2">
                <label className="text-xs font-bold text-gray-450 uppercase tracking-wider whitespace-nowrap">Filter Status:</label>
                <select
                  value={orderFilter}
                  onChange={(e) => setOrderFilter(e.target.value)}
                  className="border border-gray-250 bg-white px-4 py-2.5 text-sm rounded-2xl font-semibold text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="all">All Statuses</option>
                  <option value="pending">Pending</option>
                  <option value="shipped">Shipped</option>
                  <option value="delivered">Delivered</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </div>
            </div>

            {/* Orders Listing */}
            {ordersTableError ? (
              <div className="bg-white border border-gray-150 rounded-3xl p-10 text-center text-gray-550 shadow-sm">
                <AlertCircle className="mx-auto text-amber-500 mb-3" size={32} />
                <h4 className="font-bold text-gray-900 mb-1">Orders data missing</h4>
                <p className="text-sm text-gray-500">Please review the setup alert banner above to initialize the orders database table.</p>
              </div>
            ) : orders.length === 0 ? (
              <div className="bg-white border border-gray-150 rounded-3xl p-10 text-center text-gray-400 font-medium shadow-sm">
                No orders found in the database.
              </div>
            ) : (
              <div className="space-y-6">
                {orders
                  .filter((o) => {
                    const matchesSearch = o.user_email.toLowerCase().includes(orderSearch.toLowerCase());
                    const matchesFilter = orderFilter === "all" || o.status.toLowerCase() === orderFilter.toLowerCase();
                    return matchesSearch && matchesFilter;
                  })
                  .map((order) => {
                    const orderItems: Product[] = Array.isArray(order.items) ? order.items : [];

                    return (
                      <div
                        key={order.id}
                        className="bg-white border border-gray-150 rounded-3xl shadow-sm overflow-hidden"
                      >
                        {/* Header details */}
                        <div className="bg-gray-50 border-b border-gray-100 px-6 py-4 flex flex-wrap justify-between items-center gap-4">
                          <div className="flex items-center gap-5">
                            <div>
                              <p className="text-xxs font-bold text-gray-400 uppercase tracking-wider">Order ID</p>
                              <p className="text-sm font-mono font-bold text-gray-750">#{order.id}</p>
                            </div>
                            <div>
                              <p className="text-xxs font-bold text-gray-400 uppercase tracking-wider">Date Placed</p>
                              <p className="text-sm font-semibold text-gray-650">
                                {new Date(order.created_at).toLocaleString()}
                              </p>
                            </div>
                            <div>
                              <p className="text-xxs font-bold text-gray-400 uppercase tracking-wider">Customer</p>
                              <p className="text-sm font-semibold text-gray-800 truncate max-w-[150px]">{order.user_email}</p>
                            </div>
                            <div>
                              <p className="text-xxs font-bold text-gray-400 uppercase tracking-wider">Payment details</p>
                              <div className="flex items-center gap-2 mt-0.5">
                                <span className="text-xxs font-bold text-gray-500 uppercase tracking-wider">
                                  {getPaymentMethodLabel(order.payment_method)}
                                </span>
                                <span className={`inline-flex items-center rounded-md px-1.5 py-0.5 text-xxs font-extrabold border ${getPaymentStatusBadgeClass(order.payment_status)}`}>
                                  {order.payment_status}
                                </span>
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-4">
                            <span className="text-2xl font-extrabold text-blue-700">
                              ₹{order.total_price.toLocaleString()}
                            </span>

                            {/* Dropdowns */}
                            <div className="flex flex-col gap-1.5">
                              {/* Order Status Select */}
                              <div className="flex items-center gap-2">
                                <span className={`inline-flex items-center gap-1 px-2 py-0.5 text-xxs font-semibold rounded-full border ${getOrderStatusBadgeClass(order.status)}`}>
                                  {order.status}
                                </span>

                                <select
                                  value={order.status}
                                  onChange={(e) => updateOrderStatus(order.id, e.target.value)}
                                  className="border border-gray-200 bg-white text-xxs px-2 py-1.5 rounded-lg font-bold text-gray-700 focus:outline-none focus:ring-1 focus:ring-blue-500 cursor-pointer shadow-sm"
                                >
                                  <option value="Pending">Pending</option>
                                  <option value="Shipped">Shipped</option>
                                  <option value="Delivered">Delivered</option>
                                  <option value="Cancelled">Cancelled</option>
                                </select>
                              </div>

                              {/* Payment Status Select */}
                              <div className="flex items-center gap-2">
                                <span className={`inline-flex items-center gap-1 px-2 py-0.5 text-xxs font-semibold rounded-full border ${getPaymentStatusBadgeClass(order.payment_status)}`}>
                                  Payment: {order.payment_status}
                                </span>

                                <select
                                  value={order.payment_status}
                                  onChange={(e) => updateOrderPaymentStatus(order.id, e.target.value)}
                                  className="border border-gray-200 bg-white text-xxs px-2 py-1.5 rounded-lg font-bold text-gray-700 focus:outline-none focus:ring-1 focus:ring-blue-500 cursor-pointer shadow-sm"
                                >
                                  <option value="Pending">Pending</option>
                                  <option value="Paid">Paid</option>
                                </select>
                              </div>
                            </div>
                          </div>
                        </div>
                                          {/* Order Items */}
                        <div className="p-6 divide-y divide-gray-150">
                          {orderItems.map((item, index) => (
                            <div
                              key={`${item.id}-${index}`}
                              className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-4"
                            >
                              <div className="flex items-center gap-4">
                                <img
                                  src={item.image}
                                  alt={item.title}
                                  className="w-14 h-14 rounded-xl object-cover border border-gray-100 flex-shrink-0"
                                />
                                <div>
                                  <h4 className="font-bold text-gray-900 text-sm line-clamp-1">{item.title}</h4>
                                  <p className="text-xs text-gray-550 line-clamp-1 mt-0.5">{item.description}</p>
                                </div>
                              </div>
                              <span className="font-bold text-gray-900 text-sm">
                                ₹{item.price.toLocaleString()}
                              </span>
                            </div>
                          ))}
                          {order.discount_amount && order.discount_amount > 0 ? (
                            <div className="pt-3 flex justify-between items-center text-xs font-semibold text-gray-650">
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

                        {/* Shipping & Contact Details */}
                        {order.shipping_address && (
                          <div className="bg-gray-50 border-t border-gray-100 px-6 py-4 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 text-xs">
                            <div>
                              <span className="block text-xxs font-bold text-gray-450 uppercase tracking-wider mb-1">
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
                              <div>
                                <span className="block text-xxs font-bold text-gray-450 uppercase tracking-wider mb-1 md:text-right">
                                  Contact Phone
                                </span>
                                <p className="font-bold text-gray-700 font-mono md:text-right">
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
        )}

        {/* ================= TAB: COUPONS ================= */}
        {activeTab === "coupons" && (
          <div className="space-y-8 animate-fadeIn">
            {/* Header and Add Button */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-5 border border-gray-150 rounded-3xl shadow-sm">
              <div>
                <h3 className="text-lg font-extrabold text-gray-900">Manage Coupons</h3>
                <p className="text-xs text-gray-500 mt-0.5">Create, edit, toggle active status, and delete promotional discount codes.</p>
              </div>

              {!showAddCouponForm && (
                <button
                  onClick={() => setShowAddCouponForm(true)}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-2xl bg-blue-600 text-white px-5 py-3 text-sm font-semibold hover:bg-blue-700 transition-all cursor-pointer shadow-md shadow-blue-500/10 hover:shadow-blue-500/25"
                >
                  <Plus size={18} />
                  Create Coupon
                </button>
              )}
            </div>

            {/* Create Coupon Form */}
            {showAddCouponForm && (
              <div className="bg-white border border-gray-150 rounded-3xl p-6 shadow-md animate-slideDown">
                <h4 className="text-base font-extrabold text-gray-900 mb-4">Create New Discount Coupon</h4>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
                  <div>
                    <label className="block text-xs font-bold text-gray-450 uppercase mb-2">Coupon Code</label>
                    <input
                      className="border border-gray-250 p-3 rounded-2xl w-full bg-white text-sm uppercase focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="e.g. DISCOUNT20"
                      value={newCouponCode}
                      onChange={(e) => setNewCouponCode(e.target.value)}
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-450 uppercase mb-2">Discount Type</label>
                    <select
                      value={newCouponType}
                      onChange={(e) => setNewCouponType(e.target.value as "percentage" | "fixed")}
                      className="border border-gray-250 p-3 rounded-2xl w-full bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="percentage">Percentage (%)</option>
                      <option value="fixed">Fixed Amount (₹)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-450 uppercase mb-2">
                      Discount Value {newCouponType === "percentage" ? "(%)" : "(₹)"}
                    </label>
                    <input
                      type="number"
                      className="border border-gray-250 p-3 rounded-2xl w-full bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder={newCouponType === "percentage" ? "e.g. 15" : "e.g. 250"}
                      value={newCouponValue}
                      onChange={(e) => setNewCouponValue(e.target.value)}
                    />
                  </div>
                </div>

                <div className="flex justify-end gap-3">
                  <button
                    onClick={() => setShowAddCouponForm(false)}
                    className="border border-gray-300 rounded-2xl px-5 py-3 text-sm font-semibold text-gray-700 hover:bg-gray-150 transition cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={addCoupon}
                    className="bg-blue-600 text-white px-6 py-3 rounded-2xl text-sm font-semibold hover:bg-blue-700 transition cursor-pointer shadow-md shadow-blue-500/15"
                  >
                    Save Coupon
                  </button>
                </div>
              </div>
            )}

            {/* Coupons Table */}
            {couponsLoading ? (
              <div className="text-center py-10">
                <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto"></div>
                <p className="text-gray-500 mt-2 text-sm font-semibold">Fetching coupons...</p>
              </div>
            ) : coupons.length === 0 ? (
              <div className="bg-white border border-gray-150 rounded-3xl p-10 text-center text-gray-450 shadow-sm">
                No coupons available. Create one to enable checkout discounts.
              </div>
            ) : (
              <div className="bg-white border border-gray-150 rounded-3xl overflow-hidden shadow-sm">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-gray-50 border-b border-gray-150 text-xxs font-bold text-gray-450 uppercase tracking-wider">
                        <th className="px-6 py-4">Code</th>
                        <th className="px-6 py-4">Discount Type</th>
                        <th className="px-6 py-4">Value</th>
                        <th className="px-6 py-4">Status</th>
                        <th className="px-6 py-4">Created At</th>
                        <th className="px-6 py-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 text-sm font-medium text-gray-700">
                      {coupons.map((coupon) => (
                        <tr key={coupon.code} className="hover:bg-gray-50/50 transition">
                          <td className="px-6 py-4 font-mono font-bold text-gray-900">{coupon.code}</td>
                          <td className="px-6 py-4 capitalize">{coupon.discount_type}</td>
                          <td className="px-6 py-4 font-semibold">
                            {coupon.discount_type === "percentage" ? `${coupon.discount_value}%` : `₹${coupon.discount_value.toLocaleString()}`}
                          </td>
                          <td className="px-6 py-4">
                            <button
                              onClick={() => toggleCouponStatus(coupon.code, coupon.active)}
                              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border transition-all cursor-pointer ${
                                coupon.active
                                  ? "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100"
                                  : "bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100"
                              }`}
                            >
                              {coupon.active ? "Active" : "Inactive"}
                            </button>
                          </td>
                          <td className="px-6 py-4 text-xs text-gray-500">
                            {new Date(coupon.created_at).toLocaleDateString()}
                          </td>
                          <td className="px-6 py-4 text-right">
                            <button
                              onClick={() => deleteCoupon(coupon.code)}
                              className="p-2 text-rose-600 hover:text-rose-800 hover:bg-rose-50 rounded-xl transition cursor-pointer"
                              aria-label={`Delete Coupon ${coupon.code}`}
                            >
                              <Trash2 size={16} />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ================= TAB: ADMINS ================= */}
        {activeTab === "admins" && (
          <div className="space-y-8 animate-fadeIn">
            {/* Header and Add Form */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              <div className="bg-white border border-gray-150 rounded-3xl p-6 shadow-sm flex flex-col justify-between h-fit">
                <div>
                  <h3 className="text-lg font-extrabold text-gray-900 mb-1">Add Administrator</h3>
                  <p className="text-xs text-gray-500 mb-6 leading-relaxed">
                    Grant administrative rights to another user email. Admins can manage products, view transactions, and modify site settings.
                  </p>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-gray-450 uppercase mb-2">User Email Address</label>
                    <input
                      type="email"
                      className="border border-gray-250 p-3 rounded-2xl w-full bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="e.g. employee@company.com"
                      value={newAdminEmail}
                      onChange={(e) => setNewAdminEmail(e.target.value)}
                    />
                  </div>

                  <button
                    onClick={addAdmin}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-blue-600 text-white px-5 py-3 text-sm font-semibold hover:bg-blue-700 transition-all cursor-pointer shadow-md shadow-blue-500/10 hover:shadow-blue-500/25"
                  >
                    <Plus size={16} />
                    Add Administrator
                  </button>
                </div>
              </div>

              {/* Admins List */}
              <div className="lg:col-span-2 bg-white border border-gray-150 rounded-3xl p-6 shadow-sm">
                <h3 className="text-lg font-extrabold text-gray-900 mb-1">Administrators Directory</h3>
                <p className="text-xs text-gray-500 mb-6">List of active administrator emails currently registered in the database.</p>

                {adminsLoading ? (
                  <div className="text-center py-10">
                    <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto"></div>
                    <p className="text-gray-500 mt-2 text-sm font-semibold">Loading administrators...</p>
                  </div>
                ) : (
                  <div className="divide-y divide-gray-100">
                    {adminsList.map((email) => (
                      <div key={email} className="py-4 first:pt-0 last:pb-0 flex items-center justify-between gap-4">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-gray-100 border border-gray-200 flex items-center justify-center text-sm font-bold text-gray-700 uppercase">
                            {email.substring(0, 2)}
                          </div>
                          <div>
                            <p className="text-sm font-bold text-gray-800">{email}</p>
                            {email === adminEmail && (
                              <span className="text-xxs font-black uppercase text-blue-600 tracking-wider">You (Active Session)</span>
                            )}
                          </div>
                        </div>

                        <button
                          onClick={() => deleteAdmin(email)}
                          disabled={email === adminEmail}
                          className={`p-2 rounded-xl transition cursor-pointer ${
                            email === adminEmail
                              ? "text-gray-300 bg-gray-50 cursor-not-allowed"
                              : "text-rose-600 hover:text-rose-800 hover:bg-rose-50"
                          }`}
                          aria-label={`Remove Administrator ${email}`}
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
