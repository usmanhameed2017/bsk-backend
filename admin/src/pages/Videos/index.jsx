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
import { cloudflare } from "../../service/cloudflare";
import { useMetadata } from "../../context/metadata";
import * as tus from "tus-js-client";

function Videos() 
{    
    // Context
    const { savingChanges } = useAuth();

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
    const [preparingUrl, setPreparingUrl] = useState(false);
    const [isUploading, setUploading] = useState(null);
    const [progress, setProgress] = useState(0);

    // Context
    const { categories, genres } = useMetadata();

    // Create reference
    const fileInputRef = useRef(null); 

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
                // Validate file
                const file = fileInputRef.current?.files[0];
                if (!file) throw new Error("No file selected");

                // Get url
                setPreparingUrl(true);
                const response = await api.post({ url: "/cloudflare/video/generate-upload-url", payload:{ fileSize:file.size, fileName:file.name }, enableSuccessMessage:false });
                const { uploadURL, uid } = response.data;
                if(!uploadURL) throw new Error("Failed to get Cloudflare upload URL");                

                // Start new upload
                const upload = new tus.Upload(file, {
                    endpoint: uploadURL,
                    chunkSize: 5 * 1024 * 1024,
                    retryDelays: [0, 3000, 5000, 10000, 20000],
                    metadata: {
                        filename: file.name,
                        filetype: file.type,
                    },
                    uploadSize: file.size,                  
                    onProgress: (uploaded, total) => {
                        setPreparingUrl(false);
                        setUploading(true);
                        setProgress(Math.round((uploaded / total) * 100));
                    },
                    onError: () => setUploading(null),                    
                    onSuccess: () => setUploading(false),
                });

                // Start upload
                upload.start();         

                // Prepare video object
                const video = { url: `https://iframe.videodelivery.net/${uid}`, uid, thumbnailUrl:"" };
                delete payload._id;
                await api.post({ url: "/video", payload: { ...payload, video } });
                action.resetForm();
            } 
            else 
            {
                await api.patch({ url: `/video/${payload._id}`, payload });
            }
            // setReload(prev => !prev);
            // setShowModal(false);
        } 
        catch (error) 
        {
            console.error(error);
            showError(error.message || "Upload failed");
        } 
    }, [formType]);
    
    // // Add & Edit
    // const handleSubmit = useCallback(async (payload, action) => {
    //     setUploading(true);
    //     try
    //     {
    //         if(formType === "create")
    //         {
    //             // Get upload url
    //             const { uploadURL, uid } = await cloudflare.getVideoDirectUploadURL();                                   

    //             // Upload to cloudflare stream
    //             const { status } = await cloudflare.uploadVideo(payload.url, uploadURL, (percent) => setProgress(percent));
    //             if(status > 399) return showError("Failed to upload video to cloudflare. Please try again!");
    //             setUploading(false);

    //             // Video data
    //             const video = { url:`https://iframe.videodelivery.net/${uid}`, uid:uid, thumbnailUrl:"" };
                          
    //             delete payload?._id;
    //             await api.post({ url:"/video", payload: { ...payload, video } });
    //             action.resetForm(); 
    //         }
    //         else
    //         {
    //             await api.patch({ url:`/video/${payload?._id}`, payload });
    //         }
    //         setReload(prev => !prev);
    //         setProgress(null);
    //         setShowModal(false);
    //     }
    //     catch(error)
    //     {
    //         console.log(error.message);
    //         setUploading(null);
    //     } 
    // },[formType]);  
    
    // Delete
    const drop = useCallback(async (id) => {
        sweetAlert.confirm({ fn:async () => {
            try 
            {
                await api.delete({ url: `/video/${id}` });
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
        { name: "#SR", cell: (row, index) => videos?.pagingCounter + index, sortable: true, width:"100px" },
        { name: "Title", selector: row => row?.title, sortable:true, width:"250px" },
        { name: "Duration", selector: row => row?.duration, width:"150px" },
        { name: "Category", selector: row => row?.category, width:"150px" },
        { name: "Genres", selector: row => Array.isArray(row?.genres) ? row?.genres?.join(", ") : row?.genres || "", width:"250px" },
        { name: "Age Rating", selector: row => row?.ageRating, width:"150px" },
        { name: "Views", selector: row => row?.viewsCount || 0 },
        { name: "Likes", selector: row => row?.likesCount || 0 },
        { name: "Dislikes", selector: row => row?.dislikesCount || 0 },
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
        .max(30, "Title must not be longer than 30 characters")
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
                    setCurrentPage={setCurrentPage} />                         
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
                        <label htmlFor="genres"> Genre </label>
                        <Input type="select" name="genres" className={`form-control`} multiple>
                            <option value="" disabled> Select </option>
                            {genres.map(genre => (
                                <option value={genre?.name} key={genre?.name}> { genre?.name } </option>
                            ))}
                        </Input>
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
                        <Input ref={fileInputRef} type="file" name="url" className="form-control" required={formType === "create"} />
                    </div>

                    {/* Upload Video Button */}
                    <div className="form-group mt-3 mb-3 d-flex">
                        <ButtonSecondary type="button" disabled={isUploading === true || savingChanges === true}
                        onClick={ () => fileInputRef.current.click() }>
                           <FaCloudUploadAlt /> Upload Video
                        </ButtonSecondary>
                    </div>     

                    {preparingUrl && (
                    <div>
                        <label htmlFor=""> Preparing your upload... </label>
                    </div>                          
                    )}

                    {/* Progress Bar */}
                    <UploadProgress isUploading={isUploading} setUploading={setUploading} progress={progress} />                                                                

                    {/* Buttons */}
                    <div className="form-group mt-3 d-flex align-items-center gap-2">
                        <ButtonSecondary type="submit" disabled={isUploading === true || savingChanges === true}> Save Changes </ButtonSecondary>
                        <ButtonSecondary type="button" onClick={ handleCloseModal }> Cancel </ButtonSecondary>
                    </div>
                </FormBS>
            </ModalBS>
        </>
    );
}

export default Videos;