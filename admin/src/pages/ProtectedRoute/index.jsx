
import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../../context/auth';

function ProtectedRoute({ roles = [] }) 
{
    const { user, isLoggedIn } = useAuth();

    // Check authentication
    if(isLoggedIn === null) return "";
    if(isLoggedIn === false) return <Navigate to="/" />

    // Check role based permissions
    if(!roles.includes(user?.role)) return (
        <div className='d-flex align-items-center justify-content-center' style={{ minHeight:"100vh" }}>
            <h1 className='text-secondary'> 401 - Permission Denied </h1>
        </div>        
    );

    return <Outlet />;
}

export default ProtectedRoute;