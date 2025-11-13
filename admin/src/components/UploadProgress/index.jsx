import { useEffect } from "react";

function UploadProgress({ uploadingStatus, setUploadingStatus, progress }) 
{
    // Reset uploading status on mount
    useEffect(() => {
        setUploadingStatus("none");
    },[]);
    
    return (
        <>
            {uploadingStatus === "uploading" ? (
                <div className="mt-3 mb-2">
                    <div className="d-flex justify-content-between align-items-center mb-1">
                        <small className="fw-semibold" style={{ color:"#e5e7eb" }}>Uploading...</small>
                        <small style={{ color:"#e5e7eb" }}>{progress}%</small>
                    </div>

                    <div className="progress" style={{ height: "10px", borderRadius: "6px", backgroundColor: "gray" }}>
                        <div className="progress-bar progress-bar-striped progress-bar-animated" role="progressbar"
                        style={{ width: `${progress}%`, backgroundColor: "#ff3333", transition: "width 0.3s ease-in-out" }}></div>
                    </div>
                </div>
            )
            :
            uploadingStatus === "completed" && (
            <div className="mt-3 d-flex align-items-center gap-2">
                <div className="d-flex align-items-center justify-content-center rounded-circle"
                style={{ width: "24px", height: "24px", backgroundColor: "#004d25", color: "white", 
                fontSize: "14px", flexShrink: 0,boxShadow: "0 0 4px rgba(40, 167, 69, 0.4)" }}>
                    ✓
                </div>
                <span className="text-success fw-semibold">
                    Uploaded successfully
                </span>
            </div>
            )}       
        </>
    );
}

export default UploadProgress;