import { useEffect, useRef } from "react";
import shaka from "shaka-player/dist/shaka-player.ui.js";
import "shaka-player/dist/controls.css";

function VideoPlayer({ src }) 
{
    // Create references
    const videoRef = useRef(null);
    const containerRef = useRef(null);

    useEffect(() => {
        // Initalize
        shaka.polyfill.installAll();

        // If not supported
        if(!shaka.Player.isBrowserSupported()) return console.error("Browser not supported!");

        // Get references
        const video = videoRef.current;
        const container = containerRef.current;

        // Instances
        const player = new shaka.Player(video);
        const ui = new shaka.ui.Overlay(player, container, video);

        // Get controls
        const controls = ui.getControls();

        // Load error
        player.load(src).catch((error) => console.error("Load error:", error));

        // Cleanup
        return () => {
            controls.destroy();
            player.destroy();
        };
    }, [src]);

    return (
        <div ref={containerRef} style={{ width: "100%" }}>
            <video ref={videoRef} className="shaka-video" style={{ width: "100%", borderRadius: "10px" }}></video>
        </div>
    );
}

export default VideoPlayer;