import React from 'react';
import styles from './style.module.css';

function ViewVideo() 
{
    return (
        <div className={styles.videoContainer}>
            <iframe
                src={`https://iframe.videodelivery.net/ae469d9163d4c15e6899aa9ca8bfc0fe`}
                allow="accelerometer; gyroscope; autoplay; encrypted-media; picture-in-picture;"
                allowFullScreen
                className={styles.videoIframe}
            ></iframe>
        </div>
    );
}

export default ViewVideo;