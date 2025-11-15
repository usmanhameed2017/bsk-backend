import { Line } from "react-chartjs-2";
import { Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend, Filler } from "chart.js";
import { useAnalytics } from '../../context/analytics';

// Registered chart
ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend, Filler);

function Chart() 
{
    // Get analytics from context
    const { analytics } = useAnalytics();

    // Labels
    const labels = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

    // Datasets
    const datasets = [
        {
            label:"Revenue ($)",
            data:analytics.monthlyRevenue || [],
            borderColor:"#ff3333",
            backgroundColor:"rgba(255,51,51,0.2)",
            tension:0.4,
            fill:true,
            pointRadius:5,
            pointHoverRadius:7
        }
    ];

    // Options
    const options = {
        responsive:true,
        plugins: {
            legend:{ display:true, position:"top", labels:{ color:"#ff3333" } },
            title:{ display:false }
        },
        scales: {
            x:{ ticks:{ color:"#ff3333" }, grid:{ color:"#222" } },
            y:{ ticks:{ color:"#ff3333" }, grid:{ color:"#222" } }
        }
    };
    
    return (
        <>
            <h3>Revenue Generated This Year</h3>
            <Line data={{ labels, datasets }} options={options} />        
        </>
    );
}

export default Chart;