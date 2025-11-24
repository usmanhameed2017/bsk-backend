import styles from "./style.module.css";
import { FaUsers, FaUserCheck, FaVideo, FaDollarSign, FaChartLine, FaRegEye, 
FaThumbsUp, FaFolderOpen, FaTheaterMasks, FaCalendarCheck, FaMoneyCheckAlt,
FaMoneyCheck, FaClock } from "react-icons/fa";
import { PiUsers } from "react-icons/pi";
import Animation from "../../components/Animation";
import { useAnalytics } from "../../context/analytics";
import Chart from "../../components/Chart";

function Dashboard() 
{
    // Get analytics
    const { analytics } = useAnalytics();
    const { totalUsers, verifiedUsers, videosUploaded, mostLikedVideo, mostViewedVideo, totalCategories, totalGenres, 
    totalEvents, upcomingEvents, totalRevenue, activeSubscriptions, newSignups, totalPurchases } = analytics;
    return (
        <Animation type="page">
            <div className={styles.dashboardContainer}>
                {/* First Row */}
                <div className={styles.row}>
                    {/* Total users */}
                    <div className={styles.widget}>
                        <FaUsers className={styles.icon} />
                        <div>
                            <h3> { totalUsers } </h3>
                            <p>Total Users</p>
                        </div>
                    </div>

                    {/* Verified users */}
                    <div className={styles.widget}>
                        <FaUserCheck  className={styles.icon} />
                        <div>
                            <h3> { verifiedUsers } </h3>
                            <p>Verified Users</p>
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

                    {/* Total Events */}
                    <div className={styles.widget}>
                        <FaCalendarCheck className={styles.icon} />
                        <div>
                            <h3> { totalEvents } </h3>
                            <p> Total Events </p>
                        </div>
                    </div>  

                    {/* Total Upcoming Events */}
                    <div className={styles.widget}>
                        <FaClock className={styles.icon} />
                        <div>
                            <h3> { upcomingEvents } </h3>
                            <p> Upcoming Events </p>
                        </div>
                    </div>                                       
                </div>

                {/* 4th Row */}
                <div className={styles.row}>
                    {/* New signups */}
                    <div className={styles.widget}>
                        <PiUsers className={styles.icon} />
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

                    {/* Total Purchases */}
                    <div className={styles.widget}>
                        <FaMoneyCheckAlt className={styles.icon} />
                        <div>
                            <h3> { totalPurchases } </h3>
                            <p> Total Purchases </p>
                        </div>
                    </div>                    
                </div>

                {/* 5th Row */}
                <div className={styles.row}>
                    {/* Revenue Chart */}
                    <div className={styles.largeWidget}>
                        <Chart />
                    </div>
                </div>
            </div>
        </Animation>
    );
}

export default Dashboard;