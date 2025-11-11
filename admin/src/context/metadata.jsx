import { useState, useEffect, createContext, useContext, useCallback } from 'react';

// Create context
const MetadataContext = createContext();

function MetadataProvider({ children })
{
    // Global states
    

    return(
        <MetadataContext.Provider value={{  }}>
            { children }
        </MetadataContext.Provider>
    );
}

// Custom hook
export const useMetadata = () => useContext(MetadataContext);

export default MetadataProvider;