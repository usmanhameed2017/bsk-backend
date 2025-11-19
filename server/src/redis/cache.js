const redis = require("./connection");

// Set Cache
const setCache = async (key, value, seconds = 60 * 60 * 17) => {
    if(!key || value === undefined || value === null) return false;

    try 
    {
        // Remove old data for extra safety check
        const isExist = await redis.exists(key);
        if(isExist) await redis.del(key);

        // Set new string
        await redis.set(key, JSON.stringify(value), "EX", seconds);
        return true;
    } 
    catch (error) 
    {
        console.log("Failed to set string cache", error.message);
        return false;
    }
};

// Get Cache
const getCache = async (key) => {
    if(!key) return null;

    try 
    {
        const data = await redis.get(key);
        return data ? JSON.parse(data) : null;
    } 
    catch(error) 
    {
        console.log("Failed to get string in cache", error.message);
        return null;
    }
};

// Set Cache List
const setListCache = async (key, value, seconds = 300) => {
    if(!key || value === undefined || value === null) return false;

    try 
    {
        // Remove old data for extra safety check
        const isExist = await redis.exists(key);
        if(isExist) await redis.del(key);

        // Normalize into array
        const items = Array.isArray(value) ? value : [value];
        if(items.length === 0) return [];

        // Pipeline for performance
        const pipeline = redis.pipeline();
        items.forEach(item => pipeline.rpush(key, JSON.stringify(item)));

        // Expire inside pipeline
        pipeline.expire(key, seconds);

        // Execute
        await pipeline.exec();
        return true;
    } 
    catch (error) 
    {
        console.log("Failed to set list in cache", error.message);
        return false;
    }
};

// Get List Cache
const getListCache = async (key) => {
    if(!key) return null;

    try 
    {
        const items = await redis.lrange(key, 0, -1);
        if(!items || items.length === 0) return null;
        return items.map(item => JSON.parse(item));
    } 
    catch(error) 
    {
        console.log("Failed to get list cache", error.message);
        return null;
    }
};

// Update Item in List Cache
const updateInListCache = async (key, id, updatedItem) => {
    if(!key || !updatedItem || !updatedItem._id) return false;

    try 
    {
        const isExist = await redis.exists(key);
        if(!isExist) return false;

        const items = await redis.lrange(key, 0, -1);

        for(let i = 0; i < items.length; i++) 
        {
            const parsed = JSON.parse(items[i]);
            if(String(parsed._id) === String(id)) 
            {
                // Replace existing item at index i
                await redis.lset(key, i, JSON.stringify(updatedItem));
                return true;
            }
        }
        return false; // Item not found
    } 
    catch (error) 
    {
        console.log("Failed to update item in list cache", error.message);
        return false;
    }
};

// Delete Cache
const deleteCache = async (key) => {
    if(!key) return false;

    try 
    {
        const isExist = await redis.exists(key);
        if(!isExist) return false;
        await redis.del(key);
        return true;
    } 
    catch(error) 
    {
        console.log("Failed to delete cache", error.message);
        return false;
    }
};

// Delete From List Cache
const deleteFromListCache = async (key, id) => {
    if(!key) return false;

    try 
    {
        const isExist = await redis.exists(key);
        if(!isExist) return false;

        const items = await redis.lrange(key, 0, -1);
        for(const item of items) 
        {
            const parsed = JSON.parse(item);
            if(String(parsed._id) === String(id)) 
            {
                await redis.lrem(key, 1, item); // Remove first matching occurrences
                return true;
            }
        }
        return false;  // Item not found
    } 
    catch(error) 
    {
        console.log("Failed to delete from list cache", error.message);
        return false;
    }
};

// Add new item to Redis list
const addToListCache = async (key, newItem, seconds = 300) => {
    try 
    {
        await redis.rpush(key, JSON.stringify(newItem));
        await redis.expire(key, seconds);
        return true;
    } 
    catch(error) 
    {
        console.log("Failed to push item to Redis list", error.message);
        return false;
    }
};

// Delete cache by pattern
const deleteCacheByPattern = async (pattern) => {
    if(!pattern) return false;

    try 
    {
        const keys = await redis.keys(pattern);
        if(keys.length === 0) return false;

        await redis.del(...keys);
        return true;
    }
    catch(error)
    {
        console.log("Failed to delete cache by pattern", error.message);
        return false;
    }
};

module.exports = { 
    setCache,
    getCache,
    setListCache, 
    getListCache,
    updateInListCache,
    deleteCache,
    deleteFromListCache,
    addToListCache,
    deleteCacheByPattern
};