import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useSearchParams } from 'react-router-dom';
import { ErrorBoundary } from './components/ErrorBoundary';
import { PageMeta } from './components/PageMeta';
import { BareLayout, Layout } from './components/layout/Layout';
import { AuthProvider } from './lib/auth';
import Home from './pages/Home';
import { NotFound, Privacy, Terms } from './pages/Legal';

// Everything except the landing page is split into its own chunk.
const Ship = lazy(() => import('./pages/ship/Ship'));
const Room = lazy(() => import('./pages/room/Room'));
const Book = lazy(() => import('./pages/book/Book'));
const Specs = lazy(() => import('./pages/Specs'));
const Crew = lazy(() => import('./pages/Crew'));
const Me = lazy(() => import('./pages/Me'));
const Pass = lazy(() => import('./pages/Pass'));
const Join = lazy(() => import('./pages/auth/Join'));
const Login = lazy(() => import('./pages/auth/Login'));
const Verify = lazy(() => import('./pages/auth/Verify'));
const Forgot = lazy(() => import('./pages/auth/Forgot'));

/** Links shared before visiting and booking were split still work. */
function ShipRoute() {
  const [params] = useSearchParams();
  const pod = params.get('pod');
  const room = params.get('room');
  if (pod) return <Navigate to={`/book?pod=${encodeURIComponent(pod)}`} replace />;
  if (room) return <Navigate to={`/ship/rooms/${encodeURIComponent(room)}`} replace />;
  return <Ship />;
}

export function App() {
  return (
    <ErrorBoundary>
    <BrowserRouter>
      <PageMeta />
      <AuthProvider>
        <Suspense fallback={<div className="container section">Loading</div>}>
          <Routes>
            <Route element={<BareLayout />}>
              <Route path="/ship" element={<ShipRoute />} />
              <Route path="/ship/rooms/:slug" element={<Room />} />
              <Route path="/book" element={<Book />} />
            </Route>
            <Route element={<Layout />}>
              <Route index element={<Home />} />
              <Route path="/specs" element={<Specs />} />
              <Route path="/crew" element={<Crew />} />
              <Route path="/join" element={<Join />} />
              <Route path="/login" element={<Login />} />
              <Route path="/verify" element={<Verify />} />
              <Route path="/forgot" element={<Forgot />} />
              <Route path="/me" element={<Me />} />
              <Route path="/p/:pod" element={<Pass />} />
              <Route path="/privacy" element={<Privacy />} />
              <Route path="/terms" element={<Terms />} />
              <Route path="*" element={<NotFound />} />
            </Route>
          </Routes>
        </Suspense>
      </AuthProvider>
    </BrowserRouter>
    </ErrorBoundary>
  );
}
