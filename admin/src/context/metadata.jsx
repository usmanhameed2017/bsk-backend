import { useState, useEffect, createContext, useContext, useCallback } from 'react';
import api from '../service/axios';

// Create context
const MetadataContext = createContext();

function MetadataProvider({ children })
{
    // Global states
    const [categories, setCategories] = useState([]);
    const [genres, setGenres] = useState([]);
    const [reloadCategory, setReloadCategory] = useState(false);
    const [reloadGenres, setReloadGenres] = useState(false);

    // Fetch categories
    const fetchCategories = useCallback(async () => {
        try 
        {
            const response = await api.get({ url:"/metadata/category" });
            setCategories(response.data);
        } 
        catch(error) 
        {
            console.log("Failed to fetch categories:", error.message);
        }
    },[]);

    // Fetch genres
    const fetchGenres = useCallback(async () => {
        try 
        {
            const response = await api.get({ url:"/metadata/genre" });
            setGenres(response.data);            
        } 
        catch(error) 
        {
            console.log("Failed to fetch genres:", error.message);
        }
    },[]);

    console.log("My categories:", categories);
    console.log("My genres:", genres);

    // Fetch once
    useEffect(() => {
        fetchCategories();
        fetchGenres();
    },[reloadCategory]);

    return(
        <MetadataContext.Provider value={{ categories, setCategories, genres, setGenres, 
        reloadCategory, setReloadCategory, reloadGenres, setReloadGenres }}>
            { children }
        </MetadataContext.Provider>
    );
}

// Custom hook
export const useMetadata = () => useContext(MetadataContext);

export default MetadataProvider;