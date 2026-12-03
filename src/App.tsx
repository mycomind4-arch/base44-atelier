import { Suspense, lazy } from 'react'
import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom'
import { Header } from './components/layout/Header'
import { Footer } from './components/layout/Footer'
import { ScrollToTop } from './components/layout/ScrollToTop'
import { ErrorBoundary } from './components/layout/ErrorBoundary'
import { RequireAuth, RequireRole, BlockedScreen } from './components/layout/guards'
import { useAuth } from './contexts/AuthContext'
import { Spinner } from './components/ui/primitives'

const Home = lazy(() => import('./pages/Home'))
const Browse = lazy(() => import('./pages/Browse'))
const Search = lazy(() => import('./pages/Search'))
const ProductDetail = lazy(() => import('./pages/ProductDetail'))
const Shop = lazy(() => import('./pages/Shop'))
const Shops = lazy(() => import('./pages/Shops'))
const Cart = lazy(() => import('./pages/Cart'))
const Checkout = lazy(() => import('./pages/Checkout'))
const OrderConfirmation = lazy(() => import('./pages/OrderConfirmation'))
const SignIn = lazy(() => import('./pages/SignIn'))
const Account = lazy(() => import('./pages/Account'))
const AccountOrders = lazy(() => import('./pages/AccountOrders'))
const AccountOrderDetail = lazy(() => import('./pages/AccountOrderDetail'))
const Wishlist = lazy(() => import('./pages/Wishlist'))
const Sell = lazy(() => import('./pages/Sell'))
const SellerDashboard = lazy(() => import('./pages/seller/Dashboard'))
const SellerProducts = lazy(() => import('./pages/seller/Products'))
const SellerProductForm = lazy(() => import('./pages/seller/ProductForm'))
const SellerOrders = lazy(() => import('./pages/seller/Orders'))
const SellerReviews = lazy(() => import('./pages/seller/Reviews'))
const SellerShop = lazy(() => import('./pages/seller/ShopSettings'))
const AdminOverview = lazy(() => import('./pages/admin/Overview'))
const AdminCategories = lazy(() => import('./pages/admin/Categories'))
const AdminUsers = lazy(() => import('./pages/admin/Users'))
const AdminFeatured = lazy(() => import('./pages/admin/Featured'))
const AdminSettings = lazy(() => import('./pages/admin/Settings'))
const NotFound = lazy(() => import('./pages/NotFound'))

function StorefrontLayout() {
  const location = useLocation()
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main id="main" className="flex-1">
        <div key={location.pathname} className="animate-fade-in">
          <Outlet />
        </div>
      </main>
      <Footer />
    </div>
  )
}

function ConsoleLayout() {
  const location = useLocation()
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main id="main" className="flex-1">
        <div key={location.pathname} className="animate-fade-in">
          <Outlet />
        </div>
      </main>
      <Footer />
    </div>
  )
}

function Loading() {
  return (
    <div className="container-page flex min-h-[50vh] items-center justify-center">
      <Spinner label="Loading" />
    </div>
  )
}

export default function App() {
  const { banned, profile } = useAuth()

  if (banned) {
    return (
      <div className="flex min-h-screen flex-col">
        <Header />
        <BlockedScreen />
      </div>
    )
  }

  return (
    <>
      <ScrollToTop />
      <ErrorBoundary>
        <Suspense fallback={<Loading />}>
          <Routes>
            <Route element={<StorefrontLayout />}>
              <Route path="/" element={<Home />} />
              <Route path="/browse" element={<Browse />} />
              <Route path="/search" element={<Search />} />
              <Route path="/product/:slug" element={<ProductDetail />} />
              <Route path="/shop/:slug" element={<Shop />} />
              <Route path="/shops" element={<Shops />} />
              <Route path="/cart" element={<Cart />} />
              <Route path="/order/:id/confirmation" element={<RequireAuth><OrderConfirmation /></RequireAuth>} />
              <Route path="/signin" element={<SignIn />} />
              <Route path="/account" element={<RequireAuth><Account /></RequireAuth>} />
              <Route path="/account/orders" element={<RequireAuth><AccountOrders /></RequireAuth>} />
              <Route path="/account/orders/:id" element={<RequireAuth><AccountOrderDetail /></RequireAuth>} />
              <Route path="/account/wishlist" element={<RequireAuth><Wishlist /></RequireAuth>} />
              <Route path="/checkout" element={<RequireAuth><Checkout /></RequireAuth>} />
              <Route path="/sell" element={<RequireAuth><Sell /></RequireAuth>} />
              <Route path="*" element={<NotFound />} />
            </Route>

            <Route element={<ConsoleLayout />}>
              <Route path="/seller" element={<RequireRole roles={['seller', 'owner']}><SellerDashboard /></RequireRole>} />
              <Route path="/seller/products" element={<RequireRole roles={['seller', 'owner']}><SellerProducts /></RequireRole>} />
              <Route path="/seller/products/new" element={<RequireRole roles={['seller', 'owner']}><SellerProductForm /></RequireRole>} />
              <Route path="/seller/products/:id/edit" element={<RequireRole roles={['seller', 'owner']}><SellerProductForm /></RequireRole>} />
              <Route path="/seller/orders" element={<RequireRole roles={['seller', 'owner']}><SellerOrders /></RequireRole>} />
              <Route path="/seller/reviews" element={<RequireRole roles={['seller', 'owner']}><SellerReviews /></RequireRole>} />
              <Route path="/seller/shop" element={<RequireRole roles={['seller', 'owner']}><SellerShop /></RequireRole>} />
              <Route path="/admin" element={<RequireRole roles={['owner']}><AdminOverview /></RequireRole>} />
              <Route path="/admin/categories" element={<RequireRole roles={['owner']}><AdminCategories /></RequireRole>} />
              <Route path="/admin/users" element={<RequireRole roles={['owner']}><AdminUsers /></RequireRole>} />
              <Route path="/admin/featured" element={<RequireRole roles={['owner']}><AdminFeatured /></RequireRole>} />
              <Route path="/admin/settings" element={<RequireRole roles={['owner']}><AdminSettings /></RequireRole>} />
            </Route>
          </Routes>
        </Suspense>
      </ErrorBoundary>
    </>
  )
}
