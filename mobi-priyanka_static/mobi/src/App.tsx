import Setup from './pages/Setup'
import Home from './pages/Home'
import Features from './pages/Features'
import Login from './pages/Login'
import { DemoSessionProvider, useDemoSession } from './demo/session'
import { BusinessProvider } from './context/BusinessContext'
import Sales from './pages/Sales'
import Purchases from './pages/Purchases'
import Suppliers from './pages/Suppliers'
import Staff from './pages/Staff'
import ListingPreview from './pages/ecommerce/ListingPreview'
import SmartCatalogue from './pages/ecommerce/SmartCatalogue'
import Storefront from './pages/Storefront'
import OnlineStore from './pages/OnlineStore'
import { LanguageProvider } from './i18n'
import { AuthProvider } from './auth/AuthProvider'
import { HashRouter, Outlet, Route, Routes, useLocation } from 'react-router-dom'
import { AppLayout } from './components/layout/AppLayout'
import { ToastProvider } from './components/ui/Toast'
import { StoreProvider } from './context/StoreContext'
import { ShopOpsProvider } from './context/ShopOpsContext'
import Udhaar from './pages/Udhaar'
import UsedPhones from './pages/UsedPhones'
import Repairs from './pages/Repairs'
import AddProduct from './pages/AddProduct'
import CustomerDetails from './pages/CustomerDetails'
import Customers from './pages/Customers'
import Dashboard from './pages/Dashboard'
import EcommerceLayout from './pages/ecommerce/EcommerceLayout'
import MarketplaceLayout from './pages/marketplace/MarketplaceLayout'
import MpOverview from './pages/marketplace/MpOverview'
import MpAccounts from './pages/marketplace/MpAccounts'
import MpProducts from './pages/marketplace/MpProducts'
import MpCatalogue from './pages/marketplace/MpCatalogue'
import MpListings from './pages/marketplace/MpListings'
import MpInventory from './pages/marketplace/MpInventory'
import MpOrders from './pages/marketplace/MpOrders'
import MpPricing from './pages/marketplace/MpPricing'
import MpSettings from './pages/marketplace/MpSettings'
import MpSyncLogs from './pages/marketplace/MpSyncLogs'
import MpReports from './pages/marketplace/MpReports'
import { MarketplaceProvider } from './marketplace/store'
import { ParamRedirect, Redirect } from './marketplace/modules'
import PlatformDetail from './pages/ecommerce/PlatformDetail'
import PlatformSettings from './pages/ecommerce/PlatformSettings'
import OrderHub from './pages/ecommerce/OrderHub'
import Expenses from './pages/Expenses'
import Inventory from './pages/Inventory'
import NotFound from './pages/NotFound'
import POS from './pages/POS'
import { Brands, Categories, ImportExport } from './pages/ProductGroups'
import Products from './pages/Products'
import ProductsLayout from './pages/ProductsLayout'
import Reports from './pages/Reports'
import Settings from './pages/Settings'
import { BrandProvider } from './branding/BrandProvider'
import BrandManagement from './pages/Brands'
import BillSetup from './pages/BillSetup'
import { ThemeProvider } from './theme/ThemeProvider'

export default function App() {
  return (
    <ThemeProvider>
    <LanguageProvider>
      <AuthProvider>
      <BrandProvider>
        <ToastProvider>
      <StoreProvider>
      <ShopOpsProvider>
      <BusinessProvider>
          {/* Hash routing keeps deep links working on static hosts without rewrite rules. */}
          <DemoSessionProvider>
          <HashRouter>
            <Routes>
              <Route path="storefront" element={<Storefront />} />
              <Route path="home" element={<Home />} />
              <Route path="home/:section" element={<Features />} />
              <Route path="features" element={<Features />} />
              <Route path="features/:section" element={<Features />} />
              <Route path="login" element={<Login />} />
              <Route element={<SignedIn />}>
                <Route index element={<Dashboard />} />
                <Route path="pos" element={<POS />} />
                <Route path="products" element={<ProductsLayout />}>
                  <Route index element={<Products />} />
                  <Route path="category/:slug" element={<Products />} />
                  <Route path="add" element={<AddProduct />} />
                  <Route path="categories" element={<Categories />} />
                  <Route path="brands" element={<Brands />} />
                  <Route path="import-export" element={<ImportExport />} />
                </Route>
                <Route path="inventory" element={<Inventory />} />
                <Route path="inventory/category/:slug" element={<Inventory />} />
                <Route path="sales" element={<Sales />} />
                <Route path="purchases" element={<Purchases />} />
                <Route path="suppliers" element={<Suppliers />} />
                <Route path="suppliers/edit/:id" element={<Suppliers />} />
                <Route path="staff" element={<Staff />} />
                <Route path="exchange" element={<UsedPhones />} />
                <Route path="repairs" element={<Repairs />} />
                <Route path="udhaar" element={<Udhaar />} />
                <Route path="online-store" element={<OnlineStore />} />
                <Route path="customers" element={<Customers />} />
                <Route path="customers/:id" element={<CustomerDetails />} />
                <Route path="reports" element={<Reports />} />
                <Route path="expenses" element={<Expenses />} />
                {/* E-commerce Platforms (operate) and Marketplace Hub (monitor) share the app-wide marketplace store. */}
                <Route element={<Outlet />}>
                  <Route path="ecommerce" element={<EcommerceLayout />}>
                    <Route index element={<MpAccounts />} />
                    <Route path="settings" element={<MpSettings />} />
                    <Route path="settings/:id" element={<MpSettings />} />
                    <Route path="products" element={<MpProducts />} />
                    <Route path="prepare" element={<MpCatalogue />} />
                    <Route path="prepare/:id" element={<MpCatalogue />} />
                    <Route path="catalogue" element={<SmartCatalogue />} />
                    <Route path="preview" element={<ListingPreview />} />
                    <Route path="listings" element={<MpListings />} />
                    <Route path="listings/:channel" element={<MpListings />} />
                    <Route path="prices" element={<MpPricing />} />
                    <Route path="stock" element={<MpInventory />} />
                    <Route path="sync-logs" element={<MpSyncLogs />} />
                    {/* Live backend connection pages: linked only when the MOBI backend is configured. */}
                    <Route path="api" element={<PlatformSettings />} />
                    <Route path="platform/:id" element={<PlatformDetail />} />
                    {/* Old E-commerce addresses → their new home */}
                    <Route path="hub" element={<Redirect to="/marketplace/orders" />} />
                    <Route path="orders" element={<Redirect to="/marketplace/orders" />} />
                    <Route path="pricing" element={<Redirect to="/ecommerce/prices" />} />
                  </Route>
                  <Route path="marketplace" element={<MarketplaceLayout />}>
                    <Route index element={<MpOverview />} />
                    <Route path="orders" element={<MpOrders />} />
                    <Route path="orders/:filter" element={<MpOrders />} />
                    <Route path="stock" element={<MpInventory mode="monitor" />} />
                    <Route path="performance" element={<MpReports />} />
                    {/* Old Marketplace addresses → their new home */}
                    <Route path="accounts" element={<Redirect to="/ecommerce" />} />
                    <Route path="products" element={<Redirect to="/ecommerce/products" />} />
                    <Route path="catalogue" element={<Redirect to="/ecommerce/prepare" />} />
                    <Route path="catalogue/:id" element={<ParamRedirect to="/ecommerce/prepare" />} />
                    <Route path="listings" element={<Redirect to="/ecommerce/listings" />} />
                    <Route path="inventory" element={<Redirect to="/marketplace/stock" />} />
                    <Route path="pricing" element={<Redirect to="/ecommerce/prices" />} />
                    <Route path="settings" element={<Redirect to="/ecommerce/settings" />} />
                    <Route path="settings/:id" element={<ParamRedirect to="/ecommerce/settings" />} />
                    <Route path="sync-logs" element={<Redirect to="/ecommerce/sync-logs" />} />
                    <Route path="reports" element={<Redirect to="/marketplace/performance" />} />
                  </Route>
                </Route>
                <Route path="online-store/orders" element={<OrderHub lockChannel="store" />} />
                <Route path="setup" element={<Setup />} />
                <Route path="settings" element={<Settings />} />
                <Route path="settings/brands" element={<BrandManagement />} />
                <Route path="settings/bill" element={<BillSetup />} />
                <Route path="*" element={<NotFound />} />
              </Route>
            </Routes>
          </HashRouter>
          </DemoSessionProvider>
      </BusinessProvider>
      </ShopOpsProvider>
      </StoreProvider>
        </ToastProvider>
      </BrandProvider>
      </AuthProvider>
    </LanguageProvider>
    </ThemeProvider>
  )
}

/** Signed out: the public home page. Signed in (demo): the Mobi console. */
function SignedIn() {
  const { user } = useDemoSession()
  const { pathname } = useLocation()
  if (!user) {
    // Remember a bookmarked page so sign-in lands there instead of the dashboard.
    try { if (pathname !== '/') sessionStorage.setItem('mobi:after-login', pathname) } catch { /* storage blocked */ }
    return <Home />
  }
  // One marketplace store for the whole signed-in app: the Dashboard, E-commerce Platforms and Marketplace Hub read the same data.
  return <MarketplaceProvider><AppLayout /></MarketplaceProvider>
}
