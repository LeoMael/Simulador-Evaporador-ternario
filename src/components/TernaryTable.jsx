import { Trash2, Plus, RefreshCw } from 'lucide-react';

export default function TernaryTable({ 
    components, 
    onUpdateComponent, 
    onAddComponent, 
    onDeleteComponent, 
    onNormalizeZ,
    pressureAtm
}) {
    const handleChange = (idx, field, val) => {
        let parsedVal = val;
        if (field !== 'Componente') {
            parsedVal = parseFloat(val);
            if (isNaN(parsedVal)) parsedVal = 0;
        }
        onUpdateComponent(idx, field, parsedVal);
    };

    const sumZ = components.reduce((sum, c) => sum + (c.z || 0), 0);
    const isZBalanced = Math.abs(sumZ - 1.0) < 1e-4;

    return (
        <div style={styles.container}>
            <div style={styles.headerRow}>
                <div style={styles.titleCol}>
                    <h3 style={styles.title}>Propiedades de la Mezcla</h3>
                    <div style={styles.subtitleRow}>
                        <span style={styles.subtitle}>
                            Suma de z<sub>F</sub>: <strong style={{ color: isZBalanced ? '#a78bfa' : '#f59e0b' }}>{sumZ.toFixed(4)}</strong>
                        </span>
                        {!isZBalanced && (
                            <button 
                                type="button" 
                                style={styles.normalizeButton} 
                                onClick={onNormalizeZ}
                                title="Ajustar proporciones para sumar 1.0000"
                            >
                                <RefreshCw size={10} style={{ marginRight: '3px' }} /> Normalizar
                            </button>
                        )}
                    </div>
                </div>
                <button type="button" style={styles.addButton} onClick={onAddComponent}>
                    <Plus size={14} style={{ marginRight: '4px' }} /> Agregar
                </button>
            </div>

            <div style={styles.tableWrapper}>
                <table style={styles.table}>
                    <thead>
                        <tr>
                            <th style={styles.th}>Componente</th>
                            <th style={styles.th}>z<sub>F</sub> (Alim.)</th>
                            <th style={styles.th}>P<sup>sat</sup> (mmHg)</th>
                            <th style={styles.th}>Valor m<sub>i</sub></th>
                            <th style={styles.th}>C<sub>p</sub> (Liq.)</th>
                            <th style={styles.th}>&Delta;H<sub>vap</sub></th>
                            <th style={styles.thAction}>Acción</th>
                        </tr>
                    </thead>
                    <tbody>
                        {components.map((comp, idx) => {
                            // m_i = P_sat / P_total (en mmHg)
                            const pTotalmmHg = pressureAtm * 760.0;
                            const mVal = pTotalmmHg > 0 ? comp.P_sat / pTotalmmHg : 0;

                            return (
                                <tr key={idx} style={styles.tr}>
                                    <td style={styles.td}>
                                        <input 
                                            type="text" 
                                            style={styles.input} 
                                            value={comp.Componente} 
                                            onChange={(e) => handleChange(idx, 'Componente', e.target.value)}
                                            id={`comp-name-${idx}`}
                                        />
                                    </td>
                                    <td style={styles.td}>
                                        <input 
                                            type="number" 
                                            step="0.01" 
                                            min="0" 
                                            max="1"
                                            style={styles.inputNumber} 
                                            value={comp.z} 
                                            onChange={(e) => handleChange(idx, 'z', e.target.value)}
                                            id={`comp-z-${idx}`}
                                        />
                                    </td>
                                    <td style={styles.td}>
                                        <input 
                                            type="number" 
                                            step="10" 
                                            min="0"
                                            style={styles.inputNumber} 
                                            value={comp.P_sat} 
                                            onChange={(e) => handleChange(idx, 'P_sat', e.target.value)}
                                            id={`comp-psat-${idx}`}
                                        />
                                    </td>
                                    <td style={{ ...styles.td, color: '#a78bfa', fontWeight: 'bold' }}>
                                        {mVal.toFixed(4)}
                                    </td>
                                    <td style={styles.td}>
                                        <input 
                                            type="number" 
                                            step="1" 
                                            min="0"
                                            style={styles.inputNumber} 
                                            value={comp.Cp} 
                                            onChange={(e) => handleChange(idx, 'Cp', e.target.value)}
                                            id={`comp-cp-${idx}`}
                                        />
                                    </td>
                                    <td style={styles.td}>
                                        <input 
                                            type="number" 
                                            step="50" 
                                            min="0"
                                            style={styles.inputNumber} 
                                            value={comp.dH_vap} 
                                            onChange={(e) => handleChange(idx, 'dH_vap', e.target.value)}
                                            id={`comp-dhvap-${idx}`}
                                        />
                                    </td>
                                    <td style={styles.tdAction}>
                                        <button 
                                            type="button" 
                                            style={styles.deleteButton} 
                                            onClick={() => onDeleteComponent(idx)}
                                            id={`comp-del-${idx}`}
                                            title="Eliminar Componente"
                                        >
                                            <Trash2 size={13} />
                                        </button>
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>
        </div>
    );
}

const styles = {
    container: {
        background: 'rgba(255, 255, 255, 0.01)',
        border: '1px solid rgba(139, 92, 246, 0.08)',
        padding: '16px',
        borderRadius: '12px',
        display: 'flex',
        flexDirection: 'column',
        gap: '12px',
    },
    headerRow: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    titleCol: {
        borderLeft: '3px solid #8b5cf6',
        paddingLeft: '10px',
    },
    title: {
        fontFamily: "'Outfit', sans-serif",
        fontSize: '0.88rem',
        fontWeight: 600,
        textTransform: 'uppercase',
        letterSpacing: '0.5px',
        color: '#f8fafc',
    },
    subtitleRow: {
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
        marginTop: '2px',
    },
    subtitle: {
        fontSize: '0.72rem',
        color: '#94a3b8',
    },
    normalizeButton: {
        display: 'inline-flex',
        alignItems: 'center',
        background: 'rgba(245, 158, 11, 0.1)',
        color: '#f59e0b',
        border: '1px solid rgba(245, 158, 11, 0.25)',
        borderRadius: '4px',
        padding: '1px 6px',
        fontSize: '0.65rem',
        cursor: 'pointer',
        transition: '0.2s ease',
    },
    addButton: {
        display: 'inline-flex',
        alignItems: 'center',
        background: 'rgba(139, 92, 246, 0.08)',
        color: '#a78bfa',
        border: '1px solid rgba(139, 92, 246, 0.2)',
        borderRadius: '6px',
        padding: '5px 10px',
        fontSize: '0.72rem',
        fontWeight: 600,
        cursor: 'pointer',
        transition: '0.2s ease',
    },
    tableWrapper: {
        overflowX: 'auto',
        border: '1px solid rgba(255, 255, 255, 0.05)',
        borderRadius: '6px',
    },
    table: {
        width: '100%',
        borderCollapse: 'collapse',
        fontSize: '0.78rem',
        textAlign: 'left',
    },
    th: {
        padding: '8px 10px',
        background: 'rgba(0, 0, 0, 0.35)',
        color: '#94a3b8',
        fontWeight: 600,
        textTransform: 'uppercase',
        fontSize: '0.62rem',
        letterSpacing: '0.5px',
        borderBottom: '1px solid rgba(255, 255, 255, 0.05)',
    },
    thAction: {
        padding: '8px 10px',
        background: 'rgba(0, 0, 0, 0.35)',
        color: '#94a3b8',
        fontWeight: 600,
        textTransform: 'uppercase',
        fontSize: '0.62rem',
        letterSpacing: '0.5px',
        borderBottom: '1px solid rgba(255, 255, 255, 0.05)',
        textAlign: 'center',
    },
    tr: {
        borderBottom: '1px solid rgba(255, 255, 255, 0.05)',
        transition: '0.2s ease',
    },
    td: {
        padding: '4px 8px',
    },
    tdAction: {
        padding: '4px 8px',
        textAlign: 'center',
    },
    input: {
        background: 'transparent',
        border: 'none',
        color: '#f8fafc',
        width: '100%',
        padding: '4px',
        fontFamily: 'inherit',
        fontSize: '0.78rem',
        borderBottom: '1px dashed rgba(255, 255, 255, 0.1)',
        outline: 'none',
    },
    inputNumber: {
        background: 'transparent',
        border: 'none',
        color: '#f8fafc',
        width: '100%',
        padding: '4px',
        fontFamily: 'inherit',
        fontSize: '0.78rem',
        borderBottom: '1px dashed rgba(255, 255, 255, 0.1)',
        outline: 'none',
    },
    deleteButton: {
        background: 'transparent',
        color: '#ef4444',
        border: 'none',
        borderRadius: '4px',
        padding: '4px 6px',
        cursor: 'pointer',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        transition: '0.2s ease',
    },
};
