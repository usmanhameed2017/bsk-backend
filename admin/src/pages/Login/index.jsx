import styles from "./style.module.css";
import * as Yup from 'yup';
import { Navigate } from 'react-router-dom';
import Input from "../../components/InputFields";
import FormBS from "../../components/Form";
import { useAuth } from "../../context/auth";
import { webLogo } from "../../constants";
import Button from "../../components/Button";

function Login() 
{
    // Form initial values
    const initialValues = {
        username:"",
        password:""
    };

    // Validation schema
    const validationSchema = Yup.object({
        username:Yup.string()
        .lowercase()
        .required('Username is required'),

        password:Yup.string()
        .required('Password is required'),
    });

    const { login, isLoggedIn } = useAuth();

    // Login flag
    if(isLoggedIn === null) return "";
    if(isLoggedIn === true) return <Navigate to="/dashboard" />;

    return (
        <div className={styles.wrapper}>
            <div className={styles.form}>
                {/* Top Logo */}
                <div className={styles.logo}>
                    <img src={webLogo} />
                </div>

                <FormBS initialValues={initialValues} validationSchema={validationSchema} handlerFunction={login}>
                    {/* Username */}
                    <div className="form-group mb-2">
                        <label> Username </label>
                        <Input type="text" name="username" className={`form-control`} placeholder="Enter username" />
                    </div>

                    {/* Password */}
                    <div className="form-group mb-2">
                        <label>Password</label>
                        <Input type="password" name="password" className={`form-control`} placeholder="Enter password" />
                    </div>

                    <hr />
                    {/* Login Button */}
                    <div className="form-group d-grid">
                        <Button type="submit"> Login </Button>
                    </div>                   
                </FormBS>
            </div>            
        </div>
    );
}

export default Login;