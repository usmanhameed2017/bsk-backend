import { useEffect, useState } from 'react';
import styles from './style.module.css';
import { Navigate, useLocation } from 'react-router-dom';

function ViewVideo() 
{
    // State
    const [start, setStart] = useState(false);

    // Extract payload from location hook
    const payload = useLocation().state;

    // Video data
    const { video } = payload || {};
    if(!video || !video.uid) return <Navigate to={`/dashboard/videos`} />

    // Load on mount
    useEffect(() => {
        setStart(true);
        return () => setStart(false);
    },[]);

    return (
        <div className={styles.videoContainer}>
        {start && (
            <iframe
                src={`https://iframe.videodelivery.net/${video.uid}`}
                allow="accelerometer; gyroscope; autoplay; encrypted-media; picture-in-picture;"
                allowFullScreen
                className={styles.videoIframe}
            ></iframe>
        )}
        </div>
    );
}

export default ViewVideo;