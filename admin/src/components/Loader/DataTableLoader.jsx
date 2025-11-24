import SyncLoader from "react-spinners/SyncLoader";

function DataTableLoader({ size = "small", text }) 
{
    // Specify color
    const color = "#ff3333";

    // Big
    if(size.trim().toLowerCase() === "big")
    {
        return (
            <h3 className="text-center">
                <SyncLoader color={color} size={22} speedMultiplier={1.2} /> &nbsp; { text }
            </h3>
        );
    }

    // Medium
    if(size.trim().toLowerCase() === "medium")
    {
        return (
            <h4 className="text-center" style={{ color: color }}>
                <SyncLoader color={color} size={20} speedMultiplier={1.2} /> &nbsp; { text }
            </h4>
        );
    }

    // Small
    if(size.trim().toLowerCase() === "small")
    {
        return (
            <h6 className="text-center">
                <SyncLoader color={color} size={18} speedMultiplier={1.2} /> &nbsp; { text }
            </h6>
        );
    }
}

export default DataTableLoader;