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
import { monthCounts } from "../../constants";
import { useAnalytics } from "../../context/analytics";

function Subscriptions() 
{    
    // Context
    const { savingChanges } = useAuth();
    const { setReloadAnalytics } = useAnalytics();

    // States
    const [subscriptions, setSubscriptions] = useState({ docs:[] });
    const [search, setSearch] = useState("");
    const [debouncedSearch, setDebouncedSearch] = useState("");
    const [currentPage, setCurrentPage] = useState(1);
    const [limit, setLimit] = useState(10);
    const [showModal, setShowModal] = useState(false);
    const [editFormValues, setEditFormValues] = useState(null);
    const [formType, setFormType] = useState("");
    const [reload, setReload] = useState(false);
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

    // Fetch subscriptions
    useEffect(() => {
        api.get({ url:`/subscription?page=${currentPage}&limit=${limit}&search=${debouncedSearch}` })
        .then((response) => setSubscriptions(response.data))
        .catch(error => {
            setSubscriptions({ docs:[] });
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
                await api.post({ url:"/subscription", payload });
                action.resetForm();
            }
            else
            {
                await api.put({ url:`/subscription/${payload?._id}`, payload });
            }
            setReload(prev => !prev);
            setReloadAnalytics(prev => !prev);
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
                await api.delete({ url: `/subscription/${id}` });
                setReload(prev => !prev);
                setReloadAnalytics(prev => !prev);
            } 
            catch (error) 
            {
                console.log(error.message);
            } 
        } });
    },[]);    

    // Columns
    const columns = [
        { name: "SR.NO", cell: (row, index) => subscriptions.pagingCounter + index, sortable: true, width:"120px" },
        { name: "Name", selector: row => row.name, sortable:true },
        { name: "Description", selector: row => row.description, width:"700px" },
        { name: "Month Count Duration", selector: row => row.monthCount },
        { name: "Price", selector: row => row.price || 0 },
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
        name: editFormValues?.name || "",
        description: editFormValues?.description || "",
        monthCount: editFormValues?.monthCount || "",
        price: editFormValues?.price || "",
    };

    // Validation schema
    const validationSchema = Yup.object({
        // Name
        name: Yup.string()
        .min(3, "Name must be at least 3 characters long")
        .max(30, "Name must not be longer than 30 characters")
        .required("Name is required"),

        // Description
        description: Yup.string()
        .max(300, "Description must not be longer than 300 characters"),
        
        // Month count
        monthCount: Yup.number()
        .required("Month count is required"),  

        // Price
        price: Yup.number()
        .min(1, "Price cannot contain negative values")
        .required("Price count is required")       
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
                    title={`📜 Subscription Plans`}
                    columns={columns}
                    docs={subscriptions.docs}
                    totalDocs={subscriptions.totalDocs}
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
            modalTitle={ formType === "create" ? "Add Subscription" : "Edit Subscription" }>
                {/* Form */}
                <FormBS initialValues={initialValues} validationSchema={validationSchema} handlerFunction={handleSubmit}>
                    {/* Name */}
                    <div className="form-group mb-2">
                        <label htmlFor="name"> Subscription Plan </label>
                        <Input type="text" name="name" className={`form-control`} placeholder="Enter Plan Name" />
                    </div>

                    {/* Description */}
                    <div className="form-group mb-2">
                        <label htmlFor="description"> Description </label>
                        <Input type="textarea" name="description" rows={3} className={`form-control`} placeholder="Enter Description" />
                    </div>

                    {/* Month Count */}
                    <div className="form-group mb-2">
                        <label htmlFor="monthCount"> Month Count Duration </label>
                        <Input type="select" name="monthCount" className={`form-control`}> 
                            <option value="" disabled> Select </option>
                            {monthCounts.map(monthCount => (
                                <option value={monthCount} key={monthCount}> { monthCount } </option>
                            ))}                            
                        </Input>
                    </div>

                    {/* Price */}
                    <div className="form-group mb-2">
                        <label htmlFor="price"> Price </label>
                        <Input type="number" name="price" className={`form-control`} placeholder="Enter Price" />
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

export default Subscriptions;