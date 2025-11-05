import React, { Suspense, lazy } from "react";
import { Routes, Route } from "react-router-dom";
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import DashboardLayout from "./layouts/DashboardLayout";
import ProtectedRoute from "./pages/ProtectedRoute";
import AuthProvider from "./context/auth";
import AuthLayout from "./layouts/AuthLayout";
import Loader from "./components/Loader";

// Lazy load pages
const Login = lazy(() => import("./pages/Login"));
const Dashboard = lazy(() => import("./pages/Dashboard"));

function App() 
{
  return (
    <>
      {/* Auth Provider */}
      <AuthProvider>
        {/* Lazy Load */}
        <Suspense fallback={<div className="loaderWrapper"> <Loader text={`Loading`} size="medium" /> </div>}>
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
              </Route>
            </Route>           
          </Routes>
        </Suspense>
      </AuthProvider>
      <ToastContainer />
    </>
  );
}

export default App;