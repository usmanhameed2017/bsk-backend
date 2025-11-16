import { useState } from "react";
import { FaRegClipboard, FaClipboardCheck } from "react-icons/fa";

function CopyInput({ label, value, shortValue }) 
{
    const [copied, setCopied] = useState(false);

    // Copy function
    const copyToClipboard = () => {
        navigator.clipboard.writeText(value);
        setCopied(true);

        // Revert back after animation
        setTimeout(() => setCopied(false), 1200);
    };

    return (
        <div className="form-group mb-3 position-relative">
            <label> {label} </label>
            <input type="text" value={shortValue} className="form-control" readOnly />

            {/* Icon Container */}
            <div onClick={copyToClipboard}
                style={{
                    position: "absolute",
                    right: "12px",
                    top: "38px",
                    cursor: "pointer",
                    fontSize: "18px",
                    color: copied ? "green" : "gray",
                    transition: "all 0.3s ease-in-out",
                    transform: copied ? "scale(1.02)" : "scale(1)",
                }}
            >
                {copied ? <FaClipboardCheck size={20} /> : <FaRegClipboard size={20} />}
            </div>
        </div>
    );
}

export default CopyInput;