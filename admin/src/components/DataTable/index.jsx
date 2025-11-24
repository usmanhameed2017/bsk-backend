import DataTable, { createTheme } from "react-data-table-component";
import styles from "./style.module.css";
import { Row, Col } from 'react-bootstrap';
import Animation from "../Animation";
import { useAuth } from "../../context/auth";
import { Activity } from "react";
import Loader from "../Loader";

function ReactDataTable({ title, columns, docs, totalDocs, currentPage, setCurrentPage, search, setSearch, limit, setLimit })  
{
    // Data table theme
    createTheme("bsk-tv", {
        text: { primary: "#e5e7eb", secondary: "#ff3333" },
        background: { default: "#000000" },
        context: { background: "#000000", text: "white" },
        divider: { default: "#000000" },
        action: { button: "#000000", hover: "#000000", disabled: "rgba(255,255,255,0.3)" },
    }, "dark");
 
    // Custom datatable style
    const customStyles = {
        headCells: {
            style: {
                fontSize: "16px",
                fontWeight: "700",
                color: "#ffffff",
                backgroundColor: "#ff3333" // Optional (Can make it a little more dark)
            },
        },        
        cells: {
            style: { paddingTop: "5px", paddingBottom: "5px" }
        },
        rows: {
            style: { backgroundColor: "#000000" },
            stripedStyle: { backgroundColor: "#000000" },
        }
    };

    // Get loader from auth context
    const { loading } = useAuth();

    return (
        <>
            <Animation type="3d">
                {/* Search Field */}
                <Row>
                    <Col xl="2" lg="4" md="6" sm="12" xs="12" className='ms-auto'>
                        <input type="search" placeholder="Search" className="form-control"
                        value={search} onChange={ (e) => setSearch(e.target.value) } />
                    </Col>
                </Row>

                {/* Data Table */}
                <Row className="mt-3">
                    <Col>
                        <div className={styles.dataTableContainer}>
                        {loading ? (
                            <div style={{ display:"flex", alignItems:"center", justifyContent:"center", minHeight:"80vh" }}>
                                <Loader/>
                            </div>
                        )
                        :
                        (
                            <DataTable
                            title={ <div className={styles.tableTitle}> {title}</div> }
                            theme="bsk-tv"
                            customStyles={customStyles}
                            columns={columns}
                            data={docs}
                            pagination
                            paginationServer
                            paginationPerPage={limit}
                            paginationRowsPerPageOptions={[10, 25, 50, 100]}
                            paginationTotalRows={totalDocs}
                            paginationDefaultPage={currentPage}
                            onChangePage={ (page) => setCurrentPage(page) }
                            onChangeRowsPerPage={ (rows) => setLimit(rows) }
                            // progressPending={loading === true} 
                            highlightOnHover
                            striped 
                            persistTableHead />  
                        )}                          
                        </div>
                    </Col>
                </Row>  
            </Animation>
          
        </>
    );
}

export default ReactDataTable;