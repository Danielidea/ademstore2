import { Navigate, Route, Routes } from "react-router-dom";
import AppLayout from "./layouts/AppLayout";
import AuthLayout from "./layouts/AuthLayout";
import LoginPage from "./pages/LoginPage";
import DashboardPage from "./pages/DashboardPage";
import ProductsPage from "./pages/products/ProductsPage";
import NewProductPage from "./pages/products/NewProductPage";
import EditProductPage from "./pages/products/EditProductPage";
import ProductDetailsPage from "./pages/products/ProductDetailsPage";
import ClientsPage from "./pages/clients/ClientsPage";
import NewClientPage from "./pages/clients/NewClientPage";
import EditClientPage from "./pages/clients/EditClientPage";
import ClientDetailsPage from "./pages/clients/ClientDetailsPage";
import SalesPage from "./pages/sales/SalesPage";
import NewSalePage from "./pages/sales/NewSalePage";
import SaleDetailsPage from "./pages/sales/SaleDetailsPage";
import SettingsPage from "./pages/SettingsPage";
import { ProtectedRoute } from "./components/auth/ProtectedRoute";
import { CartProvider } from "./context/CartContext";

export default function App() {
  return (
    <Routes>
      {/* Auth routes */}
      <Route element={<AuthLayout />}>
        <Route path="/login" element={<LoginPage />} />
      </Route>

      {/* App routes - protected */}
      <Route element={<ProtectedRoute><AppLayout /></ProtectedRoute>}>
        <Route path="/" element={<DashboardPage />} />
        <Route path="/products" element={<ProductsPage />} />
        <Route path="/products/new" element={<NewProductPage />} />
        <Route path="/products/:id" element={<ProductDetailsPage />} />
        <Route path="/products/:id/edit" element={<EditProductPage />} />
        <Route path="/clients" element={<ClientsPage />} />
        <Route path="/clients/new" element={<NewClientPage />} />
        <Route path="/clients/:id" element={<ClientDetailsPage />} />
        <Route path="/clients/:id/edit" element={<EditClientPage />} />
        <Route path="/sales" element={<SalesPage />} />
        <Route path="/sales/new" element={
          <CartProvider>
            <NewSalePage />
          </CartProvider>
        } />
        <Route path="/sales/:id" element={<SaleDetailsPage />} />
        <Route path="/settings" element={<SettingsPage />} />
      </Route>

      {/* Redirect */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
