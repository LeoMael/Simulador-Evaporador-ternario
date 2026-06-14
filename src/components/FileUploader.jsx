import { useRef, useState } from 'react';
import * as XLSX from 'xlsx';
import { Upload } from 'lucide-react';

export default function FileUploader({ onDataLoaded }) {
    const fileInputRef = useRef(null);
    const [isDragOver, setIsDragOver] = useState(false);

    const handleZoneClick = () => {
        fileInputRef.current.click();
    };

    const handleFileSelect = (e) => {
        if (e.target.files.length > 0) {
            parseFile(e.target.files[0]);
        }
    };

    const handleDragOver = (e) => {
        e.preventDefault();
        setIsDragOver(true);
    };

    const handleDragLeave = () => {
        setIsDragOver(false);
    };

    const handleDrop = (e) => {
        e.preventDefault();
        setIsDragOver(false);
        if (e.dataTransfer.files.length > 0) {
            parseFile(e.dataTransfer.files[0]);
        }
    };

    const parseFile = (file) => {
        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const data = new Uint8Array(e.target.result);
                const workbook = XLSX.read(data, { type: 'array' });
                
                if (workbook.SheetNames.length === 0) {
                    throw new Error("El archivo no tiene hojas de cálculo.");
                }
                
                const firstSheetName = workbook.SheetNames[0];
                const worksheet = workbook.Sheets[firstSheetName];
                const rows = XLSX.utils.sheet_to_json(worksheet);
                
                if (!rows || rows.length === 0) {
                    throw new Error("El archivo de datos está vacío.");
                }
                
                const getVal = (row, possibleKeys, defaultVal = 0) => {
                    for (let key of Object.keys(row)) {
                        const cleanKey = key.trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
                        if (possibleKeys.includes(cleanKey)) {
                            return row[key];
                        }
                    }
                    return defaultVal;
                };

                const newComponents = rows.map(row => {
                    const name = getVal(row, ['componente', 'component', 'name', 'nombre', 'sustancia'], 'Sustancia');
                    const z = parseFloat(getVal(row, ['z', 'z_f', 'fraction', 'fraccion', 'fraccion de alimentacion', 'z (alimentacion)'], 0));
                    const pSat = parseFloat(getVal(row, ['p_sat', 'psat', 'presion_vapor', 'p sat', 'presion de vapor'], 0));
                    const cp = parseFloat(getVal(row, ['cp', 'cp liquido', 'cp_liq', 'cp_liquid', 'capacidad calorifica'], 0));
                    const dH_vap = parseFloat(getVal(row, ['dh_vap', 'dhvap', 'dh_vaporizacion', 'entalpia_vaporizacion', 'calor de vaporizacion'], 0));

                    return {
                        Componente: name.toString(),
                        z: z,
                        P_sat: pSat,
                        Cp: cp,
                        dH_vap: dH_vap
                    };
                });

                const sumZ = newComponents.reduce((sum, comp) => sum + comp.z, 0);
                if (sumZ > 0 && Math.abs(sumZ - 1.0) > 1e-4) {
                    newComponents.forEach(comp => comp.z = comp.z / sumZ);
                }

                onDataLoaded(newComponents, file.name);
            } catch (err) {
                console.error(err);
                alert(`Error al procesar el archivo: ${err.message}`);
            }
        };
        reader.readAsArrayBuffer(file);
    };

    const downloadTemplate = (e) => {
        e.stopPropagation();
        const wb = XLSX.utils.book_new();
        const rows = [
            ["Componente", "z", "P_sat", "Cp", "dH_vap"],
            ["Benceno", 0.50, 1370, 32.0, 7350],
            ["Tolueno", 0.25, 550, 40.0, 8000],
            ["o-Xileno", 0.25, 200, 48.0, 8800]
        ];
        const ws = XLSX.utils.aoa_to_sheet(rows);
        
        ws['!cols'] = [
            { wch: 15 }, // Componente
            { wch: 8 },  // z
            { wch: 12 }, // P_sat
            { wch: 10 }, // Cp
            { wch: 10 }  // dH_vap
        ];

        XLSX.utils.book_append_sheet(wb, ws, "Plantilla Mezcla Ternaria");
        XLSX.writeFile(wb, "plantilla_mezcla_ternaria.xlsx");
    };

    return (
        <div style={styles.container}>
            <div 
                style={{
                    ...styles.uploadZone,
                    ...(isDragOver ? styles.uploadZoneDragOver : {})
                }}
                onClick={handleZoneClick}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                id="file-drop-zone"
            >
                <div style={styles.iconCircle}>
                    <Upload size={14} color="#8b5cf6" />
                </div>
                <div style={styles.textContainer}>
                    <span style={styles.uploadText}>
                        <strong>Carga de datos:</strong> Arrastra aquí o haz clic para importar CSV/Excel
                    </span>
                </div>
                <div style={{ display: 'flex', gap: '6px', flexShrink: 0 }}>
                    <button 
                        type="button" 
                        style={styles.templateButton} 
                        onClick={downloadTemplate}
                        id="btn-download-template"
                        title="Descargar plantilla Excel de ejemplo"
                    >
                        Plantilla
                    </button>
                    <button type="button" style={styles.browseButton}>Cargar</button>
                </div>
                <input 
                    type="file" 
                    ref={fileInputRef}
                    style={{ display: 'none' }}
                    accept=".csv,.xlsx,.xls"
                    onChange={handleFileSelect}
                    id="file-input-field"
                />
            </div>
        </div>
    );
}

const styles = {
    container: {
        background: 'rgba(255, 255, 255, 0.01)',
        border: '1px solid rgba(139, 92, 246, 0.06)',
        padding: '8px 12px',
        borderRadius: '8px',
        display: 'flex',
        alignItems: 'center',
        width: '100%',
    },
    uploadZone: {
        display: 'flex',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        width: '100%',
        cursor: 'pointer',
        gap: '10px',
        transition: '0.2s ease',
    },
    uploadZoneDragOver: {
        background: 'rgba(139, 92, 246, 0.05)',
        borderRadius: '6px',
    },
    iconCircle: {
        width: '28px',
        height: '28px',
        background: 'rgba(139, 92, 246, 0.1)',
        borderRadius: '50%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
    },
    textContainer: {
        display: 'flex',
        flexDirection: 'column',
        flex: 1,
        textAlign: 'left',
    },
    uploadText: {
        fontSize: '0.72rem',
        color: '#d1d5db',
        lineHeight: '1.2',
    },
    templateButton: {
        background: 'rgba(139, 92, 246, 0.08)',
        border: '1px solid rgba(139, 92, 246, 0.2)',
        borderRadius: '4px',
        color: '#a78bfa',
        padding: '4px 10px',
        fontSize: '0.7rem',
        fontWeight: 600,
        cursor: 'pointer',
        transition: '0.2s ease',
        flexShrink: 0,
    },
    browseButton: {
        background: 'rgba(255, 255, 255, 0.06)',
        border: '1px solid rgba(255, 255, 255, 0.1)',
        borderRadius: '4px',
        color: '#f8fafc',
        padding: '4px 10px',
        fontSize: '0.7rem',
        fontWeight: 600,
        cursor: 'pointer',
        transition: '0.2s ease',
        flexShrink: 0,
    }
};
