import { Outlet } from "react-router-dom";
import styles from "./style.module.css";
import Sidebar from "../../components/Sidebar";

function DashboardLayout() 
{
    return (
        <>
            <div className={styles.container}>
                {/* Sidebar */}
                <Sidebar />

                {/* Main Content */}
                <main className={styles.main}>
                    <Outlet />
                </main>
            </div>            
        </>
    );
}

export default DashboardLayout;