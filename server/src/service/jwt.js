const jsonwebtoken = require("jsonwebtoken");
const { ACCESS_TOKEN_EXPIRY } = process.env;

// Auth Token Service
class AuthToken
{
    // Generate access token
    generateAccessToken(payload, secret)
    {
        try 
        {
            if(!payload)
            {
                console.log("Payload is not provided");
                return null;
            }

            if(!secret)
            {
                console.log("Secret is not provided");
                return null;
            }

            // Sign the token
            return jsonwebtoken.sign(payload, secret, { expiresIn:ACCESS_TOKEN_EXPIRY });
        } 
        catch(error) 
        {
            console.log(`Failed to generate access token ${error.message}`);
            return null;
        }
    };

    // Verify access token
    verifyAccessToken(accessToken, secret) 
    {
        try 
        {
            if(!accessToken)
            {
                console.log("Access token is not provided");
                return null;
            }

            if(!secret)
            {
                console.log("Secret is not provided");
                return null;
            }    

            // Verify the token
            return jsonwebtoken.verify(accessToken, secret);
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