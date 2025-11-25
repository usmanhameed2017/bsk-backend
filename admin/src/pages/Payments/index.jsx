import ReactDataTable from "../../components/DataTable";
import { Row, Col } from 'react-bootstrap';
import { useEffect, useState } from "react";
import api from "../../service/axios";

function Payments() 
{    
    // States
    const [payments, setPayments] = useState({ docs:[] });
    const [search, setSearch] = useState("");
    const [debouncedSearch, setDebouncedSearch] = useState("");
    const [currentPage, setCurrentPage] = useState(1);
    const [limit, setLimit] = useState(10);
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

    // Fetch payments
    useEffect(() => {
        api.get({ url:`/payment?page=${currentPage}&limit=${limit}&search=${debouncedSearch}` })
        .then((response) => setPayments(response.data))
        .catch(error => {
            setPayments({ docs:[] });
            console.log(error.message);
        })
        .finally(() => setTableLoader(false));
    },[currentPage, limit, debouncedSearch]);     
      
    // Columns
    const columns = [
        { name: "SR.NO", cell: (row, index) => payments.pagingCounter + index, sortable: true, width:"120px" },
        { name: "Email", selector: row => row.userEmail || "-", width:"350px" },
        { name: "Contact", selector: row => row.userPhone || "-" },
        { name: "Package", selector: row => row.plan },
        { name: "Amount", selector: row => row?.amount || 0 },
        { name: "Gateway", selector: row => row?.gateway },
        { name: "Currency", selector: row => row?.currency }      
    ];

    return (
        <>
            {/* Table */}
            <Row>
                <Col>
                    <ReactDataTable 
                    title={`💵 Payments`}
                    columns={columns}
                    docs={payments.docs}
                    totalDocs={payments.totalDocs}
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

export default Payments;