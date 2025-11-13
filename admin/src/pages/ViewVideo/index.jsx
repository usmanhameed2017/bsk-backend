import React from 'react';
import styles from './style.module.css';
import { Navigate, useLocation } from 'react-router-dom';

function ViewVideo() 
{
    // Extract payload from state
    const payload = useLocation().state;

    // Video data
    const { video } = payload || {};
    if(!video || !video.uid) return <Navigate to={`/dashboard/videos`} />
    return (
        <div className={styles.videoContainer}>
            <iframe
                src={`https://iframe.videodelivery.net/${video.uid}`}
                allow="accelerometer; gyroscope; autoplay; encrypted-media; picture-in-picture;"
                allowFullScreen
                className={styles.videoIframe}
            ></iframe>
        </div>
    );
}

export default ViewVideo;