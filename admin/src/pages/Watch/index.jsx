import { useEffect, useState } from 'react';
import VideoPlayer from '../../components/VideoPlayer';
import api from '../../service/axios';

function Watch() 
{
    // State
    const [streamUrl, setStreamUrl] = useState("");

    // Load on mount
    useEffect(() => {
        if(streamUrl) return;
        api.get({ url:"/liveInput/stream" })
        .then(response => setStreamUrl(response.data))
        .catch(error => console.log("Error while fetching live streaming url:", error.message));
    },[]);

    return (
        <div>
            {streamUrl && <VideoPlayer src={streamUrl} /> }
        </div>
    );
}

export default Watch;