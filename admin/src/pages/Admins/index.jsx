import ReactDataTable from "../../components/DataTable";
import { FaEdit, FaPlus, FaTrash } from "react-icons/fa";
import { Row, Col } from 'react-bootstrap';
import { useCallback, useEffect, useState } from "react";
import ModalBS from "../../components/Modal";
import FormBS from "../../components/Form";
import { useAuth } from "../../context/auth";
import * as Yup from "yup";
import sweetAlert from "../../utils/sweetAlert2";
import api from "../../service/axios";
import Input from "../../components/InputFields";
import ButtonSecondary from "../../components/Button/ButtonSecondary";
import Animation from "../../components/Animation";
import Loader from "../../components/Loader";

function Admins()
{    
    // Context
    const { savingChanges } = useAuth();

    // States
    const [admins, setAdmins] = useState({ docs:[] });
    const [search, setSearch] = useState("");
    const [debouncedSearch, setDebouncedSearch] = useState("");
    const [currentPage, setCurrentPage] = useState(1);
    const [limit, setLimit] = useState(10);
    const [showModal, setShowModal] = useState(false);
    const [editFormValues, setEditFormValues] = useState(null);
    const [formType, setFormType] = useState("");
    const [reload, setReload] = useState(0);
    const [tableLoader, setTableLoader] = useState(false);

    // Enable table loader on mount only
    useEffect(() => {
        setTableLoader(true);
    },[]);

    // Debounce technique
    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearch(search);
            setCurrentPage(1);
        }, 800);
        return () => clearTimeout(timer);
    }, [search]);

    // Fetch admins
    useEffect(() => {
        api.get({ url:`/admin?page=${currentPage}&limit=${limit}&search=${debouncedSearch}` })
        .then((response) => setAdmins(response.data))
        .catch(error => {
            setAdmins({ docs:[] });
            console.log(error.message);
        })
        .finally(() => setTableLoader(false));
    },[currentPage, limit, debouncedSearch, reload]);    

    // Launch modal for add
    const launchModal = useCallback(() => {
        setFormType("create");
        setEditFormValues(null);
        setShowModal(true);
    },[]);
    
    // Launch modal for edit
    const edit = useCallback((payload) => {
        setFormType("edit")
        setEditFormValues(payload);
        setShowModal(true);
    },[]); 

    // Close modal
    const handleCloseModal = useCallback(() => setShowModal(false), []);    
    
    // Add & Edit
    const handleSubmit = useCallback(async (payload, action) => {
        try
        {
            if(formType === "create")
            {
                delete payload?._id;
                await api.post({ url:"/admin", payload });
                action.resetForm();
            }
            else
            {
                if(!payload?.password) delete payload?.password;
                await api.patch({ url:`/admin/${payload?._id}`, payload });
            }
            setReload(prev => prev + 1);
            setShowModal(false);
        }
        catch(error)
        {
            console.log(error.message);
        } 
    },[formType]);  
    
    // Delete
    const drop = useCallback(async (id) => {
        sweetAlert.confirm({ fn:async () => {
            try 
            {
                await api.delete({ url: `/admin/${id}` });
                setReload(prev => prev + 1);
            } 
            catch (error) 
            {
                console.log(error.message);
            } 
        } });
    },[]);    

    // Columns
    const columns = [
        { name: "SR.NO", cell: (row, index) => admins.pagingCounter + index, sortable: true },
        { name: "Username", selector: row => row.username, sortable:true },
        { 
            name: "Operations",
            width:"280px",
            cell: row =>  ( 
                <div style={{ display:"flex", gap:"8px" }}>
                    <ButtonSecondary onClick={() => edit(row)}> <FaEdit /> Edit </ButtonSecondary>
                    <ButtonSecondary onClick={() => drop(row?._id)}> <FaTrash /> Delete </ButtonSecondary>
                </div>
            )
        }        
    ]; 

    // Initial values
    const initialValues = {
        _id: editFormValues?._id || "",
        username: editFormValues?.username || "",
        password: editFormValues?.password || ""
    };

    // Validation schema
    const validationSchema = Yup.object({
        // Username
        username: Yup.string()
        .min(3, "Username must be at least 3 characters long")
        .max(20, "Username must not be longer than 20 characters")
        .required("Username is required"),

        // Password
        password: Yup.string()
        .notRequired()
        .test("strong-password", "Password must be at least 8 characters and include uppercase, lowercase, number, and special character", (value) => {
            if(!value) return true;
            return /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[\W_]).{8,}$/.test(value);
        })
    });

    return (
        <>
            {/* Modal Launcher Button */}
            <Row className='mb-3'>
                <Col>
                    <Animation type="normal">
                        <div className='float-end'> 
                            <ButtonSecondary onClick={launchModal}> 
                                <FaPlus /> Add New 
                            </ButtonSecondary> 
                        </div>
                    </Animation>
                </Col>
            </Row>

            {/* Table */}
            <Row>
                <Col>
                    <ReactDataTable 
                    title={`🛡 Admins`}
                    columns={columns}
                    docs={admins.docs}
                    totalDocs={admins.totalDocs}
                    limit={limit}
                    setLimit={setLimit}
                    search={search}
                    setSearch={setSearch}
                    currentPage={currentPage}
                    setCurrentPage={setCurrentPage}
                    loader={tableLoader} />                         
                </Col>
            </Row>

            {/* Modal */}
            <ModalBS showModal={showModal} handleCloseModal={handleCloseModal}
            modalTitle={ formType === "create" ? "Add Admin" : "Edit Admin" }>
                {/* Form */}
                <FormBS initialValues={initialValues} validationSchema={validationSchema} handlerFunction={handleSubmit}>
                    {/* Username */}
                    <div className="form-group mb-2">
                        <label htmlFor="username"> Username </label>
                        <Input type="text" name="username" className={`form-control`} placeholder="Enter Username" />
                    </div>

                    {/* Password */}
                    <div className="form-group mb-2">
                        <label htmlFor="password"> Password </label>
                        <Input type="password" name="password" className={`form-control`} placeholder="Enter Password" />
                    </div>                                                 

                    {/* Buttons */}
                    <div className="form-group mt-3 d-flex align-items-center gap-2">
                        <ButtonSecondary type="submit" disabled={savingChanges === true}> Save Changes </ButtonSecondary>
                        <ButtonSecondary type="button" onClick={ handleCloseModal }> Cancel </ButtonSecondary>
                    </div>

                    {/* Loader */}
                    {savingChanges && (
                        <div className="form-group mt-3 d-flex align-items-center">
                            <Loader size='small' />
                        </div>
                    )}                                         
                </FormBS>
            </ModalBS>               
        </>
    );
}

export default Admins;