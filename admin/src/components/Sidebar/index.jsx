import styles from "./style.module.css";
import { FaTachometerAlt, FaUsers, FaSignOutAlt, FaUserAlt, FaShoppingCart } from "react-icons/fa";
import { GiForkKnifeSpoon } from 'react-icons/gi';
import { NavLink } from "react-router-dom";
import { useAuth } from "../../context/auth";
import { getFromLocalStorage } from "../../utils/localStorage";
import { webLogo } from "../../constants";

function Sidebar() 
{
    const { user, logout } = useAuth();

    // Extract first name
    const userData = user || getFromLocalStorage("user");
    const firstName = userData?.name?.split(" ")?.[0];
    return (
        <aside className={`${styles.sidebar}`}> 
            {/* Logo */}
            <div className={styles.logo}>
                <img src={webLogo} alt="Logo.png" />
            </div>

            {/* User */}
            <div className={styles.user}>
                <FaUserAlt size={25} /> &nbsp;
                <span> { firstName } </span>
            </div>

            {/* Sections */}
            <nav className={styles.nav}>
                {/* Dashboard */}
                <NavLink to="/admin/dashboard" className={({ isActive }) => `${styles.navItem} ${isActive ? styles.active : ""}`}>
                    <FaTachometerAlt size={25} /> <span> Dashboard </span>
                </NavLink>

                {/* Products */}
                <NavLink to="/admin/products" className={({ isActive }) => `${styles.navItem} ${isActive ? styles.active : ""}`}>
                    <GiForkKnifeSpoon size={25} /> <span> Products </span>
                </NavLink>  

                {/* Orders */}
                <NavLink to="/admin/orders" className={({ isActive }) => `${styles.navItem} ${isActive ? styles.active : ""}`}>
                    <FaShoppingCart size={25} /> <span> Orders </span>
                </NavLink>                                                     

                {/* Users */}
                <NavLink to="/admin/users" className={({ isActive }) => `${styles.navItem} ${isActive ? styles.active : ""}`}>
                    <FaUsers size={25} /> <span> Users </span>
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