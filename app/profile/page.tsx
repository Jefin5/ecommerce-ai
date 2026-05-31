"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../lib/supabase";
import Link from "next/link";
import {
  User as UserIcon,
  MapPin,
  Phone,
  Mail,
  Plus,
  Edit,
  Trash2,
  Check,
  CheckCircle,
  Home,
  Briefcase,
  Compass,
  ChevronRight,
  Loader2,
  X,
  ArrowLeft
} from "lucide-react";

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

export default function ProfilePage() {
  const router = useRouter();
  
  // States
  const [loading, setLoading] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingAddress, setSavingAddress] = useState(false);
  const [userEmail, setUserEmail] = useState("");
  
  // Profile Fields
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  
  // Address List
  const [addresses, setAddresses] = useState<Address[]>([]);
  
  // Modal / Form States for Address
  const [showAddressModal, setShowAddressModal] = useState(false);
  const [editingAddress, setEditingAddress] = useState<Address | null>(null);
  
  // Address Form Fields
  const [addressLabel, setAddressLabel] = useState("Home");
  const [recipientName, setRecipientName] = useState("");
  const [streetAddress, setStreetAddress] = useState("");
  const [city, setCity] = useState("");
  const [shippingState, setShippingState] = useState("");
  const [zip, setZip] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [isDefaultAddress, setIsDefaultAddress] = useState(false);

  useEffect(() => {
    const checkAuthAndLoad = async () => {
      const { data } = await supabase.auth.getUser();

      if (!data.user) {
        router.replace("/login");
        return;
      }

      const email = data.user.email || "";
      setUserEmail(email);

      // Load Profile Info
      const { data: profileData } = await supabase
        .from("profiles")
        .select("*")
        .eq("user_email", email)
        .single();

      if (profileData) {
        setFullName(profileData.full_name || "");
        setPhone(profileData.phone || "");
      }

      // Load Addresses
      await fetchAddresses(email);
      setLoading(false);
    };

    checkAuthAndLoad();
  }, [router]);

  const fetchAddresses = async (email: string) => {
    const { data } = await supabase
      .from("addresses")
      .select("*")
      .eq("user_email", email)
      .order("is_default", { ascending: false })
      .order("created_at", { ascending: false });

    setAddresses(data || []);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);

    try {
      const { error } = await supabase
        .from("profiles")
        .upsert({
          user_email: userEmail,
          full_name: fullName,
          phone: phone
        });

      if (error) throw error;
      alert("Profile updated successfully!");
    } catch (error: any) {
      alert("Failed to update profile: " + error.message);
    } finally {
      setSavingProfile(false);
    }
  };

  const openAddAddressModal = () => {
    setEditingAddress(null);
    setAddressLabel("Home");
    setRecipientName(fullName); // Default to profile name
    setStreetAddress("");
    setCity("");
    setShippingState("");
    setZip("");
    setContactPhone(phone); // Default to profile phone
    setIsDefaultAddress(addresses.length === 0); // Default to true if first address
    setShowAddressModal(true);
  };

  const openEditAddressModal = (address: Address) => {
    setEditingAddress(address);
    setAddressLabel(address.label);
    setRecipientName(address.shipping_name);
    setStreetAddress(address.shipping_address);
    setCity(address.shipping_city);
    setShippingState(address.shipping_state || "");
    setZip(address.shipping_zip);
    setContactPhone(address.shipping_phone);
    setIsDefaultAddress(address.is_default);
    setShowAddressModal(true);
  };

  const handleSaveAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!recipientName || !streetAddress || !city || !shippingState || !zip || !contactPhone) {
      alert("Please fill out all address fields.");
      return;
    }
    if (contactPhone.length < 10) {
      alert("Phone number must be at least 10 digits.");
      return;
    }

    setSavingAddress(true);

    try {
      let isDefaultVal = isDefaultAddress;
      if (addresses.length === 0) {
        isDefaultVal = true; // Ensure first address is default
      }

      // If this address is set as default, unset others first
      if (isDefaultVal) {
        await supabase
          .from("addresses")
          .update({ is_default: false })
          .eq("user_email", userEmail);
      }

      if (editingAddress) {
        // Update
        const { error } = await supabase
          .from("addresses")
          .update({
            label: addressLabel,
            shipping_name: recipientName,
            shipping_address: streetAddress,
            shipping_city: city,
            shipping_state: shippingState,
            shipping_zip: zip,
            shipping_phone: contactPhone,
            is_default: isDefaultVal
          })
          .eq("id", editingAddress.id);

        if (error) throw error;
      } else {
        // Insert
        const { error } = await supabase
          .from("addresses")
          .insert([
            {
              user_email: userEmail,
              label: addressLabel,
              shipping_name: recipientName,
              shipping_address: streetAddress,
              shipping_city: city,
              shipping_state: shippingState,
              shipping_zip: zip,
              shipping_phone: contactPhone,
              is_default: isDefaultVal
            }
          ]);

        if (error) throw error;
      }

      setShowAddressModal(false);
      await fetchAddresses(userEmail);
      alert(editingAddress ? "Address updated!" : "New address saved!");
    } catch (error: any) {
      alert("Error saving address: " + error.message);
    } finally {
      setSavingAddress(false);
    }
  };

  const handleDeleteAddress = async (addressId: number, isDefault: boolean) => {
    if (!confirm("Are you sure you want to delete this address?")) return;

    try {
      const { error } = await supabase
        .from("addresses")
        .delete()
        .eq("id", addressId);

      if (error) throw error;

      // If we deleted the default address, and we have remaining addresses, set the first one as default
      if (isDefault && addresses.length > 1) {
        const remaining = addresses.filter(a => a.id !== addressId);
        await supabase
          .from("addresses")
          .update({ is_default: true })
          .eq("id", remaining[0].id);
      }

      await fetchAddresses(userEmail);
      alert("Address deleted successfully!");
    } catch (error: any) {
      alert("Failed to delete address: " + error.message);
    }
  };

  const handleSetDefault = async (addressId: number) => {
    try {
      // Unset all default
      await supabase
        .from("addresses")
        .update({ is_default: false })
        .eq("user_email", userEmail);

      // Set target default
      const { error } = await supabase
        .from("addresses")
        .update({ is_default: true })
        .eq("id", addressId);

      if (error) throw error;

      await fetchAddresses(userEmail);
    } catch (error: any) {
      alert("Failed to set default address: " + error.message);
    }
  };

  const getLabelIcon = (label: string) => {
    switch (label.toLowerCase()) {
      case "home":
        return <Home size={14} className="text-blue-600" />;
      case "work":
        return <Briefcase size={14} className="text-indigo-600" />;
      default:
        return <Compass size={14} className="text-gray-550" />;
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-3 bg-gray-50 text-gray-900">
        <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
        <p className="text-gray-500 font-medium">Loading profile details...</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl p-6 md:p-8 text-gray-900 bg-gray-50 min-h-[85vh]">
      
      {/* Address Form Modal */}
      {showAddressModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-6 select-none animate-fadeIn">
          <div className="w-full max-w-lg bg-white rounded-3xl p-6 md:p-8 border border-gray-200 shadow-2xl flex flex-col animate-scaleIn max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-black text-gray-950">
                {editingAddress ? "Edit Saved Address" : "Add New Address"}
              </h3>
              <button 
                onClick={() => setShowAddressModal(false)}
                className="p-1 rounded-full hover:bg-gray-100 text-gray-400 hover:text-gray-700 transition"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSaveAddress} className="space-y-4">
              {/* Label Selector */}
              <div>
                <label className="block text-xxs font-bold text-gray-450 uppercase mb-2">Address Label</label>
                <div className="grid grid-cols-3 gap-2">
                  {["Home", "Work", "Other"].map((l) => (
                    <button
                      key={l}
                      type="button"
                      onClick={() => setAddressLabel(l)}
                      className={`py-2 px-4 border rounded-xl font-semibold text-xs transition cursor-pointer flex items-center justify-center gap-1.5 ${
                        addressLabel === l
                          ? "border-blue-600 bg-blue-50/50 text-blue-700"
                          : "border-gray-200 hover:border-gray-300 text-gray-650 hover:text-gray-900"
                      }`}
                    >
                      {getLabelIcon(l)}
                      {l}
                    </button>
                  ))}
                </div>
              </div>

              {/* Recipient Name */}
              <div>
                <label className="block text-xxs font-bold text-gray-450 uppercase mb-2">Recipient Name</label>
                <input
                  type="text"
                  placeholder="Full Name"
                  required
                  className="px-4 py-2.5 w-full rounded-xl border border-gray-250 bg-white text-sm text-gray-905 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all shadow-sm"
                  value={recipientName}
                  onChange={(e) => setRecipientName(e.target.value)}
                />
              </div>

              {/* Street Address */}
              <div>
                <label className="block text-xxs font-bold text-gray-450 uppercase mb-2">Street Address</label>
                <input
                  type="text"
                  placeholder="House Number, Building, Locality"
                  required
                  className="px-4 py-2.5 w-full rounded-xl border border-gray-250 bg-white text-sm text-gray-905 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all shadow-sm"
                  value={streetAddress}
                  onChange={(e) => setStreetAddress(e.target.value)}
                />
              </div>

              {/* City, State & Zip Code */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xxs font-bold text-gray-450 uppercase mb-2">City</label>
                  <input
                    type="text"
                    placeholder="City"
                    required
                    className="px-4 py-2.5 w-full rounded-xl border border-gray-250 bg-white text-sm text-gray-905 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all shadow-sm"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-xxs font-bold text-gray-450 uppercase mb-2">State</label>
                  <input
                    type="text"
                    placeholder="State"
                    required
                    className="px-4 py-2.5 w-full rounded-xl border border-gray-250 bg-white text-sm text-gray-905 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all shadow-sm"
                    value={shippingState}
                    onChange={(e) => setShippingState(e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-xxs font-bold text-gray-450 uppercase mb-2">PIN Code</label>
                  <input
                    type="text"
                    placeholder="6-digit ZIP"
                    required
                    className="px-4 py-2.5 w-full rounded-xl border border-gray-250 bg-white text-sm text-gray-905 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all shadow-sm"
                    value={zip}
                    onChange={(e) => setZip(e.target.value.replace(/\D/g, "").slice(0, 6))}
                  />
                </div>
              </div>

              {/* Contact Phone */}
              <div>
                <label className="block text-xxs font-bold text-gray-450 uppercase mb-2">Contact Phone</label>
                <input
                  type="tel"
                  placeholder="10-digit number"
                  required
                  className="px-4 py-2.5 w-full rounded-xl border border-gray-250 bg-white text-sm text-gray-905 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all shadow-sm"
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value.replace(/\D/g, "").slice(0, 10))}
                />
              </div>

              {/* Default Address Checkbox */}
              <div className="flex items-center gap-2 pt-2">
                <input
                  type="checkbox"
                  id="defaultAddressCheckbox"
                  className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                  checked={isDefaultAddress}
                  disabled={editingAddress?.is_default} // Cannot unset default directly if it is the only default
                  onChange={(e) => setIsDefaultAddress(e.target.checked)}
                />
                <label htmlFor="defaultAddressCheckbox" className="text-xs font-semibold text-gray-700 select-none">
                  Set as Default Shipping Address
                </label>
              </div>

              {/* Submit Buttons */}
              <div className="flex justify-end gap-3 pt-4 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setShowAddressModal(false)}
                  className="px-4 py-2.5 rounded-xl border border-gray-250 bg-white text-xs font-bold text-gray-700 hover:bg-gray-50 transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingAddress}
                  className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-xs font-bold text-white transition flex items-center gap-1.5 cursor-pointer shadow-md shadow-blue-500/10"
                >
                  {savingAddress && <Loader2 size={13} className="animate-spin" />}
                  {savingAddress ? "Saving..." : "Save Address"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Breadcrumbs */}
      <div className="mb-8">
        <p className="text-xs text-gray-500 font-bold uppercase tracking-wider flex items-center gap-1">
          <Link href="/" className="hover:text-gray-900 transition">Store</Link>
          <ChevronRight size={12} />
          <span className="text-gray-900">Profile</span>
        </p>
        <h1 className="text-4xl font-extrabold tracking-tight mt-1 text-gray-900">Account Management</h1>
      </div>

      <div className="flex flex-col lg:flex-row gap-8 items-start">
        
        {/* Left Column: Profile Card */}
        <div className="w-full lg:w-1/3">
          <div className="bg-white border border-gray-150 rounded-3xl p-6 shadow-sm">
            <div className="flex items-center gap-3.5 mb-6 pb-4 border-b border-gray-100">
              <div className="bg-blue-50 text-blue-600 p-3 rounded-2xl border border-blue-100">
                <UserIcon size={24} />
              </div>
              <div>
                <h3 className="text-lg font-black text-gray-950">Profile Details</h3>
                <p className="text-xxs text-gray-400 font-bold uppercase tracking-wider">Personal Settings</p>
              </div>
            </div>

            <form onSubmit={handleSaveProfile} className="space-y-4">
              <div>
                <label className="block text-xxs font-bold text-gray-450 uppercase mb-2">Email Address</label>
                <div className="flex items-center gap-2 px-4 py-3 rounded-2xl border border-gray-200 bg-gray-50 text-sm text-gray-500 font-medium cursor-not-allowed select-none">
                  <Mail size={16} className="text-gray-400 flex-shrink-0" />
                  <span className="truncate">{userEmail}</span>
                </div>
                <p className="text-xxs text-gray-450 font-semibold mt-1.5 ml-1">
                  Email is locked and used for authentication.
                </p>
              </div>

              <div>
                <label className="block text-xxs font-bold text-gray-450 uppercase mb-2">Full Name</label>
                <input
                  type="text"
                  placeholder="Your Name"
                  required
                  className="px-4 py-3 w-full rounded-2xl border border-gray-250 bg-white text-sm text-gray-905 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all shadow-sm"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-xxs font-bold text-gray-450 uppercase mb-2">Phone Number</label>
                <div className="relative">
                  <input
                    type="tel"
                    placeholder="10-digit Phone"
                    required
                    className="pl-10 pr-4 py-3 w-full rounded-2xl border border-gray-250 bg-white text-sm text-gray-905 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all shadow-sm font-mono"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))}
                  />
                  <Phone size={14} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
                </div>
              </div>

              <button
                type="submit"
                disabled={savingProfile}
                className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-blue-600 hover:bg-blue-700 py-3.5 text-sm font-bold text-white transition cursor-pointer shadow-md shadow-blue-500/10"
              >
                {savingProfile && <Loader2 size={16} className="animate-spin" />}
                {savingProfile ? "Updating..." : "Update Profile Info"}
              </button>
            </form>
          </div>
        </div>

        {/* Right Column: Address Book */}
        <div className="w-full lg:w-2/3 space-y-6">
          <div className="bg-white border border-gray-150 rounded-3xl p-6 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6 pb-4 border-b border-gray-100">
              <div className="flex items-center gap-3.5">
                <div className="bg-indigo-50 text-indigo-600 p-3 rounded-2xl border border-indigo-100">
                  <MapPin size={24} />
                </div>
                <div>
                  <h3 className="text-lg font-black text-gray-950">Address Book</h3>
                  <p className="text-xxs text-gray-400 font-bold uppercase tracking-wider">Saved Shipping Locations</p>
                </div>
              </div>

              <button
                type="button"
                onClick={openAddAddressModal}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50/50 hover:bg-blue-50 text-blue-700 px-4 py-2.5 text-xs font-bold transition cursor-pointer shadow-sm"
              >
                <Plus size={14} />
                Add Address
              </button>
            </div>

            {/* Address List */}
            {addresses.length === 0 ? (
              <div className="text-center py-12 bg-gray-50/50 border border-dashed border-gray-200 rounded-2xl p-6">
                <p className="text-lg text-gray-400 font-bold">No Saved Addresses</p>
                <p className="text-xs text-gray-500 font-medium max-w-xs mx-auto mt-1 mb-6">
                  Save addresses to your address book to check out faster next time you place an order.
                </p>
                <button
                  type="button"
                  onClick={openAddAddressModal}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 text-xs font-bold transition cursor-pointer shadow-md"
                >
                  <Plus size={14} />
                  Add Address Now
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {addresses.map((address) => (
                  <div
                    key={address.id}
                    className={`border rounded-2xl p-5 flex flex-col justify-between h-full transition relative ${
                      address.is_default
                        ? "border-blue-600/80 bg-blue-50/5 ring-1 ring-blue-600/10 shadow-sm"
                        : "border-gray-200 hover:border-gray-300 bg-white"
                    }`}
                  >
                    <div>
                      {/* Header details */}
                      <div className="flex items-center justify-between mb-3.5 gap-2">
                        <span className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xxs font-bold uppercase tracking-wider border ${
                          address.is_default
                            ? "bg-blue-100/40 text-blue-800 border-blue-200/50"
                            : "bg-gray-100 text-gray-600 border-gray-200"
                        }`}>
                          {getLabelIcon(address.label)}
                          {address.label}
                        </span>
                        
                        {address.is_default ? (
                          <span className="inline-flex items-center gap-1 text-xxs font-extrabold text-blue-700 bg-blue-50/50 border border-blue-200 px-1.5 py-0.5 rounded-md">
                            <Check size={11} className="stroke-[3]" /> Default
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleSetDefault(address.id)}
                            className="text-xxs font-bold text-gray-400 hover:text-blue-600 transition cursor-pointer"
                          >
                            Set as Default
                          </button>
                        )}
                      </div>

                      {/* Recipient / Address */}
                      <p className="font-extrabold text-gray-900 text-sm mb-1 truncate">{address.shipping_name}</p>
                      <p className="text-xs text-gray-500 font-semibold leading-relaxed mb-1 truncate">{address.shipping_address}</p>
                      <p className="text-xs text-gray-500 font-semibold leading-relaxed mb-4">{address.shipping_city}, {address.shipping_state} - {address.shipping_zip}</p>
                    </div>

                    {/* Footer Details / Actions */}
                    <div className="border-t border-gray-100 pt-4 flex items-center justify-between gap-4 mt-auto">
                      <div className="flex items-center gap-1.5 text-xxs text-gray-400 font-bold">
                        <Phone size={12} className="text-gray-400 flex-shrink-0" />
                        <span className="font-mono">{address.shipping_phone}</span>
                      </div>

                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => openEditAddressModal(address)}
                          className="p-1.5 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition cursor-pointer"
                          title="Edit Address"
                        >
                          <Edit size={14} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteAddress(address.id, address.is_default)}
                          className="p-1.5 text-gray-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition cursor-pointer"
                          title="Delete Address"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
