import ReactDataTable from "../../components/DataTable";
import { FaEdit, FaEye, FaPlus, FaTrash, FaCloudUploadAlt } from "react-icons/fa";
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
import { ageRatings } from "../../constants";
import { showError } from "../../utils/toasterMessage";
import UploadProgress from "../../components/UploadProgress";
import { useMetadata } from "../../context/metadata";
import * as tus from "tus-js-client";
import { useNavigate } from "react-router-dom";
import { useAnalytics } from "../../context/analytics";
import Loader from "../../components/Loader";

function Videos() 
{    
    // Context
    const { savingChanges } = useAuth();
    const { setReloadAnalytics } = useAnalytics();

    // States
    const [videos, setVideos] = useState({ docs:[] });
    const [search, setSearch] = useState("");
    const [debouncedSearch, setDebouncedSearch] = useState("");
    const [currentPage, setCurrentPage] = useState(1);
    const [limit, setLimit] = useState(10);
    const [showModal, setShowModal] = useState(false);
    const [editFormValues, setEditFormValues] = useState(null);
    const [formType, setFormType] = useState("");
    const [reload, setReload] = useState(false);
    const [uploadingStatus, setUploadingStatus] = useState("none");
    const [progress, setProgress] = useState(0);
    const [tableLoader, setTableLoader] = useState(false);

    // Navigator
    const navigate = useNavigate();

    // Context
    const { categories, genres } = useMetadata();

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

    // Fetch videos
    useEffect(() => {
        api.get({ url:`/video/admin/fetch?page=${currentPage}&limit=${limit}&search=${debouncedSearch}` })
        .then((response) => setVideos(response.data))
        .catch(error => {
            setVideos({ docs:[] });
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
        setEditFormValues({ ...payload, category:payload.categoryId });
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
                // Validate file
                const file = payload.video;
                if(!file) return showError("No file selected");

                // Set metadata payload
                const metadataPayload = { fileName:file.name, fileSize:file.size };

                // Get url
                setUploadingStatus("preparing");
                const { uploadURL, uid } = (await api.post({ url: "/cloudflare/getUploadURL/video", payload:metadataPayload, enableSuccessMessage:false })).data;                

                // Start new upload
                const upload = new tus.Upload(file, {
                    endpoint: uploadURL,
                    chunkSize: 50 * 1024 * 1024,
                    retryDelays: [0, 1000, 3000, 5000],
                    metadata: {
                        filename: file.name,
                        filetype: file.type,
                    },
                    uploadSize: file.size,                  
                    onProgress: (uploaded, total) => {
                        setUploadingStatus("uploading");
                        setProgress(Math.round((uploaded / total) * 100));
                    },
                    onError: () => setUploadingStatus("none"),                    
                    onSuccess: async () => {
                        setUploadingStatus("completed");
                        payload.video = { uid:uid };
                        
                        delete payload._id;
                        await api.post({ url: "/video", payload });
                        setUploadingStatus("none");
                        action.resetForm();
                        setReload(prev => !prev);
                        setReloadAnalytics(prev => !prev);
                        setShowModal(false);                   
                    }
                });

                // Start upload
                upload.start();           
            } 
            else 
            {
                delete payload.video;
                await api.patch({ url: `/video/${payload._id}`, payload });
                setReload(prev => !prev);
                setShowModal(false);           
            }
        } 
        catch (error) 
        {
            console.error(error);
            showError(error.message || "Upload failed");
        } 
    }, [formType]); 
    
    // Delete
    const drop = useCallback(async (id) => {
        sweetAlert.confirm({ fn:async () => {
            try 
            {
                await api.delete({ url: `/video/${id}` });
                setReloadAnalytics(prev => !prev);
                setReload(prev => !prev);
            } 
            catch (error) 
            {
                console.log(error.message);
            } 
        } });
    },[]);

    // View video details
    const view = useCallback((payload) => {
        navigate("/dashboard/videos/view", { state:payload });
    },[]);

    // Handle toggle published
    const handleTogglePublished = useCallback(async ({ _id, isPublished }) => {
        try 
        {
            const updatedStatus = !isPublished;
            setEditFormValues({ ...editFormValues, isPublished:updatedStatus });
            // Update optimistically
            setVideos(prev => ({
                ...prev,
                docs: prev.docs.map(video =>
                    video._id === _id ? { ...video, isPublished: updatedStatus } : video
                )
            }));

            await api.patch({ url:`video/published/add/${_id}`, payload:{ isPublished:updatedStatus } });
            setReload(prev => !prev);
        } 
        catch(error) 
        {
            console.log("Failed to set video to featured:", error.message);
        }
    },[]);    
    
    // Handle toggle featured
    const handleToggleFeatured = useCallback(async ({ _id, isFeatured }) => {
        try 
        {
            const updatedStatus = !isFeatured;
            setEditFormValues({ ...editFormValues, isFeatured:updatedStatus });
            // Update optimistically
            setVideos(prev => ({
                ...prev,
                docs: prev.docs.map(video =>
                    video._id === _id ? { ...video, isFeatured: updatedStatus } : video
                )
            }));

            await api.patch({ url:`video/featured/add/${_id}`, payload:{ isFeatured:updatedStatus } });
            setReload(prev => !prev);
        } 
        catch(error) 
        {
            console.log("Failed to set video to featured:", error.message);
        }
    },[]);

    // Columns
    const columns = [
        { name: "#SR", cell: (row, index) => videos?.pagingCounter + index, sortable: true, width:"100px" },
        { name: "Title", selector: row => row?.title, sortable:true, width:"300px" },
        { name: "Duration", selector: row => row?.duration, width:"150px" },
        { name: "Category", selector: row => row?.category, width:"150px" },
        { name: "Genres", selector: row => Array.isArray(row?.genres) ? row?.genres?.join(", ") : row?.genres || "", width:"250px" },
        { name: "Age Rating", selector: row => row?.ageRating, width:"150px" },
        { name: "Views", selector: row => row?.viewsCount || 0 },
        { name: "Likes", selector: row => row?.likesCount || 0 },
        { name: "Dislikes", selector: row => row?.dislikesCount || 0, width:"120px" },
        // Is published
        {
            name: "Published",
            width: "120px",
            cell: row => (
                <label className="switch">
                    <input type="checkbox" checked={row?.isPublished} onChange={() => handleTogglePublished(row)} />
                    <span className="slider round"></span>
                </label>
            ),
        },  
        // Is featured   
        {
            name: "Featured",
            width: "120px",
            cell: row => (
                <label className="switch">
                    <input type="checkbox" checked={row?.isFeatured} onChange={() => handleToggleFeatured(row)} />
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
        title: editFormValues?.title || "",
        description: editFormValues?.description || "",
        duration: editFormValues?.duration || "",
        category: editFormValues?.category || "",
        genres: editFormValues?.genres || [],
        language: editFormValues?.language || "",
        ageRating: editFormValues?.ageRating || "",
        cast: editFormValues?.cast || "",
        director: editFormValues?.director || "",
        writers: editFormValues?.writers || ""
    };

    // Validation schema
    const validationSchema = Yup.object({
        // Title
        title: Yup.string()
        .min(3, "Title must be at least 3 characters long")
        .max(50, "Title must not be longer than 50 characters")
        .required("Title is required"),

        // Genres
        genres: Yup.array()
        .min(1, "Genre is required")
        .max(5, "You can’t select more than 5 genres")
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
                    title={`🎥 Videos`}
                    columns={columns}
                    docs={videos.docs}
                    totalDocs={videos.totalDocs}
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
            modalTitle={ formType === "create" ? "Add Video" : "Edit Video" }>
                {/* Form */}
                <FormBS initialValues={initialValues} validationSchema={validationSchema} handlerFunction={handleSubmit}>
                    {/* Title */}
                    <div className="form-group mb-2">
                        <label htmlFor="title"> Title </label>
                        <Input type="text" name="title" className={`form-control`} placeholder="Enter Title" />
                    </div>

                    {/* Description */}
                    <div className="form-group mb-2">
                        <label htmlFor="description"> Description </label>
                        <Input type="textarea" name="description" className={`form-control`} placeholder="Enter Description" />
                    </div>    

                    {/* Duration */}
                    <div className="form-group mb-2">
                        <label htmlFor="duration"> Duration </label>
                        <Input type="text" name="duration" className={`form-control`} placeholder="Enter Duration" />
                    </div>

                    {/* Category */}
                    <div className="form-group mb-2">
                        <label htmlFor="category"> Category </label>
                        <Input type="select" name="category" className={`form-control`}>
                            <option value="" disabled> Select </option>
                            {categories.map(category => (
                                <option value={category._id} key={category._id}> { category.name } </option>
                            ))}
                        </Input>
                    </div>

                    {/* Genre */}
                    <div className="form-group mb-2">
                        <label htmlFor="genres"> Genres </label>
                        <Input type="checkbox" name="genres" options={genres.map(genre => genre.name)} />
                    </div>

                    {/* Language */}
                    <div className="form-group mb-2">
                        <label htmlFor="language"> Language </label>
                        <Input type="text" name="language" className={`form-control`} placeholder="Enter Language" />
                    </div>
                    
                    {/* Age Rating */}
                    <div className="form-group mb-2">
                        <label htmlFor="ageRating"> Age Rating </label>
                        <Input type="select" name="ageRating" className={`form-control`}>
                            <option value=""> Select </option>
                            {ageRatings.map(ageRating => (
                                <option value={ageRating} key={ageRating}> { ageRating } </option>
                            ))}
                        </Input>
                    </div>

                    {/* Cast */}
                    <div className="form-group mb-2">
                        <label htmlFor="cast"> Cast </label>
                        <Input type="text" name="cast" className={`form-control`} placeholder="Enter Cast (Actor:01, Actor:02)" />
                    </div>   

                    {/* Director */}
                    <div className="form-group mb-2">
                        <label htmlFor="director"> Director </label>
                        <Input type="text" name="director" className={`form-control`} placeholder="Enter Director" />
                    </div>  

                    {/* Writers */}
                    <div className="form-group mb-2">
                        <label htmlFor="writers"> Writers </label>
                        <Input type="text" name="writers" className={`form-control`} placeholder="Enter Writers (Writer:01, Writer:02)" />
                    </div> 

                    {/* Video URL */}
                    <div className="form-group mb-2 d-none">
                        <label htmlFor="url"> Upload Video </label>
                        <Input ref={fileInputRef} type="file" name="video" className="form-control" accept="video/* video*" required={formType === "create"} />
                    </div>

                    {/* Upload Video Button */}
                    {formType === "create" && (
                    <div className="form-group mt-3 mb-3 d-flex">
                        <ButtonSecondary type="button" disabled={uploadingStatus !== "none"}
                        onClick={ () => fileInputRef.current.click() }>
                           <FaCloudUploadAlt size={25} /> Upload Video
                        </ButtonSecondary>
                    </div>                         
                    )}

                    {uploadingStatus === "preparing" && (
                    <div>
                        <label htmlFor=""> Preparing your upload... </label>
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

export default Videos;