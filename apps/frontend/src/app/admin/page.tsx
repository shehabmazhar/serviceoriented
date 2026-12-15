'use client';

import {
  BarChart3,
  Check,
  Package,
  Plus,
  RefreshCw,
  Shield,
  ShoppingBag,
  Trash2,
  Users,
} from 'lucide-react';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import {
  AuthUser,
  getAuthToken,
  getAuthUser,
  UserRole,
} from '@/lib/client-auth';
import {
  API_GATEWAY_URL,
  getProductVisual,
  PRODUCT_IMAGE_OPTIONS,
  ProductItem,
} from '@/lib/config';

interface ManagedUser {
  id: string;
  fullName: string;
  email: string;
  role: UserRole;
  permissions: string[];
}

interface AdminOrder {
  _id: string;
  orderNumber: string;
  customerEmail: string;
  totalAmount: number;
  status: string;
  shippingAddress: string;
  createdAt: string;
}

const AVAILABLE_PERMISSIONS = [
  { key: 'manage_products', label: 'Manage Products' },
  { key: 'manage_orders', label: 'Manage Orders' },
  { key: 'manage_users', label: 'Manage Users' },
  { key: 'update_delivery', label: 'Delivery Dispatch' },
  { key: 'support_tickets', label: 'Customer Support' },
  { key: 'view_analytics', label: 'View Analytics' },
];

const ROLE_OPTIONS: Array<{ value: UserRole; label: string }> = [
  { value: 'customer', label: 'Customer' },
  { value: 'delivery', label: 'Delivery' },
  { value: 'customer_service', label: 'Customer Service' },
  { value: 'admin', label: 'Admin' },
];

export default function AdminDashboardPage() {
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [tab, setTab] = useState<'overview' | 'products' | 'users' | 'orders'>('overview');

  const [products, setProducts] = useState<ProductItem[]>([]);
  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [stats, setStats] = useState<{ totalOrders: number; totalRevenue: number }>({
    totalOrders: 0,
    totalRevenue: 0,
  });

  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  // Add Product Form State
  const [newSku, setNewSku] = useState('');
  const [newName, setNewName] = useState('');
  const [newCategory, setNewCategory] = useState('Laptops');
  const [newPrice, setNewPrice] = useState('299');
  const [newStock, setNewStock] = useState('20');
  const [newImageUrl, setNewImageUrl] = useState(PRODUCT_IMAGE_OPTIONS[0].path);
  const [newDesc, setNewDesc] = useState('');

  // Add User Form State
  const [userFullName, setUserFullName] = useState('');
  const [userEmail, setUserEmail] = useState('');
  const [userPassword, setUserPassword] = useState('');
  const [userRole, setUserRole] = useState<UserRole>('delivery');

  // Pending stock edits per SKU
  const [stockEdits, setStockEdits] = useState<Record<string, string>>({});

  const loadAllData = useCallback(async (authToken: string) => {
    setError('');
    try {
      const [prodRes, usersRes, ordersRes, statsRes] = await Promise.all([
        fetch(`${API_GATEWAY_URL}/inventory/products`),
        fetch(`${API_GATEWAY_URL}/auth/users`, {
          headers: { Authorization: `Bearer ${authToken}` },
        }),
        fetch(`${API_GATEWAY_URL}/orders`, {
          headers: { Authorization: `Bearer ${authToken}` },
        }),
        fetch(`${API_GATEWAY_URL}/orders/stats`, {
          headers: { Authorization: `Bearer ${authToken}` },
        }),
      ]);

      if (prodRes.ok) {
        const list = (await prodRes.json()) as ProductItem[];
        setProducts(list);
        const initialStocks: Record<string, string> = {};
        list.forEach((p) => {
          initialStocks[p.sku] = String(p.stock);
        });
        setStockEdits(initialStocks);
      }

      if (usersRes.ok) {
        setUsers((await usersRes.json()) as ManagedUser[]);
      }

      if (ordersRes.ok) {
        const body = await ordersRes.json();
        setOrders((body?.data || []) as AdminOrder[]);
      }

      if (statsRes.ok) {
        const body = await statsRes.json();
        if (body?.data) {
          setStats({
            totalOrders: body.data.totalOrders || 0,
            totalRevenue: body.data.totalRevenue || 0,
          });
        }
      }
    } catch {
      setError('Unable to refresh dashboard data.');
    }
  }, []);

  useEffect(() => {
    const u = getAuthUser();
    const t = getAuthToken();
    setCurrentUser(u);
    setToken(t);
    if (u?.role === 'admin' && t) {
      loadAllData(t);
    }
  }, [loadAllData]);

  const showToast = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(''), 3500);
  };

  const handleAddProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setBusy(true);
    setError('');
    try {
      const res = await fetch(`${API_GATEWAY_URL}/inventory/products`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          sku: newSku.trim().toUpperCase(),
          name: newName.trim(),
          category: newCategory,
          price: Number(newPrice),
          stock: Number(newStock),
          description: newDesc.trim(),
          imageUrl: newImageUrl.trim() || undefined,
        }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body?.message || 'Failed to add product');

      setNewSku('');
      setNewName('');
      setNewDesc('');
      showToast(`Added "${body.name}" to catalog`);
      await loadAllData(token);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create product');
    } finally {
      setBusy(false);
    }
  };

  const handleUpdateStock = async (sku: string) => {
    if (!token) return;
    setBusy(true);
    setError('');
    try {
      const res = await fetch(`${API_GATEWAY_URL}/inventory/products/${encodeURIComponent(sku)}`, {
        method: 'PATCH',
        headers: {
          'content-type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ stock: Number(stockEdits[sku] ?? 0) }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body?.message || 'Failed to update stock');
      showToast(`Updated stock for ${sku}`);
      await loadAllData(token);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Stock update failed');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteProduct = async (sku: string) => {
    if (!token) return;
    setBusy(true);
    setError('');
    try {
      const res = await fetch(`${API_GATEWAY_URL}/inventory/products/${encodeURIComponent(sku)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body?.message || 'Failed to remove product');
      showToast(`Removed product ${sku}`);
      await loadAllData(token);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed');
    } finally {
      setBusy(false);
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setBusy(true);
    setError('');
    try {
      const res = await fetch(`${API_GATEWAY_URL}/auth/users`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          fullName: userFullName.trim(),
          email: userEmail.trim(),
          password: userPassword,
          role: userRole,
        }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body?.message || 'Failed to create user');
      setUserFullName('');
      setUserEmail('');
      setUserPassword('');
      showToast(`Created ${body.fullName} (${body.role})`);
      await loadAllData(token);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'User creation failed');
    } finally {
      setBusy(false);
    }
  };

  const toggleUserPermission = (userId: string, perm: string) => {
    setUsers((prev) =>
      prev.map((u) => {
        if (u.id !== userId) return u;
        const exists = u.permissions.includes(perm);
        const nextPerms = exists
          ? u.permissions.filter((p) => p !== perm)
          : [...u.permissions, perm];
        return { ...u, permissions: nextPerms };
      }),
    );
  };

  const changeUserRoleLocal = (userId: string, nextRole: UserRole) => {
    setUsers((prev) =>
      prev.map((u) => (u.id === userId ? { ...u, role: nextRole } : u)),
    );
  };

  const handleSaveUserAccess = async (u: ManagedUser) => {
    if (!token) return;
    setBusy(true);
    setError('');
    try {
      const res = await fetch(`${API_GATEWAY_URL}/auth/users/${u.id}/access`, {
        method: 'PATCH',
        headers: {
          'content-type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          role: u.role,
          permissions: u.permissions,
        }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body?.message || 'Failed to save access');
      showToast(`Updated role & permissions for ${u.fullName}`);
      await loadAllData(token);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update access');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteUser = async (userId: string, name: string) => {
    if (!token) return;
    setBusy(true);
    setError('');
    try {
      const res = await fetch(`${API_GATEWAY_URL}/auth/users/${userId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body?.message || 'Failed to delete user');
      showToast(`Removed user ${name}`);
      await loadAllData(token);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to remove user');
    } finally {
      setBusy(false);
    }
  };

  const handleUpdateOrderStatus = async (orderId: string, status: string) => {
    if (!token) return;
    setBusy(true);
    setError('');
    try {
      const res = await fetch(`${API_GATEWAY_URL}/orders/${orderId}/status`, {
        method: 'PATCH',
        headers: {
          'content-type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          status,
          note: `Updated by Store Admin to ${status}`,
        }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body?.message || 'Failed to update order');
      showToast(`Order updated to ${status}`);
      await loadAllData(token);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Order update failed');
    } finally {
      setBusy(false);
    }
  };

  if (!currentUser || currentUser.role !== 'admin') {
    return (
      <div className="mx-auto max-w-lg rounded-3xl border border-slate-200 bg-white/95 p-10 text-center shadow-lg">
        <Shield className="mx-auto h-12 w-12 text-violet-700" />
        <h1 className="mt-3 text-2xl font-black text-slate-900">
          Admin Access Required
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Please sign in with an Administrator account to manage products, team roles,
          permissions, and orders.
        </p>
        <Link
          href="/login"
          className="store-btn-accent mt-5 inline-block rounded-xl px-6 py-2.5 text-sm font-bold shadow-sm"
        >
          Go to Sign In
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Admin Top Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-[#110B29] p-6 text-white shadow-xl">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-violet-500/15 px-3 py-1 text-[11px] font-bold text-violet-300">
            <Shield className="h-3.5 w-3.5" />
            <span>SHEHAB STORE • Executive Admin Console</span>
          </div>
          <h1 className="mt-2 text-2xl font-black tracking-tight">
            Store Operations &amp; Access Control
          </h1>
          <p className="mt-0.5 text-xs text-slate-400">
            Add or remove products, manage staff roles &amp; permissions, and oversee all
            store orders.
          </p>
        </div>

        <button
          type="button"
          onClick={() => token && loadAllData(token)}
          className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-2 text-xs font-bold text-white hover:bg-white/20"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          <span>Refresh Data</span>
        </button>
      </div>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2 rounded-2xl border border-slate-200 bg-white/95 p-2 shadow-sm">
        {[
          { id: 'overview', label: 'Overview', icon: BarChart3 },
          { id: 'products', label: `Products (${products.length})`, icon: Package },
          { id: 'users', label: `Users & Permissions (${users.length})`, icon: Users },
          { id: 'orders', label: `All Orders (${orders.length})`, icon: ShoppingBag },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id as typeof tab)}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition ${
              tab === item.id
                ? 'bg-slate-900 text-white shadow-sm'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <item.icon className="h-4 w-4" />
            <span>{item.label}</span>
          </button>
        ))}
      </div>

      {notice && (
        <div className="flex items-center gap-2 rounded-xl border border-violet-200 bg-violet-50 px-4 py-3 text-xs font-bold text-violet-800">
          <Check className="h-4 w-4" />
          <span>{notice}</span>
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-bold text-rose-700">
          {error}
        </div>
      )}

      {/* TAB 1: OVERVIEW */}
      {tab === 'overview' && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-slate-200 bg-white/95 p-5 shadow-sm">
            <div className="text-xs font-bold uppercase text-slate-400">Store Revenue</div>
            <div className="mt-2 text-3xl font-black text-slate-900">
              ${stats.totalRevenue.toLocaleString(undefined, { maximumFractionDigits: 2 })}
            </div>
            <div className="mt-1 text-xs text-violet-700">Excluding cancelled orders</div>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white/95 p-5 shadow-sm">
            <div className="text-xs font-bold uppercase text-slate-400">Total Orders</div>
            <div className="mt-2 text-3xl font-black text-slate-900">{stats.totalOrders}</div>
            <div className="mt-1 text-xs text-slate-500">Across Egypt &amp; US</div>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white/95 p-5 shadow-sm">
            <div className="text-xs font-bold uppercase text-slate-400">Catalog Items</div>
            <div className="mt-2 text-3xl font-black text-slate-900">{products.length}</div>
            <div className="mt-1 text-xs text-slate-500">Active SKUs in store</div>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white/95 p-5 shadow-sm">
            <div className="text-xs font-bold uppercase text-slate-400">Accounts &amp; Staff</div>
            <div className="mt-2 text-3xl font-black text-slate-900">{users.length}</div>
            <div className="mt-1 text-xs text-slate-500">
              Admin, Delivery, Support &amp; Customers
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: PRODUCTS (ADD / REMOVE / UPDATE) */}
      {tab === 'products' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <form
            onSubmit={handleAddProduct}
            className="space-y-4 rounded-2xl border border-slate-200 bg-white/95 p-6 shadow-sm lg:col-span-4"
          >
            <h2 className="flex items-center gap-2 text-base font-black text-slate-900">
              <Plus className="h-4 w-4 text-violet-600" />
              <span>Add New Product</span>
            </h2>

            <div>
              <label className="block text-xs font-bold text-slate-600">SKU Code</label>
              <input
                type="text"
                required
                value={newSku}
                onChange={(e) => setNewSku(e.target.value)}
                placeholder="SH-WATCH-07"
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600">Product Name</label>
              <input
                type="text"
                required
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="ChronoPro Titanium Watch"
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block text-xs font-bold text-slate-600">Category</label>
                <select
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-2 py-2 text-xs font-semibold"
                >
                  <option value="Consoles">Consoles</option>
                  <option value="Retro & Wii">Retro &amp; Wii</option>
                  <option value="Games">Games</option>
                  <option value="Laptops">Laptops</option>
                  <option value="Audio">Audio</option>
                  <option value="Monitors">Monitors</option>
                  <option value="Accessories">Accessories</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600">Price ($)</label>
                <input
                  type="number"
                  min={1}
                  required
                  value={newPrice}
                  onChange={(e) => setNewPrice(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-2.5 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600">Stock</label>
                <input
                  type="number"
                  min={0}
                  required
                  value={newStock}
                  onChange={(e) => setNewStock(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-2.5 py-2 text-xs"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600">Studio Photo</label>
              <select
                value={newImageUrl}
                onChange={(e) => setNewImageUrl(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold"
              >
                {PRODUCT_IMAGE_OPTIONS.map((opt) => (
                  <option key={opt.path} value={opt.path}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600">Description</label>
              <textarea
                rows={3}
                required
                minLength={5}
                value={newDesc}
                onChange={(e) => setNewDesc(e.target.value)}
                placeholder="Brief product overview..."
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
              />
            </div>

            <button
              type="submit"
              disabled={busy}
              className="store-btn-accent flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-bold disabled:opacity-50"
            >
              <Plus className="h-4 w-4" />
              <span>Add Product to Store</span>
            </button>
          </form>

          <div className="space-y-3 rounded-2xl border border-slate-200 bg-white/95 p-6 shadow-sm lg:col-span-8">
            <h2 className="text-base font-black text-slate-900">Manage Catalog Products</h2>
            <div className="divide-y divide-slate-100">
              {products.map((p) => {
                const visual = getProductVisual(p.sku, p.price, p.imageUrl);
                return (
                  <div
                    key={p.sku}
                    className="flex flex-wrap items-center justify-between gap-4 py-3.5"
                  >
                    <div className="flex items-center gap-3">
                      <img
                        src={visual.image}
                        alt={p.name}
                        className="h-12 w-12 rounded-xl bg-[#F7F8FA] object-contain p-1"
                      />
                      <div>
                        <div className="text-sm font-bold text-slate-900">{p.name}</div>
                        <div className="font-mono text-[11px] text-slate-500">
                          {p.sku} • {p.category} • ${p.price}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        min={0}
                        value={stockEdits[p.sku] ?? String(p.stock)}
                        onChange={(e) =>
                          setStockEdits((prev) => ({ ...prev, [p.sku]: e.target.value }))
                        }
                        className="w-20 rounded-xl border border-slate-300 px-2.5 py-1.5 text-xs font-bold"
                        aria-label={`Stock for ${p.name}`}
                      />
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleUpdateStock(p.sku)}
                        className="rounded-xl bg-slate-900 px-3 py-1.5 text-xs font-bold text-white hover:bg-violet-700"
                      >
                        Save Stock
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleDeleteProduct(p.sku)}
                        className="rounded-xl border border-rose-200 bg-rose-50 p-2 text-rose-600 hover:bg-rose-100"
                        title="Remove product"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: USERS & PERMISSIONS */}
      {tab === 'users' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <form
            onSubmit={handleCreateUser}
            className="space-y-4 rounded-2xl border border-slate-200 bg-white/95 p-6 shadow-sm lg:col-span-4"
          >
            <h2 className="flex items-center gap-2 text-base font-black text-slate-900">
              <Plus className="h-4 w-4 text-violet-600" />
              <span>Add Staff / User Account</span>
            </h2>

            <div>
              <label className="block text-xs font-bold text-slate-600">Full Name</label>
              <input
                type="text"
                required
                value={userFullName}
                onChange={(e) => setUserFullName(e.target.value)}
                placeholder="Omar Khaled"
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600">Email</label>
              <input
                type="email"
                required
                value={userEmail}
                onChange={(e) => setUserEmail(e.target.value)}
                placeholder="omar@shehabstore.com"
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600">Password</label>
              <input
                type="password"
                required
                minLength={6}
                value={userPassword}
                onChange={(e) => setUserPassword(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600">Role</label>
              <select
                value={userRole}
                onChange={(e) => setUserRole(e.target.value as UserRole)}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold"
              >
                {ROLE_OPTIONS.map((r) => (
                  <option key={r.value} value={r.value}>
                    {r.label}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="submit"
              disabled={busy}
              className="store-btn-accent w-full rounded-xl py-2.5 text-xs font-bold disabled:opacity-50"
            >
              Create Account
            </button>
          </form>

          <div className="space-y-4 rounded-2xl border border-slate-200 bg-white/95 p-6 shadow-sm lg:col-span-8">
            <h2 className="text-base font-black text-slate-900">
              Roles &amp; Granular Permissions
            </h2>

            <div className="space-y-4">
              {users.map((u) => (
                <div
                  key={u.id}
                  className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="text-sm font-bold text-slate-900">{u.fullName}</div>
                      <div className="text-xs text-slate-500">{u.email}</div>
                    </div>

                    <div className="flex items-center gap-2">
                      <select
                        value={u.role}
                        onChange={(e) =>
                          changeUserRoleLocal(u.id, e.target.value as UserRole)
                        }
                        className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-800"
                      >
                        {ROLE_OPTIONS.map((r) => (
                          <option key={r.value} value={r.value}>
                            {r.label}
                          </option>
                        ))}
                      </select>

                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleSaveUserAccess(u)}
                        className="store-btn-accent rounded-xl px-3.5 py-1.5 text-xs font-bold"
                      >
                        Save Access
                      </button>

                      {u.id !== currentUser.id && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleDeleteUser(u.id, u.fullName)}
                          className="rounded-xl border border-rose-200 bg-rose-50 p-1.5 text-rose-600 hover:bg-rose-100"
                          title="Remove user"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {AVAILABLE_PERMISSIONS.map((perm) => {
                      const active = u.permissions.includes(perm.key);
                      return (
                        <button
                          key={perm.key}
                          type="button"
                          onClick={() => toggleUserPermission(u.id, perm.key)}
                          className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold transition ${
                            active
                              ? 'border-violet-600 bg-violet-600 text-white'
                              : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                          }`}
                        >
                          {active ? '✓ ' : '+ '}
                          {perm.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: ALL ORDERS */}
      {tab === 'orders' && (
        <div className="space-y-3 rounded-2xl border border-slate-200 bg-white/95 p-6 shadow-sm">
          <h2 className="text-base font-black text-slate-900">All Store Orders</h2>
          <div className="divide-y divide-slate-100">
            {orders.map((o) => (
              <div
                key={o._id}
                className="flex flex-wrap items-center justify-between gap-4 py-3.5 text-xs"
              >
                <div>
                  <div className="font-mono text-sm font-bold text-slate-900">
                    {o.orderNumber} • ${o.totalAmount.toFixed(2)}
                  </div>
                  <div className="text-slate-500">
                    {o.customerEmail} • {o.shippingAddress}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-slate-100 px-3 py-1 font-bold text-slate-800">
                    {o.status}
                  </span>
                  {['CONFIRMED', 'PACKING', 'SHIPPED', 'DELIVERED', 'CANCELLED'].map(
                    (st) => (
                      <button
                        key={st}
                        type="button"
                        disabled={busy || o.status === st || o.status === 'CANCELLED'}
                        onClick={() => handleUpdateOrderStatus(o._id, st)}
                        className="rounded-lg border border-slate-200 px-2.5 py-1 font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-40"
                      >
                        {st}
                      </button>
                    ),
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
