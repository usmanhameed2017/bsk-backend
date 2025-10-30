const jsonwebtoken = require("jsonwebtoken");
const { ACCESS_TOKEN_SECRET, ACCESS_TOKEN_EXPIRY } = process.env;

// Auth Token Service
class AuthToken
{
    // Generate access token
    generateAccessToken(payload = null)
    {
        if(!payload) return null;
        try 
        {
            // Sign the token
            return jsonwebtoken.sign(payload, ACCESS_TOKEN_SECRET, { expiresIn:ACCESS_TOKEN_EXPIRY });
        } 
        catch(error) 
        {
            console.log(`Failed to generate access token ${error.message}`);
            return null;
        }
    };

    // Verify access token
    verifyAccessToken(accessToken) 
    {
        if(!accessToken) return null;
        try 
        {
            return jsonwebtoken.verify(accessToken, ACCESS_TOKEN_SECRET);
        } 
        catch(error) 
        {
            console.log(`Failed to verify access token ${error.message}`);
            return null;
        }
    };    
}

// Instance
const jwt = new AuthToken();

module.exports = jwt;