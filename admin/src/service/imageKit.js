import { backendURL } from "../constants";

// Imagekit URLs
export const imageKitPublicKey = import.meta.env.VITE_IMAGEKIT_PUBLIC_KEY;
export const imageKitUrlEndPoint = import.meta.env.VITE_IMAGEKIT_URL_ENDPOINT;

// Authenticator
export const imageKitAuthenticator = async () => {
    try 
    {
        return await (await fetch(`${backendURL}/api/v1/imageKit/auth`)).json();
    } 
    catch(error) 
    {
        console.log(error.message);
        return null;
    }
};