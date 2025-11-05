import DataTable, { createTheme } from "react-data-table-component";
import styles from "./style.module.css";
import { Row, Col } from 'react-bootstrap';
import Animation from "../Animation";

function ReactDataTable({ title, columns, docs, totalDocs, setCurrentPage, search, setSearch, limit, setLimit })  
{
    // Data table theme
    createTheme("snapfresh", {
        text: { primary: "#e5e7eb", secondary: "#cbd5e1" },
        background: { default: "#004d25" },
        context: { background: "#004d25", text: "white" },
        divider: { default: "#004d25" },
        action: { button: "#17201cff", hover: "#04331bff", disabled: "rgba(255,255,255,0.3)" },
    }, "dark");
 
    // Custom datatable style
    const customStyles = {
        headCells: {
            style: {
                fontSize: "16px",
                fontWeight: "700",
                color: "#ffffff",
                backgroundColor: "#004d25" // Optional (Can make it a little more dark)
            },
        },        
        cells: {
            style: { paddingTop: "5px", paddingBottom: "5px" }
        },
        rows: {
            style: { backgroundColor: "#004d25" },
            stripedStyle: { backgroundColor: "#0d6e1cff" },
        }
    };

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
                            <DataTable
                            title={ <div className={styles.tableTitle}> {title}</div> }
                            theme="snapfresh"
                            customStyles={customStyles}
                            columns={columns}
                            data={docs}
                            pagination
                            paginationServer
                            paginationPerPage={limit}
                            paginationRowsPerPageOptions={[10, 25, 50, 100]}
                            paginationTotalRows={totalDocs}
                            paginationDefaultPage={1}
                            onChangePage={ (page) => setCurrentPage(page) }
                            onChangeRowsPerPage={ (rows) => setLimit(rows) }
                            // progressPending={loading === true} 
                            highlightOnHover
                            striped 
                            persistTableHead />                            
                        </div>
                    </Col>
                </Row>  
            </Animation>
          
        </>
    );
}

export default ReactDataTable;