import { useState, useEffect, createContext, useContext, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { showError } from '../utils/toasterMessage';
import { setLoadingFunction, setSavingFunction } from '../utils/loadingManager';
import api, { initCsrfToken } from '../service/axios';
import { removeFromLocalStorage, setToLocalStorage } from '../utils/localStorage';

// Create auth context
const AuthContext = createContext();

function AuthProvider({ children })
{
    // Global states
    const [user, setUser] = useState(null);
    const [isLoggedIn, setLoggedIn] = useState(null); 
    const [loading, setLoading] = useState(false);
    const [savingChanges, setSavingChanges] = useState(false);

    // For navigation
    const navigate = useNavigate();

    // Login
    const login = useCallback(async (user, action) => {
        try
        {
            const response = await api.post({ url:"/auth/admin/login", payload:user });
            setUser(response.data.user);
            setLoggedIn(response.success);
            setToLocalStorage("user", response.data.user);
            action.resetForm();
            navigate('/dashboard');
        }
        catch(error)
        {
            return error;
        }
    },[]);    

    // Logout
    const logout = useCallback(async () => {
        try 
        {
            await api.get({ url:"/auth/admin/logout" });
            setUser(null);
            setLoggedIn(false);
            removeFromLocalStorage("user");
            navigate("/", { replace:true });
        } 
        catch (error) 
        {
           return error;
        }
    },[]);    

    // Verify authentication
    const isAuthenticated = useCallback(async () => {
        try 
        {
            const response = await api.get({ url:"/auth/admin/isAuthenticated" });
            if(!response.data)
            {
                setUser(null);
                setLoggedIn(false);
                removeFromLocalStorage("user");
                if(error.message === "Too many requests, please try again later") return showError(error.message);
                return;             
            }
            setUser(response.data.user);
            setLoggedIn(response.success);
            setToLocalStorage("user", response.data.user);
        } 
        catch(error) 
        {
            setUser(null);
            setLoggedIn(false);
            removeFromLocalStorage("user");
            if(error.message === "Too many requests, please try again later") return showError(error.message);
            return error;
        }
    },[]);

    useEffect(() => {
        isAuthenticated();
        setLoadingFunction(setLoading);
        setSavingFunction(setSavingChanges);
    },[]);

    return(
        <AuthContext.Provider value={{ login, logout, loading, setLoading, savingChanges, setSavingChanges,
        isLoggedIn, setLoggedIn, user, setUser }}>
            { children }
        </AuthContext.Provider>
    );
}

// Custom hook
export const useAuth = () => useContext(AuthContext);

export default AuthProvider;