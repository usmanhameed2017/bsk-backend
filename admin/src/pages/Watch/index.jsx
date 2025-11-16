import { useEffect, useState } from 'react';
import VideoPlayer from '../../components/VideoPlayer';
import { customerCode } from '../../constants';

function Watch() 
{
    // State
    const [start, setStart] = useState(false);

    // Load on mount
    useEffect(() => {
        setStart(true);
        return () => setStart(false);
    },[]);

    return (
        <div >
            <VideoPlayer src={`https://customer-ldtwsxc39gd630ow.cloudflarestream.com/022f3c6a461c4d299b5f690c0f5e2ade/manifest/video.m3u8`} />

        </div>
    );
}

export default Watch;