import { lazy, Suspense, type ReactNode } from "react";
import { createBrowserRouter, Navigate } from "react-router-dom";
import { RootLayout } from "@/components/layout/RootLayout";
import { Skeleton } from "@/components/ui/skeleton";
import { RequireAdmin } from "@/features/admin/auth";
import { GuestOnly, RequireAuth } from "@/features/auth/guards";
import HomePage from "@/pages/HomePage";
import NotFoundPage from "@/pages/NotFoundPage";

const LoginPage = lazy(() => import("@/pages/auth/LoginPage"));
const RegisterPage = lazy(() => import("@/pages/auth/RegisterPage"));
const ForgotPasswordPage = lazy(() => import("@/pages/auth/ForgotPasswordPage"));
const AccountLayout = lazy(() => import("@/pages/account/AccountLayout"));
const ProfilePage = lazy(() => import("@/pages/account/ProfilePage"));
const AddressesPage = lazy(() => import("@/pages/account/AddressesPage"));
const CatalogPage = lazy(() => import("@/pages/CatalogPage"));
const ProductPage = lazy(() => import("@/pages/ProductPage"));
const CartPage = lazy(() => import("@/pages/CartPage"));
const WishlistPage = lazy(() => import("@/pages/WishlistPage"));
const ComparePage = lazy(() => import("@/pages/ComparePage"));
const CategoriesPage = lazy(() => import("@/pages/CategoriesPage"));
const CheckoutPage = lazy(() => import("@/pages/CheckoutPage"));
const OrdersPage = lazy(() => import("@/pages/account/OrdersPage"));
const OrderDetailPage = lazy(() => import("@/pages/account/OrderDetailPage"));

// Админ (тусдаа chunk — худалдан авагчид татагдахгүй)
const AdminLayout = lazy(() => import("@/pages/admin/AdminLayout"));
const AdminLoginPage = lazy(() => import("@/pages/admin/AdminLoginPage"));
const AdminDashboard = lazy(() => import("@/pages/admin/DashboardPage"));
const AdminProducts = lazy(() => import("@/pages/admin/ProductsPage"));
const AdminProductEdit = lazy(() => import("@/pages/admin/ProductEditPage"));
const AdminOrders = lazy(() => import("@/pages/admin/OrdersPage"));
const AdminOrderDetail = lazy(() => import("@/pages/admin/OrderDetailPage"));
const AdminCategories = lazy(() => import("@/pages/admin/CategoriesPage"));
const AdminBrands = lazy(() => import("@/pages/admin/BrandsPage"));
const AdminCoupons = lazy(() => import("@/pages/admin/CouponsPage"));
const AdminBanners = lazy(() => import("@/pages/admin/BannersPage"));
const AdminReviews = lazy(() => import("@/pages/admin/ReviewsPage"));
const AdminUsers = lazy(() => import("@/pages/admin/UsersPage"));
const AdminSettings = lazy(() => import("@/pages/admin/SettingsPage"));

const Lazy = ({ children }: { children: ReactNode }) => (
  <Suspense
    fallback={
      <div className="mx-auto w-full max-w-5xl space-y-4 px-5 py-12" aria-busy="true">
        <Skeleton className="h-9 w-56" />
        <Skeleton className="h-64 w-full rounded-lg" />
      </div>
    }
  >
    {children}
  </Suspense>
);

export const router = createBrowserRouter([
  // Админ: тусдаа нэвтрэх хуудас, дэлгүүрийн /login-оос хамааралгүй
  { path: "admin/login", element: <Lazy><AdminLoginPage /></Lazy> },
  {
    path: "admin",
    element: (
      <RequireAdmin>
        <Lazy>
          <AdminLayout />
        </Lazy>
      </RequireAdmin>
    ),
    children: [
      { index: true, element: <Lazy><AdminDashboard /></Lazy> },
      { path: "products", element: <Lazy><AdminProducts /></Lazy> },
      { path: "products/:id", element: <Lazy><AdminProductEdit /></Lazy> },
      { path: "orders", element: <Lazy><AdminOrders /></Lazy> },
      { path: "orders/:orderNumber", element: <Lazy><AdminOrderDetail /></Lazy> },
      { path: "categories", element: <Lazy><AdminCategories /></Lazy> },
      { path: "brands", element: <Lazy><AdminBrands /></Lazy> },
      { path: "coupons", element: <Lazy><AdminCoupons /></Lazy> },
      { path: "banners", element: <Lazy><AdminBanners /></Lazy> },
      { path: "reviews", element: <Lazy><AdminReviews /></Lazy> },
      { path: "users", element: <Lazy><AdminUsers /></Lazy> },
      { path: "settings", element: <Lazy><AdminSettings /></Lazy> },
      { path: "*", element: <NotFoundPage /> },
    ],
  },
  {
    element: <RootLayout />,
    children: [
      { index: true, element: <HomePage /> },
      { path: "category/:slug", element: <Lazy><CatalogPage /></Lazy> },
      { path: "search", element: <Lazy><CatalogPage /></Lazy> },
      { path: "products/:slug", element: <Lazy><ProductPage /></Lazy> },
      { path: "categories", element: <Lazy><CategoriesPage /></Lazy> },
      { path: "cart", element: <Lazy><CartPage /></Lazy> },
      { path: "compare", element: <Lazy><ComparePage /></Lazy> },
      { path: "checkout", element: <RequireAuth><Lazy><CheckoutPage /></Lazy></RequireAuth> },
      { path: "wishlist", element: <RequireAuth><Lazy><WishlistPage /></Lazy></RequireAuth> },
      { path: "login", element: <GuestOnly><Lazy><LoginPage /></Lazy></GuestOnly> },
      { path: "register", element: <GuestOnly><Lazy><RegisterPage /></Lazy></GuestOnly> },
      { path: "forgot-password", element: <Lazy><ForgotPasswordPage /></Lazy> },
      // Хуучин имэйл холбоос → кодоор сэргээх хуудас
      { path: "reset-password", element: <Navigate to="/forgot-password" replace /> },
      {
        path: "account",
        element: (
          <RequireAuth>
            <Lazy>
              <AccountLayout />
            </Lazy>
          </RequireAuth>
        ),
        children: [
          { index: true, element: <Lazy><ProfilePage /></Lazy> },
          { path: "addresses", element: <Lazy><AddressesPage /></Lazy> },
          { path: "orders", element: <Lazy><OrdersPage /></Lazy> },
          { path: "orders/:orderNumber", element: <Lazy><OrderDetailPage /></Lazy> },
        ],
      },
      { path: "*", element: <NotFoundPage /> },
    ],
  },
]);
