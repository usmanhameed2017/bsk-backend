import { Outlet } from "react-router-dom";

function AuthLayout() 
{
    return (
        <div style={{ background:"#000000" }}>
            <Outlet />
        </div>
    );
}

export default AuthLayout;