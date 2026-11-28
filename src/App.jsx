import { lazy, Suspense } from 'react'
import { createBrowserRouter, createRoutesFromElements, Route, RouterProvider } from 'react-router-dom'
import Layout from './components/Layout'
import Home from './pages/Home'
import Shop from './pages/Shop'
import ProductDetail from './pages/ProductDetail'
import About from './pages/About'
import Custom from './pages/Custom'
import NotFound from './pages/NotFound'

// Admin is code-split so shoppers never download it.
const AdminApp = lazy(() => import('./admin/AdminApp'))

// Data router (rather than <BrowserRouter>) so the admin can block navigation
// away from unsaved changes (useBlocker).
const router = createBrowserRouter(
  createRoutesFromElements(
    <>
      <Route
        path="admin/*"
        element={
          <Suspense fallback={null}>
            <AdminApp />
          </Suspense>
        }
      />
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="shop" element={<Shop />} />
        <Route path="shop/:category" element={<Shop />} />
        <Route path="product/:slug" element={<ProductDetail />} />
        <Route path="custom" element={<Custom />} />
        <Route path="about" element={<About />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </>,
  ),
)

export default function App() {
  return <RouterProvider router={router} />
}
