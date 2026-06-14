import { useState, useMemo } from 'react';
import * as XLSX from 'xlsx';
import { 
    RefreshCw, 
    FileText, 
    FileSpreadsheet, 
    BarChart2, 
    GitCommit, 
    Eye 
} from 'lucide-react';
import ProcessDiagramVertical from './components/ProcessDiagramVertical';
import TernaryTable from './components/TernaryTable';
import MetricsGrid from './components/MetricsGrid';
import FileUploader from './components/FileUploader';
import CompositionChart from './components/CompositionChart';

// Componentes y constantes por defecto para Benceno, Tolueno, o-Xileno (Ejemplo 9.5)
const DEFAULT_COMPONENTS = [
    { Componente: "Benceno", z: 0.50, P_sat: 1370.0, Cp: 32.0, dH_vap: 7350.0, Antoine_A: 6.90565, Antoine_B: 1211.03, Antoine_C: 220.79 },
    { Componente: "Tolueno", z: 0.25, P_sat: 550.0, Cp: 40.0, dH_vap: 8000.0, Antoine_A: 6.95334, Antoine_B: 1343.94, Antoine_C: 219.38 },
    { Componente: "o-Xileno", z: 0.25, P_sat: 200.0, Cp: 48.0, dH_vap: 8800.0, Antoine_A: 6.99891, Antoine_B: 1474.68, Antoine_C: 213.69 }
];

export default function App() {
    const [components, setComponents] = useState(JSON.parse(JSON.stringify(DEFAULT_COMPONENTS)));
    const [temperature, setTemperature] = useState(100.0); // °C
    const [pressure, setPressure] = useState(1.0); // atm
    const [feedFlow, setFeedFlow] = useState(100.0); // moles (Base F=100 moles)

    // Modos y resolvedor
    const [isManualK, setIsManualK] = useState(true);
    const [initialWd, setInitialWd] = useState(3.0); // Guess inicial W/D (como en el libro)
    const tolerance = 1e-7;
    const maxIterations = 100;
    const [activeTab, setActiveTab] = useState('diagram'); // tabs de visualización

    /* ==========================================================================
       RESOLVEDOR DE EQUILIBRIO FLASH TERNARIO (ITERA W/D)
       ========================================================================== */
    const results = useMemo(() => {
        try {
            const pTotalmmHg = pressure * 760.0;

            // 1. Determinar presiones de vapor y constantes de equilibrio m_i (o K_i)
            const mValues = components.map(comp => {
                if (isManualK) {
                    return comp.P_sat / pTotalmmHg;
                } else {
                    // Antoine: log10(Psat) = A - B / (T + C)
                    const denom = temperature + comp.Antoine_C;
                    const safeDenom = Math.abs(denom) < 1e-9 ? 1e-9 : denom;
                    const pSatmmHg = Math.pow(10, comp.Antoine_A - comp.Antoine_B / safeDenom);
                    return pSatmmHg / pTotalmmHg;
                }
            });

            // 2. Límites físicos
            // R_W(0) = sum( z_i * m_i ) - 1  (Si R_W(0) <= 0, es vapor sobrecalentado, V/F = 1)
            // R_W(inf) = sum( z_i / m_i ) - 1 (Si R_W(inf) <= 0, es líquido subenfriado, V/F = 0)
            const r0_val = components.reduce((sum, comp, idx) => sum + comp.z * mValues[idx], 0.0) - 1.0;
            const rInf_val = 1.0 - components.reduce((sum, comp, idx) => sum + comp.z / (mValues[idx] || 1e-15), 0.0);

            let vf_solved = 0.5;
            let wd_solved = 1.0;
            let phaseState = "Equilibrio Líquido-Vapor";
            let iterationsHistory = [];
            let converged = false;

            if (r0_val <= 0) {
                // Completamente vaporizado (D = F, W = 0, V/F = 1)
                vf_solved = 1.0;
                wd_solved = 0.0;
                phaseState = "Vapor Sobrecalentado";
                converged = true;
                iterationsHistory.push({
                    iter: 1,
                    wd: 0.0,
                    r: r0_val + 1.0,
                    rPrime: 0.0,
                    note: "Sobrecalentado (Vaporización Total)"
                });
            } else if (rInf_val >= 0) {
                // Completamente líquido (D = 0, W = F, V/F = 0)
                vf_solved = 0.0;
                wd_solved = 999.9; // Representa infinito en visor
                phaseState = "Líquido Subenfriado";
                converged = true;
                iterationsHistory.push({
                    iter: 1,
                    wd: 999.9,
                    r: rInf_val,
                    rPrime: 0.0,
                    note: "Subenfriado (Líquido Total)"
                });
            } else {
                // Resolver iterando sobre W/D (wr) por Newton-Raphson
                let lower = 0.001;
                let upper = 200.0;
                let wr = initialWd;

                for (let iter = 1; iter <= maxIterations; iter++) {
                    let r = 0.0; // sum(y_i)
                    let rPrime = 0.0; // sum(y_i')

                    for (let c = 0; c < components.length; c++) {
                        const z = components[c].z;
                        const m = mValues[c];
                        const denom = 1.0 + wr / m;
                        const safeDenom = Math.abs(denom) < 1e-15 ? 1e-15 : denom;

                        // y_i = z_i * (W/D + 1) / (1 + W/D / m_i)
                        const y_val = (z * (wr + 1.0)) / safeDenom;
                        r += y_val;

                        // y_i' = z_i * (1 - 1 / m_i) / (1 + W/D / m_i)^2
                        rPrime += (z * (1.0 - 1.0 / m)) / (safeDenom * safeDenom);
                    }

                    const residue = r - 1.0; // Queremos sum(y_i) = 1

                    iterationsHistory.push({
                        iter: iter,
                        wd: wr,
                        r: r, // Suma de y_i
                        rPrime: rPrime,
                        note: `Residuo: ${residue.toExponential(4)}`
                    });

                    if (Math.abs(residue) < tolerance) {
                        wd_solved = wr;
                        vf_solved = 1.0 / (wr + 1.0); // V/F = 1 / (W/D + 1)
                        converged = true;
                        break;
                    }

                    // Paso de Newton
                    let nextWr = wr - residue / (rPrime !== 0 ? rPrime : 1e-15);

                    // Salvaguarda
                    if (nextWr <= lower || nextWr >= upper || isNaN(nextWr)) {
                        nextWr = (lower + upper) / 2.0;
                    }

                    // Acotamiento de bisección según el signo del residuo y la derivada
                    if (rPrime > 0) {
                        if (residue > 0) {
                            upper = wr;
                        } else {
                            lower = wr;
                        }
                    } else {
                        if (residue > 0) {
                            lower = wr;
                        } else {
                            upper = wr;
                        }
                    }

                    wr = nextWr;
                    wd_solved = wr;
                    vf_solved = 1.0 / (wr + 1.0);
                }
            }

            // 3. Fracciones en equilibrio x_i, y_i
            const xValues = [];
            const yValues = [];
            components.forEach((comp, idx) => {
                const z = comp.z;
                const m = mValues[idx];

                let y;
                let x;

                if (vf_solved <= 0) {
                    x = z;
                    y = m * z;
                } else if (vf_solved >= 1) {
                    x = z / m;
                    y = z;
                } else {
                    // y_i = z_i * (W/D + 1) / (1 + (W/D)/m_i)
                    y = (z * (wd_solved + 1)) / (1.0 + wd_solved / m);
                    x = y / m;
                }

                xValues.push(x);
                yValues.push(y);
            });

            // Normalización para consistencia visual
            const sumX = xValues.reduce((s, v) => s + v, 0);
            const sumY = yValues.reduce((s, v) => s + v, 0);
            const normalizedX = xValues.map(v => sumX > 0 ? v / sumX : v);
            const normalizedY = yValues.map(v => sumY > 0 ? v / sumY : v);

            // 4. Balances entálpicos
            const cpAvg = components.reduce((sum, comp) => sum + comp.z * comp.Cp, 0.0);
            const dH_vap_avg = components.reduce((sum, comp, idx) => sum + normalizedY[idx] * comp.dH_vap, 0.0);
            const hVaporTotal = vf_solved * feedFlow * dH_vap_avg;

            return {
                wd: wd_solved,
                vf: vf_solved,
                converged,
                phaseState,
                kValues: mValues, // En este ejercicio m equivale a K
                xValues: normalizedX,
                yValues: normalizedY,
                iterations: iterationsHistory,
                cpAvg,
                dH_vap_avg,
                hVaporTotal
            };

        } catch (err) {
            console.error("Fallo del solucionador flash ternario:", err);
            return null;
        }
    }, [components, temperature, pressure, feedFlow, isManualK, initialWd, tolerance, maxIterations]);

    /* ==========================================================================
       MANEJADORES DE ESTADO
       ========================================================================== */
    const handleUpdateComponent = (idx, field, val) => {
        const next = [...components];
        next[idx][field] = val;
        setComponents(next);
    };

    const handleAddComponent = () => {
        setComponents([
            ...components,
            {
                Componente: `Sustancia ${components.length + 1}`,
                z: 0.0,
                P_sat: 400.0,
                Cp: 40.0,
                dH_vap: 8000.0,
                Antoine_A: 6.9,
                Antoine_B: 1200.0,
                Antoine_C: 220.0
            }
        ]);
    };

    const handleDeleteComponent = (idx) => {
        if (components.length <= 1) {
            alert("Debe haber al menos un componente.");
            return;
        }
        const next = components.filter((_, i) => i !== idx);
        
        // Normalizar fracciones
        const sumZ = next.reduce((sum, c) => sum + c.z, 0);
        if (sumZ > 0) {
            next.forEach(c => c.z = c.z / sumZ);
        }
        setComponents(next);
    };

    const handleNormalizeZ = () => {
        const sumZ = components.reduce((sum, c) => sum + c.z, 0);
        if (sumZ <= 0) return;
        const next = components.map(c => ({
            ...c,
            z: c.z / sumZ
        }));
        setComponents(next);
    };

    const handleReset = () => {
        setComponents(JSON.parse(JSON.stringify(DEFAULT_COMPONENTS)));
        setTemperature(100.0);
        setPressure(1.0);
        setFeedFlow(100.0);
        setIsManualK(true);
        setInitialWd(3.0);
    };

    const handleDataLoaded = (newComps) => {
        setComponents(newComps);
    };

    /* ==========================================================================
       EXPORTADORES (CSV / Excel Premium Formateado)
       ========================================================================== */
    const exportCSV = () => {
        if (!results) return;
        let csvContent = "REPORTE DE SIMULACION: EVAPORADOR FLASH TERNARIO (EJEMPLO 9.5)\n\n";
        csvContent += "PARAMETROS DE ENTRADA,VALOR,UNIDAD\n";
        csvContent += `Temperatura de la Camara (T),${temperature.toFixed(2)},°C\n`;
        csvContent += `Presion de la Camara (P),${pressure.toFixed(2)},atm\n`;
        csvContent += `Flujo de Alimentacion (F),${feedFlow.toFixed(2)},moles\n`;
        csvContent += `Modo de Calculo de m,${isManualK ? "Manual" : "Automatico (Antoine)"},\n`;
        csvContent += `Estado Fisico del Sistema,${results.phaseState},\n\n`;
        
        csvContent += "RESULTADOS GLOBALES,VALOR,UNIDAD\n";
        csvContent += `Relacion Liquido/Vapor (W/D),${results.wd.toFixed(4)},-\n`;
        csvContent += `Fraccion Vaporizada (V/F),${results.vf.toFixed(6)},mol vapor / mol alim\n`;
        csvContent += `Vapor Destilado (D),${(results.vf * feedFlow).toFixed(2)},moles\n`;
        csvContent += `Liquido Residual (W),${((1 - results.vf) * feedFlow).toFixed(2)},moles\n`;
        csvContent += `Cp Promedio Alimentacion,${results.cpAvg.toFixed(2)},cal/mol·°C\n`;
        csvContent += `Calor de Vaporizacion Promedio,${results.dH_vap_avg.toFixed(2)},cal/mol\n`;
        csvContent += `Carga Termica de Evaporacion,${((results.vf * feedFlow * results.dH_vap_avg) / 1000.0).toFixed(4)},kcal\n\n`;
        
        csvContent += "RESULTADOS DETALLADOS POR COMPONENTE\n";
        csvContent += "Componente,z_F (Alimentacion),Flujo Alim (moles),P_sat (mmHg),Constante m,x_W (Liquido),y_D (Vapor),Flujo Liquido W_i (moles),Flujo Vapor D_i (moles),Cp (cal/mol.C),dH_vap (cal/mol),Antoine A,Antoine B,Antoine C\n";
        
        components.forEach((c, idx) => {
            const z = c.z;
            const m = results.kValues[idx];
            const x = results.xValues[idx];
            const y = results.yValues[idx];
            const feedCompFlow = z * feedFlow;
            const liqFlow = x * (1 - results.vf) * feedFlow;
            const vapFlow = y * results.vf * feedFlow;
            csvContent += `${c.Componente},${z.toFixed(6)},${feedCompFlow.toFixed(4)},${c.P_sat.toFixed(2)},${m.toFixed(6)},${x.toFixed(6)},${y.toFixed(6)},${liqFlow.toFixed(4)},${vapFlow.toFixed(4)},${c.Cp.toFixed(2)},${c.dH_vap.toFixed(2)},${c.Antoine_A.toFixed(5)},${c.Antoine_B.toFixed(2)},${c.Antoine_C.toFixed(2)}\n`;
        });
        
        const sumZ = components.reduce((s, c) => s + c.z, 0);
        const sumX = results.xValues.reduce((s, v) => s + v, 0);
        const sumY = results.yValues.reduce((s, v) => s + v, 0);
        const sumLiq = (1 - results.vf) * feedFlow;
        const sumVap = results.vf * feedFlow;
        csvContent += `SUMA / TOTAL,${sumZ.toFixed(4)},${feedFlow.toFixed(2)},,,${sumX.toFixed(4)},${sumY.toFixed(4)},${sumLiq.toFixed(2)},${sumVap.toFixed(2)},,,,,\n`;
        
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement("a");
        link.href = URL.createObjectURL(blob);
        link.download = "reporte_flash_ternario.csv";
        link.click();
    };

    const exportExcel = () => {
        if (!results) return;
        const wb = XLSX.utils.book_new();

        const makeCell = (val, type = 's', format = '') => {
            const cell = { v: val, t: type };
            if (format) cell.z = format;
            return cell;
        };

        // Hoja 1: Resumen de Simulación
        const globalRows = [
            [makeCell("SIMULACIÓN DE EVAPORACIÓN INSTANTÁNEA TERNARIA (EJEMPLO 9.5)"), makeCell(""), makeCell("")],
            [makeCell("=================================================="), makeCell(""), makeCell("")],
            [],
            [makeCell("PARÁMETRO DE ENTRADA"), makeCell("VALOR"), makeCell("UNIDAD")],
            [makeCell("Temperatura de la Cámara (T)"), makeCell(temperature, 'n', '#,##0.0'), makeCell("°C")],
            [makeCell("Presión de la Cámara (P)"), makeCell(pressure, 'n', '#,##0.00'), makeCell("atm")],
            [makeCell("Flujo de Alimentación (F)"), makeCell(feedFlow, 'n', '#,##0.0'), makeCell("moles")],
            [makeCell("Modo de Cálculo de m_i"), makeCell(isManualK ? "Manual (Libro)" : "Automático (Antoine)"), makeCell("-")],
            [],
            [makeCell("VARIABLE DE SALIDA CALCULADA"), makeCell("VALOR"), makeCell("UNIDAD")],
            [makeCell("Relación Líquido/Vapor (W/D)"), makeCell(results.wd, 'n', '#,##0.000'), makeCell("-")],
            [makeCell("Fracción Vaporizada (V/F)"), makeCell(results.vf, 'n', '0.0000'), makeCell("mol vapor/mol feed")],
            [makeCell("Vapor Destilado (D)"), makeCell(results.vf * feedFlow, 'n', '#,##0.0'), makeCell("moles")],
            [makeCell("Líquido Residual (W)"), makeCell((1.0 - results.vf) * feedFlow, 'n', '#,##0.0'), makeCell("moles")],
            [makeCell("Carga Térmica Estimada (Q)"), makeCell((results.vf * feedFlow * results.dH_vap_avg) / 1000.0, 'n', '#,##0.00'), makeCell("kcal")],
            [makeCell("Estado de Operación del Sistema"), makeCell(results.phaseState), makeCell("-")],
            [makeCell("=================================================="), makeCell(""), makeCell("")]
        ];

        const wsGlobal = XLSX.utils.aoa_to_sheet(globalRows);
        wsGlobal['!merges'] = [
            { s: { r: 0, c: 0 }, e: { r: 0, c: 2 } },
            { s: { r: 1, c: 0 }, e: { r: 1, c: 2 } }
        ];
        wsGlobal['!cols'] = [
            { wch: 35 }, { wch: 25 }, { wch: 20 }
        ];
        XLSX.utils.book_append_sheet(wb, wsGlobal, "Resumen Proceso");

        // Hoja 2: Resultados por Componente
        const compRows = [
            [makeCell("EQUILIBRIO DE FASES TERNARIO - DETALLE DE COMPONENTES"), makeCell(""), makeCell(""), makeCell(""), makeCell(""), makeCell(""), makeCell(""), makeCell(""), makeCell(""), makeCell(""), makeCell(""), makeCell(""), makeCell("")],
            [makeCell("========================================================================================================================="), makeCell(""), makeCell(""), makeCell(""), makeCell(""), makeCell(""), makeCell(""), makeCell(""), makeCell(""), makeCell(""), makeCell(""), makeCell(""), makeCell("")],
            [],
            [
                makeCell("Componente"), 
                makeCell("Fracción Alim z_F"), 
                makeCell("Flujo Alim (moles)"), 
                makeCell("P_sat (mmHg)"), 
                makeCell("Constante m_i"), 
                makeCell("Fracción Líquida x_W"), 
                makeCell("Fracción Vapor y_D"), 
                makeCell("Flujo Líquido (moles)"), 
                makeCell("Flujo Vapor (moles)"),
                makeCell("Cp Líquido (cal/mol·°C)"),
                makeCell("dH_vap (cal/mol)"),
                makeCell("Antoine A"),
                makeCell("Antoine B"),
                makeCell("Antoine C")
            ]
        ];

        components.forEach((c, idx) => {
            const z = c.z;
            const m = results.kValues[idx];
            const x = results.xValues[idx];
            const y = results.yValues[idx];
            compRows.push([
                makeCell(c.Componente),
                makeCell(z, 'n', '0.0000'),
                makeCell(z * feedFlow, 'n', '#,##0.0'),
                makeCell(c.P_sat, 'n', '#,##0.0'),
                makeCell(m, 'n', '0.0000'),
                makeCell(x, 'n', '0.0000'),
                makeCell(y, 'n', '0.0000'),
                makeCell(x * (1 - results.vf) * feedFlow, 'n', '#,##0.0'),
                makeCell(y * results.vf * feedFlow, 'n', '#,##0.0'),
                makeCell(c.Cp, 'n', '#,##0.0'),
                makeCell(c.dH_vap, 'n', '#,##0.0'),
                makeCell(c.Antoine_A, 'n', '0.00000'),
                makeCell(c.Antoine_B, 'n', '#,##0.00'),
                makeCell(c.Antoine_C, 'n', '#,##0.00')
            ]);
        });

        const sumZ = components.reduce((s, c) => s + c.z, 0);
        const sumX = results.xValues.reduce((s, v) => s + v, 0);
        const sumY = results.yValues.reduce((s, v) => s + v, 0);
        const sumLiq = (1 - results.vf) * feedFlow;
        const sumVap = results.vf * feedFlow;

        compRows.push([
            makeCell("SUMA / TOTAL"),
            makeCell(sumZ, 'n', '0.0000'),
            makeCell(feedFlow, 'n', '#,##0.0'),
            makeCell(""),
            makeCell(""),
            makeCell(sumX, 'n', '0.0000'),
            makeCell(sumY, 'n', '0.0000'),
            makeCell(sumLiq, 'n', '#,##0.0'),
            makeCell(sumVap, 'n', '#,##0.0'),
            makeCell(""),
            makeCell(""),
            makeCell(""),
            makeCell(""),
            makeCell("")
        ]);

        const wsComps = XLSX.utils.aoa_to_sheet(compRows);
        wsComps['!merges'] = [
            { s: { r: 0, c: 0 }, e: { r: 0, c: 13 } },
            { s: { r: 1, c: 0 }, e: { r: 1, c: 13 } }
        ];
        wsComps['!cols'] = [
            { wch: 16 }, { wch: 18 }, { wch: 22 }, { wch: 15 }, { wch: 14 },
            { wch: 20 }, { wch: 20 }, { wch: 22 }, { wch: 22 }, { wch: 22 },
            { wch: 18 }, { wch: 12 }, { wch: 12 }, { wch: 12 }
        ];
        XLSX.utils.book_append_sheet(wb, wsComps, "Componentes");

        XLSX.writeFile(wb, "simulacion_flash_ternario.xlsx");
    };

    return (
        <div className="app-container">
            {/* Header */}
            <header className="app-header">
                <div className="logo-container">
                    <div className="logo-icon"></div>
                    <div className="logo-text">
                        <h1>Simulador de Separación Flash Ternario</h1>
                        <span className="sub-title">Cálculo de Equilibrio Benceno / Tolueno / o-Xileno (Ejemplo 9.5)</span>
                    </div>
                </div>
                <div className="header-actions">
                    <span className="badge badge-success">Módulo Activo</span>
                </div>
            </header>

            {/* Main Layout Grid */}
            <main className="app-main">
                {/* COLUMNA IZQUIERDA: CONTROLES & TABLA */}
                <section className="panel panel-input" style={{ flex: 1 }}>
                    <div className="panel-header">
                        <div>
                            <h2>Condiciones de Entrada</h2>
                            <p className="panel-subtitle">Ajuste de variables y propiedades físicas</p>
                        </div>
                    </div>

                    {/* Sliders de operación */}
                    <div className="section-group">
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <h3>Variables de Operación</h3>
                            
                            {/* Toggle Antoine vs Manual */}
                            <div className="toggle-container" id="k-mode-selector">
                                <button 
                                    type="button" 
                                    className={`toggle-btn ${isManualK ? 'active' : ''}`}
                                    onClick={() => setIsManualK(true)}
                                    id="btn-k-manual"
                                >
                                    P_sat Manual
                                </button>
                                <button 
                                    type="button" 
                                    className={`toggle-btn ${!isManualK ? 'active' : ''}`}
                                    onClick={() => setIsManualK(false)}
                                    id="btn-k-antoine"
                                >
                                    Antoine (Auto)
                                </button>
                            </div>
                        </div>

                        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', marginTop: '6px' }}>
                            {/* Temperatura Slider */}
                            <div className="input-field">
                                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', color: '#94a3b8' }}>
                                    <label htmlFor="temp-slider">Temperatura del Evaporador (T):</label>
                                    <strong style={{ color: '#a78bfa' }}>{temperature.toFixed(1)} °C</strong>
                                </div>
                                <input 
                                    type="range" 
                                    id="temp-slider"
                                    min="50" 
                                    max="150" 
                                    step="0.5"
                                    value={temperature}
                                    onChange={(e) => setTemperature(parseFloat(e.target.value))}
                                    className="slider"
                                />
                            </div>

                            {/* Presión Slider */}
                            <div className="input-field">
                                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', color: '#94a3b8' }}>
                                    <label htmlFor="pres-slider">Presión Total del Sistema (P):</label>
                                    <strong style={{ color: '#ec4899' }}>{pressure.toFixed(2)} atm</strong>
                                </div>
                                <input 
                                    type="range" 
                                    id="pres-slider"
                                    min="0.5" 
                                    max="3.0" 
                                    step="0.05"
                                    value={pressure}
                                    onChange={(e) => setPressure(parseFloat(e.target.value))}
                                    className="slider"
                                />
                            </div>

                            {/* Alimentación Slider */}
                            <div className="input-field">
                                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', color: '#94a3b8' }}>
                                    <label htmlFor="feed-slider">Base de Alimentación Molar (F):</label>
                                    <strong style={{ color: '#fbbf24' }}>{feedFlow.toFixed(0)} moles</strong>
                                </div>
                                <input 
                                    type="range" 
                                    id="feed-slider"
                                    min="10" 
                                    max="500" 
                                    step="10"
                                    value={feedFlow}
                                    onChange={(e) => setFeedFlow(parseFloat(e.target.value))}
                                    className="slider"
                                />
                            </div>
                        </div>
                    </div>

                    {/* File Uploader */}
                    <FileUploader onDataLoaded={handleDataLoaded} />

                    {/* Component Table */}
                    <TernaryTable 
                        components={components}
                        onUpdateComponent={handleUpdateComponent}
                        onAddComponent={handleAddComponent}
                        onDeleteComponent={handleDeleteComponent}
                        onNormalizeZ={handleNormalizeZ}
                        pressureAtm={pressure}
                    />

                    {/* Reset Button */}
                    <div className="action-buttons" style={{ marginTop: 'auto' }}>
                        <button type="button" className="btn btn-outline" onClick={handleReset} style={{ flex: 1 }} id="btn-restore-values">
                            <RefreshCw size={14} style={{ marginRight: '8px' }} /> Restaurar Mezcla Ejemplo 9.5
                        </button>
                    </div>
                </section>

                {/* COLUMNA DERECHA: PESTAÑAS Y RESULTADOS DETALLADOS */}
                <section className="panel panel-results" style={{ flex: 1.25 }}>
                    <div className="panel-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%', flexWrap: 'wrap', gap: '10px' }}>
                        <div>
                            <h2>Resultados del Fraccionamiento</h2>
                            <p className="panel-subtitle">Visualización física y balance de materia molecular</p>
                        </div>
                        {results && (
                            <div style={{ display: 'flex', gap: '8px' }}>
                                <button 
                                    type="button" 
                                    className="btn btn-primary btn-xs" 
                                    onClick={exportExcel} 
                                    style={{ padding: '6px 12px', fontSize: '0.72rem', display: 'flex', alignItems: 'center', gap: '6px' }}
                                    id="header-btn-export-excel"
                                >
                                    <FileSpreadsheet size={13} /> Exportar Excel
                                </button>
                                <button 
                                    type="button" 
                                    className="btn btn-outline btn-xs" 
                                    onClick={exportCSV} 
                                    style={{ padding: '6px 12px', fontSize: '0.72rem', display: 'flex', alignItems: 'center', gap: '6px' }}
                                    id="header-btn-export-csv"
                                >
                                    <FileText size={13} /> Exportar CSV
                                </button>
                            </div>
                        )}
                    </div>

                    {results && (
                        <>
                            {/* PESTAÑAS DE VISUALIZACIÓN */}
                            <div className="tabs-header">
                                <button 
                                    type="button" 
                                    className={`tab-button ${activeTab === 'diagram' ? 'active' : ''}`}
                                    onClick={() => setActiveTab('diagram')}
                                >
                                    <Eye size={14} /> Cámara Flash SVG
                                </button>
                                <button 
                                    type="button" 
                                    className={`tab-button ${activeTab === 'chart' ? 'active' : ''}`}
                                    onClick={() => setActiveTab('chart')}
                                >
                                    <BarChart2 size={14} /> Distribución Molar
                                </button>
                                <button 
                                    type="button" 
                                    className={`tab-button ${activeTab === 'history' ? 'active' : ''}`}
                                    onClick={() => setActiveTab('history')}
                                >
                                    <GitCommit size={14} /> Iteraciones del Solver
                                </button>
                            </div>

                            {/* CONTENIDOS DE PESTAÑAS */}
                            <div className="tab-content">
                                {activeTab === 'diagram' && (
                                    <ProcessDiagramVertical 
                                        vf={results.vf}
                                        T_flash={temperature}
                                        pressure={pressure}
                                        feed={feedFlow}
                                        components={components}
                                        xValues={results.xValues}
                                        yValues={results.yValues}
                                    />
                                )}

                                {activeTab === 'chart' && (
                                    <CompositionChart 
                                        components={components}
                                        xValues={results.xValues}
                                        yValues={results.yValues}
                                    />
                                )}

                                {activeTab === 'history' && (
                                    <div className="results-table-section" style={{ padding: '14px', gap: '8px', background: 'rgba(0,0,0,0.2)' }}>
                                        <h3 style={{ fontSize: '0.82rem', color: '#ec4899' }}>Historial de Convergencia W/D</h3>
                                        <p style={{ fontSize: '0.72rem', color: '#94a3b8' }}>
                                            Simulación numérica para la relación Líquido/Vapor (W/D) hasta lograr que la suma de fracciones del vapor sumen 1.0.
                                        </p>
                                        <div className="table-container">
                                            <table className="data-table" style={{ fontSize: '0.74rem' }}>
                                                <thead>
                                                    <tr>
                                                        <th style={{ padding: '6px' }}>Iteración</th>
                                                        <th style={{ padding: '6px' }}>Relación W/D Estimada</th>
                                                        <th style={{ padding: '6px' }}>Fracción V/F Equivalente</th>
                                                        <th style={{ padding: '6px' }}>Suma de y_D</th>
                                                        <th style={{ padding: '6px' }}>Derivada R'(W/D)</th>
                                                        <th style={{ padding: '6px' }}>Detalle</th>
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {results.iterations.map((step, idx) => (
                                                        <tr key={idx}>
                                                            <td style={{ padding: '6px' }}>{step.iter}</td>
                                                            <td style={{ padding: '6px', fontWeight: 'bold', color: '#f59e0b' }}>{step.wd.toFixed(5)}</td>
                                                            <td style={{ padding: '6px' }}>{(1.0 / (step.wd + 1.0)).toFixed(5)}</td>
                                                            <td style={{ padding: '6px', color: Math.abs(step.r - 1.0) < tolerance ? '#a78bfa' : '#ec4899', fontWeight: 'bold' }}>
                                                                {step.r.toFixed(5)}
                                                            </td>
                                                            <td style={{ padding: '6px' }}>{step.rPrime.toFixed(4)}</td>
                                                            <td style={{ padding: '6px', color: '#64748b' }}>{step.note}</td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </table>
                                        </div>
                                    </div>
                                )}
                            </div>

                            {/* Tarjetas indicadoras fijas de variables de salida */}
                            <MetricsGrid 
                                vf={results.vf}
                                wdRatio={results.wd}
                                feed={feedFlow}
                                results={results}
                            />

                            {/* Tabla Fija detallada de fracciones molares */}
                            <div className="results-table-section" style={{ padding: '14px', gap: '8px', background: 'rgba(0,0,0,0.2)' }}>
                                <h3 style={{ fontSize: '0.82rem', color: '#a78bfa' }}>Fracciones de Equilibrio y Flujos Calculados</h3>
                                <div className="table-container">
                                    <table className="data-table" style={{ fontSize: '0.78rem' }}>
                                        <thead>
                                            <tr>
                                                <th>Componente</th>
                                                <th>z<sub>F</sub> (Alim.)</th>
                                                <th>Flujo Alim (moles)</th>
                                                <th>Constante m<sub>i</sub></th>
                                                <th>x<sub>W</sub> (Líquido)</th>
                                                <th>y<sub>D</sub> (Vapor)</th>
                                                <th>Flujo Residual W<sub>i</sub> (mol)</th>
                                                <th>Flujo Destilado D<sub>i</sub> (mol)</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {components.map((comp, idx) => {
                                                const m = results.kValues[idx] || 0;
                                                const x = results.xValues[idx] || 0;
                                                const y = results.yValues[idx] || 0;
                                                const wCompFlow = x * (1.0 - results.vf) * feedFlow;
                                                const dCompFlow = y * results.vf * feedFlow;

                                                return (
                                                    <tr key={idx}>
                                                        <td><strong>{comp.Componente}</strong></td>
                                                        <td>{(comp.z || 0).toFixed(4)}</td>
                                                        <td>{(comp.z * feedFlow).toFixed(1)}</td>
                                                        <td style={{ color: '#a78bfa' }}>{m.toFixed(4)}</td>
                                                        <td style={{ color: '#f59e0b', fontWeight: 'bold' }}>{x.toFixed(4)}</td>
                                                        <td style={{ color: '#ec4899', fontWeight: 'bold' }}>{y.toFixed(4)}</td>
                                                        <td>{wCompFlow.toFixed(2)}</td>
                                                        <td>{dCompFlow.toFixed(2)}</td>
                                                    </tr>
                                                );
                                            })}
                                        </tbody>
                                        <tfoot>
                                            <tr>
                                                <td><strong>SUMA / TOTAL</strong></td>
                                                <td><strong>{components.reduce((s, c) => s + c.z, 0).toFixed(4)}</strong></td>
                                                <td><strong>{feedFlow.toFixed(1)}</strong></td>
                                                <td>-</td>
                                                <td><strong>{results.xValues.reduce((s, v) => s + v, 0).toFixed(4)}</strong></td>
                                                <td><strong>{results.yValues.reduce((s, v) => s + v, 0).toFixed(4)}</strong></td>
                                                <td><strong>{((1.0 - results.vf) * feedFlow).toFixed(1)}</strong></td>
                                                <td><strong>{(results.vf * feedFlow).toFixed(1)}</strong></td>
                                            </tr>
                                        </tfoot>
                                    </table>
                                </div>
                            </div>
                        </>
                    )}
                </section>
            </main>
        </div>
    );
}
