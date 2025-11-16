import { useState } from "react";
import api from "../../service/axios";
import ButtonSecondary from "../../components/Button/ButtonSecondary";
import { useEffect } from "react";
import { showSuccess } from "../../utils/toasterMessage";

function LiveStream() 
{
    // States
    const [liveData, setLiveData] = useState({ uid:"", streamKey:"", rtmpsURL:"" });
    const [loading, setLoading] = useState(false);

    // Generate live stream inputs
    const generateLiveStreamInputs = async () => {
        try 
        {
            setLoading(true);
            const response = await api.post({ url:"/cloudflare/video/generate-live-key", payload:{ title: "My Live Stream" }, enableSuccessMessage:false });
            if(response.message === "Live stream key generated") showSuccess(response.message);
            const { uid, rtmps } = response.data;
            setLiveData({ uid, streamKey:rtmps.streamKey, rtmpsURL:rtmps.url });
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
    // useEffect(() => {
    //     generateLiveStreamInputs();
    // },[]);

    return (
        <div className="container mt-5">
            <div className="row">
                <div className="col-md-6 mx-auto">
                    <div className="card shadow">
                        <div className="card-header">
                            <h2 className="text-center"> GENERATE LIVE STREAM INPUTS </h2>
                        </div>
                        <div className="card-body">
                            {/* UID */}
                            <div className="form-group">
                                <label htmlFor="uid"> UID </label>
                                <input type="text" value={liveData.uid} className="form-control" placeholder="UID" readOnly />
                            </div>

                            {/* Stream Key */}
                            <div className="form-group">
                                <label htmlFor="uid"> Stream Key </label>
                                <input type="text" value={liveData.streamKey} className="form-control" placeholder="Stream Key" readOnly />
                            </div>    

                            {/* RTMPS URL */}
                            <div className="form-group">
                                <label htmlFor="uid"> RTMPS URL </label>
                                <input type="text" value={liveData.rtmpsURL} className="form-control" placeholder="RTMPS URL" readOnly />
                            </div>

                            {/* Button */}
                            <div className="form-group mt-2 d-grid">
                                <ButtonSecondary type="button" onClick={generateLiveStreamInputs}> 
                                    { loading ? "Generating..." : "Generate Live Inputs" }
                                </ButtonSecondary>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default LiveStream;