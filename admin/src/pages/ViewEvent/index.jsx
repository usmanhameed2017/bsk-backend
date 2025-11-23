import styles from "./style.module.css";
import { useLocation } from "react-router-dom";
import { FaRegCopy } from "react-icons/fa";
import { showSuccess } from "../../utils/toasterMessage";
import Animation from "../../components/Animation";
import CopyInput from "../../components/CopyInput";

function ViewEvent() 
{
    // Get payload
    const { state } = useLocation();
    if(!state) return <p className={styles.noData}>No event data available.</p>;

    const copyToClipboard = (text) => {
        navigator.clipboard.writeText(text);
        showSuccess("Copied to clipboard!");
    };

    // Extract info
    const { name, description, price, startDate, createdBy, createdAt, thumbnailUrl, stream, viewersWatching } = state;
    return (
        <Animation type="page">
            <div className={styles.container}>
                {/* Banner */}
                <div className={styles.banner} style={{ backgroundImage: `url(${thumbnailUrl})` }}>
                    <div className={styles.bannerOverlay}>
                        <h1>{name}</h1>
                        <p>Price: ${price}</p>
                    </div>
                </div>

                {/* Event Metadata */}
                <div className={styles.meta}>
                    <div>
                        <strong>Start Date:</strong> {new Date(startDate).toLocaleString()}
                    </div>

                    <div>
                        <strong>Created By:</strong> {createdBy}
                    </div>

                    <div>
                        <strong>Created At:</strong> {new Date(createdAt).toLocaleString()}
                    </div>

                    <div>
                        <strong>Live Status:</strong> {state.isLive ? "Live" : "Offline"}
                    </div>

                    <div>
                        <strong>Viewers Watching:</strong> {viewersWatching}
                    </div>
                </div>

                {/* Description */}
                <div className={styles.description}>
                    <h3>Description</h3>
                    <p>{description}</p>
                </div>

                {/* Stream Info */}
                <div className={styles.streamInfo}>
                    <h3>Stream Details</h3>
                    
                    {/* RTMPS URL */}
                    <CopyInput label="RTMPS URL" value={stream?.rtmps?.url} />                    

                    {/* Stream Key */}
                    <CopyInput label="Stream Key" value={stream?.rtmps?.streamKey} />                    

                    {/* Stream URL */}
                    <CopyInput label="Stream URL" value={stream?.streamUrl} />                   
                </div>
            </div>            
        </Animation>
    );
}

export default ViewEvent;