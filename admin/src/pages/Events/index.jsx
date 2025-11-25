import ReactDataTable from "../../components/DataTable";
import { FaCloudUploadAlt, FaEdit, FaEye, FaPlus, FaTrash } from "react-icons/fa";
import { Row, Col } from 'react-bootstrap';
import Animation from "../../components/Animation";
import { useCallback, useEffect, useRef, useState } from "react";
import ModalBS from "../../components/Modal";
import FormBS from "../../components/Form";
import { useAuth } from "../../context/auth";
import * as Yup from "yup";
import sweetAlert from "../../utils/sweetAlert2";
import api from "../../service/axios";
import Input from "../../components/InputFields";
import ButtonSecondary from "../../components/Button/ButtonSecondary";
import { cloudflare } from "../../service/cloudflare";
import UploadProgress from "../../components/UploadProgress";
import { useNavigate } from "react-router-dom";
import { useAnalytics } from "../../context/analytics";
import Loader from "../../components/Loader";

function Events() 
{    
    // Context
    const { savingChanges } = useAuth();

    // States
    const [events, setEvents] = useState({ docs:[] });
    const [search, setSearch] = useState("");
    const [debouncedSearch, setDebouncedSearch] = useState("");
    const [currentPage, setCurrentPage] = useState(1);
    const [limit, setLimit] = useState(10);
    const [showModal, setShowModal] = useState(false);
    const [editFormValues, setEditFormValues] = useState(null);
    const [formType, setFormType] = useState("");
    const [reload, setReload] = useState(0);
    const [uploadingStatus, setUploadingStatus] = useState("none");
    const [progress, setProgress] = useState(0);
    const [tableLoader, setTableLoader] = useState(false);

    // Context
    const { setReloadAnalytics } = useAnalytics();    

    // Navigator
    const navigate = useNavigate();    

    // Create reference
    const fileInputRef = useRef(null); 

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

    // Fetch events
    useEffect(() => {
        api.get({ url:`/event?role=admin&?page=${currentPage}&limit=${limit}&search=${debouncedSearch}` })
        .then((response) => setEvents(response.data))
        .catch(error => {
            setEvents({ docs:[] });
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
                if(payload?.image)
                {
                    // Get direct upload url for images
                    setUploadingStatus("preparing");
                    const { id, uploadURL } = (await api.get({ url:"/cloudflare/getUploadURL/image" })).data;

                    // Upload to cloudflare
                    setUploadingStatus("uploading");
                    await cloudflare.uploadImage(payload.image, uploadURL, (percent) => setProgress(percent));
                    payload.thumbnail = { id:id };
                }

                delete payload?._id;
                await api.post({ url:"/event", payload });
                setUploadingStatus("completed");
                action.resetForm();
            }
            else
            {
                await api.put({ url:`/event/${payload?._id}`, payload });
            }
            setReload(prev => prev + 1);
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
                await api.delete({ url: `/event/${id}` });
                setReload(prev => prev + 1);
                setReloadAnalytics(prev => !prev);
            } 
            catch (error) 
            {
                console.log(error.message);
            } 
        } });
    },[]);  

    // View event
    const view = useCallback((payload) => {
        navigate("/dashboard/events/view", { state:payload });
    },[]);
    
    // Handle toggle live
    const handleToggleLive = useCallback(async ({ _id, isLive }) => {
        try 
        {
            const updatedStatus = !isLive;
            setEditFormValues({ ...editFormValues, isLive:updatedStatus });
            // Update optimistically
            setEvents(prev => ({
                ...prev,
                docs: prev.docs.map(event =>
                    event._id === _id ? { ...event, isLive: updatedStatus } : event
                )
            }));

            await api.patch({ url:`event/${_id}/go-live`, payload:{ isLive:updatedStatus } });
            setReload(prev => !prev);
        } 
        catch(error) 
        {
            console.log("Failed to set video to featured:", error.message);
        }
    },[]);     

    // Columns
    const columns = [
        { name: "SR.NO", cell: (row, index) => events.pagingCounter + index, sortable: true, width:"120px" },
        { name: "Name", selector: row => row.name, sortable:true, width:"220px" },
        { name: "Price", selector: row => `$${row.price?.toFixed(2)}` || "-" },
        { name: "Start Date", selector: row => row?.startDate || "-" },
        { name: "Live Status", selector: row => row?.isLive ? "🟢 Connected" : "🔴 Disconnected" },
        {
            name: "Thumbnail",
            width: "150px",
            cell: (row) => <img src={row?.thumbnailUrl} alt="thumbnail" style={{ width:"60px", height:"60px", borderRadius:"8px", objectFit:"cover" }} />
        },
        // Live check
        {
            name: "Go Live",
            width: "120px",
            cell: row => (
                <label className="switch">
                    <input type="checkbox" checked={row?.isLive} onChange={() => handleToggleLive(row)} />
                    <span className="slider round"></span>
                </label>
            ),
        },        
        { 
            name: "Operations",
            width:"400px",
            cell: row =>  ( 
                <div style={{ display:"flex", gap:"8px" }}>
                    <ButtonSecondary onClick={() => view(row)}> <FaEye /> View </ButtonSecondary>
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
        price: editFormValues?.price || "",
        startDate: editFormValues?.startDate ? new Date(editFormValues.startDate).toISOString().slice(0, 16): "",
    };

    // Validation schema
    const validationSchema = Yup.object({
        // Name
        name: Yup.string()
        .min(3, "Event name must be at least 3 characters long")
        .max(30, "Event name must not be longer than 30 characters")
        .required("Event name is required"),

        // Description
        description: Yup.string()
        .max(500, "Event name must not be longer than 500 characters"),

        // Price
        price: Yup.number()
        .typeError("Price must be a valid number")
        .integer("Price must be an integer")
        .min(1, "Price cannot be negative")
        .required("Price is required"),
        
        // Start Date
        startDate: Yup.date()
        .typeError("Start date must be a valid date")
        .min(new Date(Date.now() + 1 * 60 * 1000), "Start date cannot be in the past or the current time")
        .required("Start date is required"),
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
                    title={`📅 Events`}
                    columns={columns}
                    docs={events.docs}
                    totalDocs={events.totalDocs}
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
            modalTitle={ formType === "create" ? "Add Event" : "Edit Event" }>
                {/* Form */}
                <FormBS initialValues={initialValues} validationSchema={validationSchema} handlerFunction={handleSubmit}>
                    {/* Name */}
                    <div className="form-group mb-2">
                        <label htmlFor="name"> Name </label>
                        <Input type="text" name="name" className={`form-control`} placeholder="Enter Name" />
                    </div>

                    {/* Description */}
                    <div className="form-group mb-2">
                        <label htmlFor="description"> Description </label>
                        <Input type="textarea" name="description" rows={3} className={`form-control`} placeholder="Enter Description" />
                    </div>

                    {/* Price */}
                    <div className="form-group mb-2">
                        <label htmlFor="price"> Price </label>
                        <Input type="number" name="price" className={`form-control`} placeholder="Enter Price" />
                    </div>   

                    {/* Start Date */}
                    <div className="form-group mb-2">
                        <label htmlFor="startDate"> Start Date </label>
                        <Input type="datetime-local" name="startDate" className={`form-control`} placeholder="Enter Price" />
                    </div>

                    {/* Thumbnail URL */}
                    <div className="form-group mb-2 d-none">
                        <label htmlFor="thumbnail"> Upload Thumbnail </label>
                        <Input ref={fileInputRef} type="file" name="image" className="form-control" accept={`image/*`} required={formType === "create"} />
                    </div>

                    {/* Upload Thumbnail Button */}
                    {formType === "create" && (
                    <div className="form-group mt-3 mb-3 d-flex">
                        <ButtonSecondary type="button" disabled={uploadingStatus !== "none"}
                        onClick={ () => fileInputRef.current.click() }>
                           <FaCloudUploadAlt size={25} /> Upload Thumbnail
                        </ButtonSecondary>
                    </div>                         
                    )}  

                    {uploadingStatus === "preparing" && (
                    <div>
                        <label> Initializing your event... </label>
                    </div>                          
                    )}

                    {/* Progress Bar */}
                    <UploadProgress uploadingStatus={uploadingStatus} setUploadingStatus={setUploadingStatus} progress={progress} />                                                                                                                       

                    {/* Buttons */}
                    <div className="form-group mt-3 d-flex align-items-center gap-2">
                        <ButtonSecondary type="submit" disabled={uploadingStatus !== "none" || savingChanges === true}> Save Changes </ButtonSecondary>
                        <ButtonSecondary type="button" onClick={ handleCloseModal }> Cancel </ButtonSecondary>
                    </div>

                    {/* Loader */}
                    {savingChanges && formType === "edit" && (
                        <div className="form-group mt-3 d-flex align-items-center">
                            <Loader size='small' />
                        </div>
                    )}                     
                </FormBS>
            </ModalBS>               
        </>
    );
}

export default Events;