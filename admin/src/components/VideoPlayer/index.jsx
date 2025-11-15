import { useEffect, useRef } from "react";
import shaka from "shaka-player";

function VideoPlayer({ src }) 
{
    // Create a video reference
    const videoRef = useRef(null);
    
    useEffect(() => {
        // Shaka initial loader
        shaka.polyfill.installAll();

        // If not supported
        if(!shaka.Player.isBrowserSupported()) return console.error("Browser not supported!");

        // Instance
        const player = new shaka.Player(videoRef.current);

        // On error
        player.addEventListener("error", (error) => console.log("Error", error));

        // Load error
        player.load(src).catch((err) => console.error("Load error:", err));

        // Clean up
        return () => player.destroy();
    }, [src]);

    return (
        <div style={{ width: "100%", maxWidth: "900px", margin: "auto" }}>
            <video ref={videoRef} width="100%" controls style={{ background: "#000", borderRadius: "15px", overflow: "hidden" }}></video>
        </div>
    );
};

export default VideoPlayer;