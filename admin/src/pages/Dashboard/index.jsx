import React from "react";
import styles from "./style.module.css";
import { FaUsers, FaVideo, FaDollarSign, FaChartLine, FaRegEye, FaThumbsUp, FaFolderOpen, FaTheaterMasks, FaMoneyCheck } from "react-icons/fa";
import Animation from "../../components/Animation";
import { useAnalytics } from "../../context/analytics";
import { Line } from "react-chartjs-2";
import { Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend } from "chart.js";

// Registered chart
ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend);

function Dashboard() 
{
    // Get analytics
    const { analytics } = useAnalytics();
    const { activeUsers, videosUploaded, mostLikedVideo, mostViewedVideo, totalCategories, totalGenres, 
    totalRevenue, activeSubscriptions, newSignups } = analytics;
    return (
        <Animation type="page">
            <div className={styles.dashboardContainer}>
                {/* First Row */}
                <div className={styles.row}>
                    {/* Active users */}
                    <div className={styles.widget}>
                        <FaUsers className={styles.icon} />
                        <div>
                            <h3> { activeUsers } </h3>
                            <p>Active Users</p>
                        </div>
                    </div>

                    {/* Videos uploaded */}
                    <div className={styles.widget}>
                        <FaVideo className={styles.icon} />
                        <div>
                            <h3> { videosUploaded } </h3>
                            <p>Videos Uploaded</p>
                        </div>
                    </div>

                    {/* Total Revenue */}
                    <div className={styles.widget}>
                        <FaDollarSign className={styles.icon} />
                        <div>
                            <h3> ${ totalRevenue } </h3>
                            <p>Total Revenue</p>
                        </div>
                    </div>
                </div>

                {/* Second Row */}
                <div className={styles.row}>
                    {/* Anayltics */}
                    <div className={styles.largeWidget}>
                        <FaChartLine className={styles.iconLarge} />
                        <h3>Analytics Overview</h3>
                        <p>Detailed insights about users, revenue, and engagement.</p>
                    </div>

                    {/* Views & Likes */}
                    <div className={styles.column}>
                        {/* Most Viewed */}
                        <div className={styles.widget}>
                            <FaRegEye className={styles.icon} />
                            <div>
                                <h3> { mostViewedVideo?.title } </h3>
                                <p> Most Viewed { mostViewedVideo?.viewsCount } </p>
                            </div>
                        </div>

                        {/* Most Liked */}
                        <div className={styles.widget}>
                            <FaThumbsUp className={styles.icon} />
                            <div>
                                <h3> { mostLikedVideo?.title } </h3>
                                <p> Most Liked { mostLikedVideo?.likesCount } </p>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Third Row */}
                <div className={styles.row}>
                    {/* Total Categories */}
                    <div className={styles.widget}>
                        <FaFolderOpen className={styles.icon} />
                        <div>
                            <h3> { totalCategories } </h3>
                            <p> Total Categories </p>
                        </div>
                    </div>

                    {/* Total Genres */}
                    <div className={styles.widget}>
                        <FaTheaterMasks className={styles.icon} />
                        <div>
                            <h3> { totalGenres } </h3>
                            <p> Total Genres </p>
                        </div>
                    </div>
                </div>

                {/* 4th Row */}
                <div className={styles.row}>
                    {/* New signups */}
                    <div className={styles.widget}>
                        <FaUsers className={styles.icon} />
                        <div>
                            <h3> { newSignups } </h3>
                            <p> New signups this month </p>
                        </div>
                    </div>

                    {/* Active subscriptions */}
                    <div className={styles.widget}>
                        <FaMoneyCheck className={styles.icon} />
                        <div>
                            <h3> { activeSubscriptions } </h3>
                            <p> Active Subscriptions </p>
                        </div>
                    </div>
                </div>

                {/* 5th Row: Revenue Chart */}
                <div className={styles.row}>
                    <div className={styles.largeWidget}>
                        <h3>Revenue Generated This Year</h3>
                        <Line
                            data={{
                                labels: [
                                "Jan", "Feb", "Mar", "Apr", "May", "Jun",
                                "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"
                                ],
                                datasets: [
                                    {
                                        label: "Revenue ($)",
                                        data: analytics.monthlyRevenue || [],
                                        borderColor: "#ff3333",
                                        backgroundColor: "rgba(255,51,51,0.2)",
                                        tension: 0.4,
                                        fill: true,
                                        pointRadius: 5,
                                        pointHoverRadius: 7
                                    }
                                ]
                            }}
                            options={{
                                responsive: true,
                                plugins: {
                                    legend: { display: true, position: "top", labels: { color: "#ff3333" } },
                                    title: { display: false },
                                },
                                scales: {
                                    x: { ticks: { color: "#ff3333" }, grid: { color: "#222" } },
                                    y: { ticks: { color: "#ff3333" }, grid: { color: "#222" } }
                                }
                            }}
                        />
                    </div>
                </div>

            </div>
        </Animation>
    );
}

export default Dashboard;