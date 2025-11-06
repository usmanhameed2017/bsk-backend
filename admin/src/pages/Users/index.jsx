import ReactDataTable from "../../components/DataTable";
import { FaEdit, FaEye, FaPlus, FaTrash } from "react-icons/fa";
import { Row, Col } from 'react-bootstrap';
import Animation from "../../components/Animation";
import { useCallback, useEffect, useState } from "react";
import ModalBS from "../../components/Modal";
import FormBS from "../../components/Form";
import Loader from "../../components/Loader";
import { useAuth } from "../../context/auth";
import * as Yup from "yup";
import sweetAlert from "../../utils/sweetAlert2";
import api from "../../service/axios";
import Input from "../../components/InputFields";
import ButtonSecondary from "../../components/Button/ButtonSecondary";

function Users() 
{    
    // Context
    const { savingChanges } = useAuth();

    // States
    const [users, setUsers] = useState({ docs:[] });
    const [search, setSearch] = useState("");
    const [debouncedSearch, setDebouncedSearch] = useState("");
    const [currentPage, setCurrentPage] = useState(1);
    const [limit, setLimit] = useState(10);
    const [showModal, setShowModal] = useState(false);
    const [editFormValues, setEditFormValues] = useState(null);
    const [formType, setFormType] = useState("");
    const [reload, setReload] = useState(0);

    // Debounce technique
    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearch(search);
            setCurrentPage(1);
        }, 800);
        return () => clearTimeout(timer);
    }, [search]);

    // Fetch users
    useEffect(() => {
        api.get({ url:`/user?page=${currentPage}&limit=${limit}&search=${debouncedSearch}` })
        .then((response) => {
            setUsers(response.data)
            console.log(response.data);
        })
        .catch(error => {
            setUsers({ docs:[] });
            console.log(error.message);
        });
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
                await api.post({ url:"/user", payload });
                action.resetForm();
            }
            else
            {
                await api.put({ url:`/user/${payload?._id}`, payload });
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
                await api.delete({ url: `/user/${id}` });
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
        { name: "SR.NO", cell: (row, index) => users.pagingCounter + index, sortable: true, width:"120px" },
        { name: "UID", selector: row => row.uid, sortable:true, width:"150px" },
        { name: "Email", selector: row => row.email, width:"350px" },
        { name: "Contact", selector: row => row.contact },
        { name: "Profiles", selector: row => row?.totalProfiles || 0, width:"100px" },
        { name: "Subscription Plan", selector: row => row?.subscription?.plan || 0 },
        { name: "Subscription Status", selector: row => row?.subscription?.status || 0 },
        { 
            name: "Operations",
            width:"380px",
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
        email: editFormValues?.email || "",
        contact: editFormValues?.contact || ""
    };

    // Validation schema
    const validationSchema = Yup.object({
        // Email
        email: Yup.string()
        .min(3, "Email must be at least 3 characters long")
        .max(30, "Email must not be longer than 30 characters")
        .required("Email is required")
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
                    title={`👥 Users`}
                    columns={columns}
                    docs={users.docs}
                    totalDocs={users.totalDocs}
                    limit={limit}
                    setLimit={setLimit}
                    search={search}
                    setSearch={setSearch}
                    setCurrentPage={setCurrentPage} />                         
                </Col>
            </Row>

            {/* Modal */}
            <ModalBS showModal={showModal} handleCloseModal={handleCloseModal}
            modalTitle={ formType === "create" ? "Add User" : "Edit User" }>
                {/* Form */}
                <FormBS initialValues={initialValues} validationSchema={validationSchema} handlerFunction={handleSubmit}>
                    {/* Email */}
                    <div className="form-group mb-2">
                        <label htmlFor="email"> Email </label>
                        <Input type="text" name="email" className={`form-control`} placeholder="Enter Email" />
                    </div>

                    {/* Contact */}
                    <div className="form-group mb-2">
                        <label htmlFor="contact"> Contact </label>
                        <Input type="number" name="contact" className={`form-control`} placeholder="Enter Contact" />
                    </div>                                                 

                    {/* Buttons */}
                    <div className="form-group mt-3 d-flex align-items-center gap-2">
                        <ButtonSecondary type="submit" disabled={savingChanges === true}> Save Changes </ButtonSecondary>
                        <ButtonSecondary type="button" onClick={ handleCloseModal }> Cancel </ButtonSecondary>
                    </div>

                    {/* Loader */}
                    {/* {savingChanges && (
                        <div className="form-group mt-3 d-flex align-items-center">
                            <Loader size='small' text={`Saving changes...`} />
                        </div>
                    )}                      */}
                </FormBS>
            </ModalBS>               
        </>
    );
}

export default Users;