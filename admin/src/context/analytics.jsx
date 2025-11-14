import { useState, useEffect, createContext, useContext, useCallback } from 'react';
import api from '../service/axios';

// Create context
const AnalyticsContext = createContext();

function AnalyticsProvider({ children })
{
    // Global states
    const [analytics, setAnalytics] = useState({});

    // Fetch categories
    const fetchAnalytics = useCallback(async () => {
        try 
        {
            const response = await api.get({ url:"/metadata/category" });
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
    },[]);

    return(
        <AnalyticsContext.Provider value={{ analytics, setAnalytics }}>
            { children }
        </AnalyticsContext.Provider>
    );
}

// Custom hook
export const useAnalytics = () => useContext(AnalyticsContext);

export default AnalyticsProvider;