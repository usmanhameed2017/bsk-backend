import styles from "./style.module.css";
import { FaTachometerAlt, FaUsers, FaSignOutAlt, FaUserAlt, FaVideo, FaUserShield,
FaFolderOpen, FaTheaterMasks, FaMoneyCheck, FaPaypal, FaCalendarAlt } from "react-icons/fa";
import { CgRecord } from "react-icons/cg";
import { NavLink } from "react-router-dom";
import { useAuth } from "../../context/auth";
import { getFromLocalStorage } from "../../utils/localStorage";
import { webLogo } from "../../constants";

function Sidebar() 
{
    const { user, logout } = useAuth();

    // Extract first name
    const userData = user || getFromLocalStorage("user");
    return (
        <aside className={`${styles.sidebar}`}> 
            {/* Logo */}
            <div className={styles.logo}>
                <img src={webLogo} alt="Logo.png" />
            </div>

            {/* User */}
            <div className={styles.user}>
                <FaUserAlt size={25} /> &nbsp;
                <span> { userData?.username } </span>
            </div>

            {/* Sections */}
            <nav className={styles.nav}>
                {/* Dashboard */}
                <NavLink to="/dashboard" className={({ isActive }) => `${styles.navItem} ${isActive ? styles.active : ""}`} end>
                    <FaTachometerAlt size={25} /> <span> Dashboard </span>
                </NavLink>

                {/* Videos */}
                <NavLink to="/dashboard/videos" className={({ isActive }) => `${styles.navItem} ${isActive ? styles.active : ""}`}>
                    <FaVideo size={25} /> <span> Videos </span>
                </NavLink>

                {/* Events */}
                <NavLink to="/dashboard/events" className={({ isActive }) => `${styles.navItem} ${isActive ? styles.active : ""}`}>
                    <FaCalendarAlt size={25} /> <span> Events </span>
                </NavLink>

                {/* Live Stream */}
                {/* <NavLink to="/dashboard/live" className={({ isActive }) => `${styles.navItem} ${isActive ? styles.active : ""}`}>
                    <CgRecord size={25} /> <span> Live Stream </span>
                </NavLink>                 */}

                {/* Categories */}
                <NavLink to="/dashboard/categories" className={({ isActive }) => `${styles.navItem} ${isActive ? styles.active : ""}`}>
                    <FaFolderOpen size={25} /> <span> Categories </span>
                </NavLink>   

                {/* Genres */}
                <NavLink to="/dashboard/genres" className={({ isActive }) => `${styles.navItem} ${isActive ? styles.active : ""}`}>
                    <FaTheaterMasks size={25} /> <span> Genres </span>
                </NavLink>                                

                {/* Subscription Plans */}
                <NavLink to="/dashboard/subscriptions" className={({ isActive }) => `${styles.navItem} ${isActive ? styles.active : ""}`}>
                    <FaMoneyCheck size={25} /> <span> Subscriptions </span>
                </NavLink>  

                {/* Payments */}
                <NavLink to="/dashboard/payments" className={({ isActive }) => `${styles.navItem} ${isActive ? styles.active : ""}`}>
                    <FaPaypal size={25} /> <span> Payments </span>
                </NavLink>                                                                                     

                {/* Users */}
                <NavLink to="/dashboard/users" className={({ isActive }) => `${styles.navItem} ${isActive ? styles.active : ""}`}>
                    <FaUsers size={25} /> <span> Users </span>
                </NavLink>

                {/* Admins */}
                <NavLink to="/dashboard/admins" className={({ isActive }) => `${styles.navItem} ${isActive ? styles.active : ""}`}>
                    <FaUserShield size={25} /> <span> Admins </span>
                </NavLink>                

                {/* Logout */}
                <NavLink className={styles.navItem} onClick={logout}>
                    <FaSignOutAlt size={25} /> <span> Logout </span>
                </NavLink>
            </nav>
        </aside>
    );
}

export default Sidebar;