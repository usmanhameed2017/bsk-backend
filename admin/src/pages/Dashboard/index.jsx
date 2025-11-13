import React from "react";
import styles from "./style.module.css";
import { FaUsers, FaVideo, FaDollarSign, FaChartLine, FaUserSecret, FaRegEye, FaThumbsUp, FaFolderOpen, FaTheaterMasks } from "react-icons/fa";
import Animation from "../../components/Animation";

function Dashboard() 
{
    return (
        <Animation type="page">
            <div className={styles.dashboardContainer}>
                {/* First Row */}
                <div className={styles.row}>
                    {/* Active users */}
                    <div className={styles.widget}>
                        <FaUsers className={styles.icon} />
                        <div>
                            <h3>1200</h3>
                            <p>Active Users</p>
                        </div>
                    </div>

                    {/* Videos uploaded */}
                    <div className={styles.widget}>
                        <FaVideo className={styles.icon} />
                        <div>
                            <h3>340</h3>
                            <p>Videos Uploaded</p>
                        </div>
                    </div>

                    {/* Total Revenue */}
                    <div className={styles.widget}>
                        <FaDollarSign className={styles.icon} />
                        <div>
                            <h3>$5,400</h3>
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
                                <h3> The Witcher </h3>
                                <p> Most Viewed </p>
                                <p> 237 </p>
                            </div>
                        </div>

                        {/* Most Liked */}
                        <div className={styles.widget}>
                            <FaThumbsUp className={styles.icon} />
                            <div>
                                <h3> Mission Impossible </h3>
                                <p> Most Liked </p>
                                <p> 244 </p>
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
                            <h3> 4 </h3>
                            <p> Total Categories </p>
                        </div>
                    </div>

                    {/* Total Genres */}
                    <div className={styles.widget}>
                        <FaTheaterMasks className={styles.icon} />
                        <div>
                            <h3> 12 </h3>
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
                            <h3> 78 </h3>
                            <p> New Signups </p>
                        </div>
                    </div>

                    {/* Currently logged-in users */}
                    <div className={styles.widget}>
                        <FaUserSecret className={styles.icon} />
                        <div>
                            <h3> 105 </h3>
                            <p> Current Online Users </p>
                        </div>
                    </div>
                </div>
            </div>
        </Animation>
    );
}

export default Dashboard;