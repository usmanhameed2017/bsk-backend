import { useState } from "react";
import api from "../../service/axios";
import { useEffect } from "react";
import { showSuccess } from "../../utils/toasterMessage";
import CopyInput from "../../components/CopyInput";
import Animation from "../../components/Animation";

function LiveStream() 
{
    // States
    const [liveData, setLiveData] = useState({ uid:"", streamKey:"", rtmpsURL:"", streamUrl:"" });
    const [loading, setLoading] = useState(false);

    // Generate live stream inputs
    const generateLiveStreamInputs = async () => {
        try 
        {
            setLoading(true);
            const response = await api.post({ url:"/cloudflare/video/generate-live-key", payload:{ title: "My Live Stream" }, enableSuccessMessage:false });
            if(response.message === "Live stream key generated") showSuccess(response.message);
            const { uid, rtmps, streamUrl } = response.data;
            setLiveData({ uid, streamKey:rtmps.streamKey, rtmpsURL:rtmps.url, streamUrl:streamUrl });
        } 
        catch (error) 
        {
            console.error("Failed to generate live stream inputs:", error.message);
        } 
        finally
        {
            setLoading(false); 
        }
    };

    // Fetch stream key on mount
    useEffect(() => {
        generateLiveStreamInputs();
    },[]);

    return (
        <Animation type="page">
            <div className="container mt-5">
                <div className="row">
                    <div className="col-md-6 mx-auto">
                        <div className="card shadow">
                            <div className="card-header">
                                <h2 className="text-center" style={{ color:"#ff3333" }}> LIVE STREAM INPUTS </h2>
                            </div>
                            <div className="card-body">
                                {/* RTMPS URL */}
                                <CopyInput label="RTMPS URL" value={liveData.rtmpsURL} shortValue={`${liveData.rtmpsURL.substring(0, 50)}`} />

                                {/* Stream Key */}
                                <CopyInput label="Stream Key" value={liveData.streamKey} shortValue={`${liveData.streamKey.substring(0, 50)}...`} />  

                                {/* Stream URL */}
                                <CopyInput label="Stream URL" value={liveData.streamUrl} shortValue={`${liveData.streamUrl.substring(0, 50)}...`} />                          
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </Animation>
    );
}

export default LiveStream;