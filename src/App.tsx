import { lazy, Suspense } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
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
import { ShopPage } from './pages/ShopPage';
import { ProductPage } from './pages/ProductPage';
import { GymsKitchensPage } from './pages/GymsKitchensPage';
import { HowItWorksPage } from './pages/HowItWorksPage';
import { AboutPage } from './pages/AboutPage';
import { CartPage } from './pages/CartPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { OrdersPage } from './pages/OrdersPage';
import { ContactPage } from './pages/ContactPage';
import { LoginPage } from './pages/LoginPage';

// Lazy-load Admin Dashboard & Editor so storefront buyers never download admin bundle JS
const AdminPage = lazy(() =>
  import('./pages/AdminPage').then((m) => ({ default: m.AdminPage }))
);
const AdminProductEditPage = lazy(() =>
  import('./pages/AdminProductEditPage').then((m) => ({
    default: m.AdminProductEditPage,
  }))
);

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
                    <Routes>
                      <Route element={<Layout />}>
                        <Route path="/" element={<HomePage />} />
                        <Route path="/login" element={<LoginPage />} />
                        <Route path="/shop" element={<ShopPage />} />
                        <Route path="/product/:slug" element={<ProductPage />} />
                        <Route path="/gyms-and-kitchens" element={<GymsKitchensPage />} />
                        <Route path="/how-it-works" element={<HowItWorksPage />} />
                        <Route path="/about" element={<AboutPage />} />
                        <Route path="/cart" element={<CartPage />} />
                        <Route path="/orders" element={<OrdersPage />} />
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
                              <Suspense
                                fallback={
                                  <div className="max-w-7xl mx-auto px-5 py-20 text-sm text-muted">
                                    Loading Admin Dashboard...
                                  </div>
                                }
                              >
                                <AdminPage />
                              </Suspense>
                            </ProtectedRoute>
                          }
                        />
                        <Route
                          path="/admin/products/:id/edit"
                          element={
                            <ProtectedRoute requiredRole="staff">
                              <Suspense
                                fallback={
                                  <div className="max-w-7xl mx-auto px-5 py-20 text-sm text-muted">
                                    Loading Product Editor...
                                  </div>
                                }
                              >
                                <AdminProductEditPage />
                              </Suspense>
                            </ProtectedRoute>
                          }
                        />
                        <Route path="/contact" element={<ContactPage />} />
                        <Route path="*" element={<HomePage />} />
                      </Route>
                    </Routes>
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
