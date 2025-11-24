import React, { Suspense, lazy } from "react";
import { Routes, Route } from "react-router-dom";
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import DashboardLayout from "./layouts/DashboardLayout";
import ProtectedRoute from "./pages/ProtectedRoute";
import AuthProvider from "./context/auth";
import AuthLayout from "./layouts/AuthLayout";
import Loader from "./components/Loader";
import MetadataProvider from "./context/metadata";
import AnalyticsProvider from "./context/analytics";

// Lazy load pages
const Login = lazy(() => import("./pages/Login"));
const Dashboard = lazy(() => import("./pages/Dashboard"));
const Videos = lazy(() => import("./pages/Videos"));
const ViewVideo = lazy(() => import("./pages/ViewVideo"));
const Events = lazy(() => import("./pages/Events"));
const ViewEvent = lazy(() => import("./pages/ViewEvent"));
const LiveStream = lazy(() => import("./pages/LiveStream"));
const Watch = lazy(() => import("./pages/Watch"));
const Users = lazy(() => import("./pages/Users"));
const Admins = lazy(() => import("./pages/Admins"));
const Subscriptions = lazy(() => import("./pages/Subscriptions"));
const Payments = lazy(() => import("./pages/Payments"));
const Categories = lazy(() => import("./pages/Categories"));
const Genres = lazy(() => import("./pages/Genres"));

function App() 
{
  return (
    <>
      {/* Auth Provider */}
      <AuthProvider>
        <MetadataProvider>
          <AnalyticsProvider>
            {/* Lazy Load */}
            <Suspense fallback={<div className="loaderWrapper"> <Loader size="medium" /> </div>}>
              {/* Routes */}
              <Routes>

                {/* Auth Layout */}
                <Route path="/" element={ <AuthLayout /> }>
                  <Route index element={ <Login /> } />
                </Route> 

                {/* Protected Routes */}
                <Route element={ <ProtectedRoute roles={["admin"]} /> }>
                  {/* Admin Layout */}
                  <Route path="/dashboard" element={ <DashboardLayout /> }>
                    <Route index element={ <Dashboard /> } />
                    <Route path="videos" element={ <Videos /> } />
                    <Route path="videos/view" element={ <ViewVideo /> } />
                    <Route path="events" element={ <Events /> } />
                    <Route path="events/view" element={ <ViewEvent /> } />
                    <Route path="live" element={ <LiveStream /> } />
                    <Route path="watch" element={ <Watch /> } />
                    <Route path="users" element={ <Users /> } />
                    <Route path="admins" element={ <Admins /> } />
                    <Route path="subscriptions" element={ <Subscriptions /> } />
                    <Route path="payments" element={ <Payments /> } />
                    <Route path="categories" element={ <Categories /> } />
                    <Route path="genres" element={ <Genres /> } />
                  </Route>
                </Route>           
              </Routes>
            </Suspense>
          </AnalyticsProvider>
        </MetadataProvider>
      </AuthProvider>
      <ToastContainer />
    </>
  );
}

export default App;