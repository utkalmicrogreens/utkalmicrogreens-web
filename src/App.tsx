import { lazy, Suspense } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { Analytics } from '@vercel/analytics/react';
import { AuthProvider } from './context/AuthContext';
import { CatalogProvider } from './context/CatalogContext';
import { OrdersProvider } from './context/OrdersContext';
import { ReviewsProvider } from './context/ReviewsContext';
import { CartProvider } from './context/CartContext';
import { ShopPreferencesProvider } from './context/ShopPreferencesContext';
import { LocationProvider } from './context/LocationContext';
import { ToastProvider } from './context/ToastContext';
import { Layout } from './components/Layout';
import { ProtectedRoute } from './components/ProtectedRoute';
import { HomePage } from './pages/HomePage';

// Code-split secondary routes to keep the initial homepage JS bundle lean
const ShopPage = lazy(() =>
  import('./pages/ShopPage').then((m) => ({ default: m.ShopPage }))
);
const ProductPage = lazy(() =>
  import('./pages/ProductPage').then((m) => ({ default: m.ProductPage }))
);
const GymsKitchensPage = lazy(() =>
  import('./pages/GymsKitchensPage').then((m) => ({
    default: m.GymsKitchensPage,
  }))
);
const HowItWorksPage = lazy(() =>
  import('./pages/HowItWorksPage').then((m) => ({ default: m.HowItWorksPage }))
);
const AboutPage = lazy(() =>
  import('./pages/AboutPage').then((m) => ({ default: m.AboutPage }))
);
const CartPage = lazy(() =>
  import('./pages/CartPage').then((m) => ({ default: m.CartPage }))
);
const CheckoutPage = lazy(() =>
  import('./pages/CheckoutPage').then((m) => ({ default: m.CheckoutPage }))
);
const OrdersPage = lazy(() =>
  import('./pages/OrdersPage').then((m) => ({ default: m.OrdersPage }))
);
const ContactPage = lazy(() =>
  import('./pages/ContactPage').then((m) => ({ default: m.ContactPage }))
);
const LoginPage = lazy(() =>
  import('./pages/LoginPage').then((m) => ({ default: m.LoginPage }))
);
const PoliciesPage = lazy(() =>
  import('./pages/PoliciesPage').then((m) => ({ default: m.PoliciesPage }))
);
const NotFoundPage = lazy(() =>
  import('./pages/NotFoundPage').then((m) => ({ default: m.NotFoundPage }))
);
const AdminPage = lazy(() =>
  import('./pages/AdminPage').then((m) => ({ default: m.AdminPage }))
);
const AdminProductEditPage = lazy(() =>
  import('./pages/AdminProductEditPage').then((m) => ({
    default: m.AdminProductEditPage,
  }))
);

function RouteFallback() {
  return (
    <div className="max-w-7xl mx-auto px-5 py-20 text-sm text-muted">
      Loading…
    </div>
  );
}

export function App() {
  return (
    <AuthProvider>
      <CatalogProvider>
        <OrdersProvider>
          <ReviewsProvider>
            <CartProvider>
              <ShopPreferencesProvider>
                <LocationProvider>
                  <ToastProvider>
                    <BrowserRouter>
                      <Suspense fallback={<RouteFallback />}>
                        <Routes>
                          <Route element={<Layout />}>
                            <Route path="/" element={<HomePage />} />
                            <Route path="/login" element={<LoginPage />} />
                            <Route path="/shop" element={<ShopPage />} />
                            <Route
                              path="/product/:slug"
                              element={<ProductPage />}
                            />
                            <Route
                              path="/gyms-and-kitchens"
                              element={<GymsKitchensPage />}
                            />
                            <Route
                              path="/how-it-works"
                              element={<HowItWorksPage />}
                            />
                            <Route path="/about" element={<AboutPage />} />
                            <Route path="/cart" element={<CartPage />} />
                            <Route path="/orders" element={<OrdersPage />} />
                            <Route path="/policies" element={<PoliciesPage />} />
                            <Route
                              path="/checkout"
                              element={
                                <ProtectedRoute>
                                  <CheckoutPage />
                                </ProtectedRoute>
                              }
                            />
                            <Route
                              path="/admin"
                              element={
                                <ProtectedRoute requiredRole="staff">
                                  <AdminPage />
                                </ProtectedRoute>
                              }
                            />
                            <Route
                              path="/admin/products/:id/edit"
                              element={
                                <ProtectedRoute requiredRole="staff">
                                  <AdminProductEditPage />
                                </ProtectedRoute>
                              }
                            />
                            <Route path="/contact" element={<ContactPage />} />
                            <Route path="*" element={<NotFoundPage />} />
                          </Route>
                        </Routes>
                      </Suspense>
                      <Analytics />
                    </BrowserRouter>
                  </ToastProvider>
                </LocationProvider>
              </ShopPreferencesProvider>
            </CartProvider>
          </ReviewsProvider>
        </OrdersProvider>
      </CatalogProvider>
    </AuthProvider>
  );
}

export default App;
