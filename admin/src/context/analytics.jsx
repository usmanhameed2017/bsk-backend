import { useState, useEffect, createContext, useContext, useCallback } from 'react';
import api from '../service/axios';

// Create context
const AnalyticsContext = createContext();

function AnalyticsProvider({ children })
{
    // Global states
    const [analytics, setAnalytics] = useState({});
    const [reloadAnalytics, setReloadAnalytics] = useState(false);

    // Fetch categories
    const fetchAnalytics = useCallback(async () => {
        try 
        {
            const response = await api.get({ url:"/analytics" });
            setAnalytics(response.data);
        } 
        catch(error) 
        {
            console.log("Failed to fetch categories:", error.message);
        }
    },[]);

    // Fetch on mount
    useEffect(() => {
        fetchAnalytics();
    },[reloadAnalytics]);

    return(
        <AnalyticsContext.Provider value={{ analytics, setAnalytics, setReloadAnalytics }}>
            { children }
        </AnalyticsContext.Provider>
    );
}

// Custom hook
export const useAnalytics = () => useContext(AnalyticsContext);

export default AnalyticsProvider;