import ReactDataTable from "../../components/DataTable";
import { FaEdit, FaPlus, FaTrash } from "react-icons/fa";
import { Row, Col } from 'react-bootstrap';
import Animation from "../../components/Animation";
import { useCallback, useEffect, useState } from "react";
import ModalBS from "../../components/Modal";
import FormBS from "../../components/Form";
import { useAuth } from "../../context/auth";
import * as Yup from "yup";
import sweetAlert from "../../utils/sweetAlert2";
import api from "../../service/axios";
import Input from "../../components/InputFields";
import ButtonSecondary from "../../components/Button/ButtonSecondary";
import { useMetadata } from "../../context/metadata";
import { useAnalytics } from "../../context/analytics";
import Loader from "../../components/Loader";

function Categories() 
{    
    // Context
    const { savingChanges } = useAuth();
    const { setReloadAnalytics } = useAnalytics();

    // States
    const [categories, setCategories] = useState({ docs:[] });
    const [search, setSearch] = useState("");
    const [debouncedSearch, setDebouncedSearch] = useState("");
    const [currentPage, setCurrentPage] = useState(1);
    const [limit, setLimit] = useState(10);
    const [showModal, setShowModal] = useState(false);
    const [editFormValues, setEditFormValues] = useState(null);
    const [formType, setFormType] = useState("");
    const [reload, setReload] = useState(false);
    const [tableLoader, setTableLoader] = useState(false);

    // Context
    const { setReloadCategory } = useMetadata();    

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

    // Fetch categories
    useEffect(() => {
        api.get({ url:`/category?page=${currentPage}&limit=${limit}&search=${debouncedSearch}` })
        .then((response) => setCategories(response.data))
        .catch(error => {
            setCategories({ docs:[] });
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
                await api.post({ url:"/category", payload });
                action.resetForm();
            }
            else
            {
                await api.put({ url:`/category/${payload?._id}`, payload });
            }
            setReloadCategory(prev => !prev);
            setReloadAnalytics(prev => !prev);
            setReload(prev => !prev);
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
                await api.delete({ url: `/category/${id}` });
                setReloadCategory(prev => !prev);
                setReloadAnalytics(prev => !prev);
                setReload(prev => !prev);
            } 
            catch (error) 
            {
                console.log(error.message);
            } 
        } });
    },[]);    

    // Columns
    const columns = [
        { name: "SR.NO", cell: (row, index) => categories.pagingCounter + index, sortable: true, width:"120px" },
        { name: "Name", selector: row => row.name, sortable:true },
        { name: "Created By", selector: row => row.createdBy },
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
        name: editFormValues?.name || ""
    };

    // Validation schema
    const validationSchema = Yup.object({
        // Name
        name: Yup.string()
        .min(3, "Category name must be at least 3 characters long")
        .max(30, "Category name must not be longer than 30 characters")
        .required("Category name is required")      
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
                    title={`🎬 Categories`}
                    columns={columns}
                    docs={categories.docs}
                    totalDocs={categories.totalDocs}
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
            modalTitle={ formType === "create" ? "Add Category" : "Edit Category" }>
                {/* Form */}
                <FormBS initialValues={initialValues} validationSchema={validationSchema} handlerFunction={handleSubmit}>
                    {/* Name */}
                    <div className="form-group mb-2">
                        <label htmlFor="name"> Name </label>
                        <Input type="text" name="name" className={`form-control`} placeholder="Enter Name" />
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

export default Categories;