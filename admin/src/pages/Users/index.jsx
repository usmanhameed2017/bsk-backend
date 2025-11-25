import ReactDataTable from "../../components/DataTable";
import { FaTrash } from "react-icons/fa";
import { Row, Col } from 'react-bootstrap';
import { useCallback, useEffect, useState } from "react";
import sweetAlert from "../../utils/sweetAlert2";
import api from "../../service/axios";
import ButtonSecondary from "../../components/Button/ButtonSecondary";

function Users() 
{    
    // States
    const [users, setUsers] = useState({ docs:[] });
    const [search, setSearch] = useState("");
    const [debouncedSearch, setDebouncedSearch] = useState("");
    const [currentPage, setCurrentPage] = useState(1);
    const [limit, setLimit] = useState(10);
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

    // Fetch users
    useEffect(() => {
        api.get({ url:`/user?page=${currentPage}&limit=${limit}&search=${debouncedSearch}` })
        .then((response) => setUsers(response.data))
        .catch(error => {
            setUsers({ docs:[] });
            console.log(error.message);
        })
        .finally(() => setTableLoader(false));
    },[currentPage, limit, debouncedSearch, reload]);    
    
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
        { name: "Email", selector: row => row.email || "-", width:"350px" },
        { name: "Contact", selector: row => row.contact || "-" },
        { name: "Profiles", selector: row => row?.totalProfiles || 0, width:"100px" },
        { name: "Subscription Plan", selector: row => row?.subscription?.plan || 0 },
        { name: "Subscription Status", selector: row => row?.subscription?.status || 0 },
        { 
            name: "Operations",
            width:"180px",
            cell: row =>  ( 
                <div style={{ display:"flex", gap:"8px" }}>
                    <ButtonSecondary onClick={() => drop(row?._id)}> <FaTrash /> Delete </ButtonSecondary>
                </div>
            )
        }        
    ]; 

    return (
        <>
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
                    currentPage={currentPage}
                    setCurrentPage={setCurrentPage}
                    loader={tableLoader} />                         
                </Col>
            </Row>               
        </>
    );
}

export default Users;