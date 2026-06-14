import { motion } from 'framer-motion';

export default function ProcessDiagramVertical({ 
    vf, 
    T_flash, 
    pressure, 
    feed, 
    components, 
    xValues = [], 
    yValues = [] 
}) {
    // Velocidades de flujo proporcionales
    const liquidSpeed = Math.max(0.25, (1.0 - vf) * 2.5);
    const vaporSpeed = Math.max(0.25, vf * 2.5);
    const feedSpeed = 1.5;

    // Altura del líquido en el tambor vertical (y va de 130 hasta 340, altura 210px)
    const windowMinY = 130;
    const windowMaxY = 340;
    const windowHeight = windowMaxY - windowMinY;
    const liquidHeight = (1.0 - vf) * windowHeight;
    const liquidTopY = windowMaxY - liquidHeight;

    // Presión: rango 0.2 atm a 2.0 atm (Example 9.5 is 1 atm)
    const pPercent = Math.min(1.0, Math.max(0.0, (pressure - 0.2) / 1.8));
    const pAngle = -180 + pPercent * 180;

    // Temperatura: rango 20°C a 150°C (Example 9.5 is 100°C)
    const tPercent = Math.min(1.0, Math.max(0.0, (T_flash - 20) / 130));
    const tAngle = -180 + tPercent * 180;

    const comp0 = components[0] || { Componente: 'A', z: 0 };
    const comp1 = components[1] || { Componente: 'B', z: 0 };

    return (
        <div style={styles.container}>
            <div style={styles.header}>
                <h3 style={styles.title}>Cámara Separadora Flash Vertical</h3>
                <span style={styles.subtitle}>Comportamiento de fase ternaria en tiempo real</span>
            </div>
            
            <div style={styles.diagramWrapper}>
                <svg viewBox="0 0 760 460" width="100%" height="100%" style={styles.svg}>
                    <defs>
                        {/* Degradados metálicos y de fluidos */}
                        <linearGradient id="metalVessel" x1="0%" y1="0%" x2="100%" y2="0%">
                            <stop offset="0%" stopColor="#1e1e24" />
                            <stop offset="30%" stopColor="#3c3c4a" />
                            <stop offset="50%" stopColor="#545469" />
                            <stop offset="70%" stopColor="#3c3c4a" />
                            <stop offset="100%" stopColor="#1e1e24" />
                        </linearGradient>

                        <linearGradient id="metalLeg" x1="0%" y1="0%" x2="100%" y2="0%">
                            <stop offset="0%" stopColor="#0a0a0d" />
                            <stop offset="50%" stopColor="#2c2c3a" />
                            <stop offset="100%" stopColor="#0a0a0d" />
                        </linearGradient>

                        <linearGradient id="innerGlass" x1="0%" y1="0%" x2="100%" y2="0%">
                            <stop offset="0%" stopColor="#08080a" />
                            <stop offset="15%" stopColor="#121217" />
                            <stop offset="85%" stopColor="#121217" />
                            <stop offset="100%" stopColor="#08080a" />
                        </linearGradient>

                        <linearGradient id="liquidGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                            <stop offset="0%" stopColor="#8b5cf6" stopOpacity="0.4" />
                            <stop offset="100%" stopColor="#7c3aed" stopOpacity="0.8" />
                        </linearGradient>

                        <linearGradient id="sprayMist" x1="0%" y1="50%" x2="100%" y2="50%">
                            <stop offset="0%" stopColor="#a78bfa" stopOpacity="0.85" />
                            <stop offset="60%" stopColor="#8b5cf6" stopOpacity="0.3" />
                            <stop offset="100%" stopColor="#ec4899" stopOpacity="0.05" />
                        </linearGradient>

                        <linearGradient id="feedFlow" x1="0%" y1="0%" x2="100%" y2="0%">
                            <stop offset="0%" stopColor="#a78bfa" />
                            <stop offset="100%" stopColor="#8b5cf6" />
                        </linearGradient>

                        <linearGradient id="vaporFlow" x1="0%" y1="0%" x2="100%" y2="0%">
                            <stop offset="0%" stopColor="#ec4899" />
                            <stop offset="100%" stopColor="#db2777" />
                        </linearGradient>

                        <linearGradient id="liquidFlow" x1="0%" y1="0%" x2="100%" y2="0%">
                            <stop offset="0%" stopColor="#f59e0b" />
                            <stop offset="100%" stopColor="#d97706" />
                        </linearGradient>

                        <radialGradient id="vaporMistCloud" cx="50%" cy="50%" r="50%">
                            <stop offset="0%" stopColor="#ec4899" stopOpacity="0.25" />
                            <stop offset="100%" stopColor="#ec4899" stopOpacity="0" />
                        </radialGradient>

                        <pattern id="demisterMesh" width="6" height="6" patternUnits="userSpaceOnUse">
                            <path d="M 0 3 L 6 3 M 3 0 L 3 6 M 0 0 L 6 6" stroke="rgba(255,255,255,0.25)" strokeWidth="0.75" />
                        </pattern>

                        <filter id="glowFilter" x="-20%" y="-20%" width="140%" height="140%">
                            <feGaussianBlur stdDeviation="3" result="blur" />
                            <feComposite in="SourceGraphic" in2="blur" operator="over" />
                        </filter>
                    </defs>

                    {/* SOPORTES DE MONTAJE DEL TANQUE VERTICAL (Skirt Legs) */}
                    <rect x="270" y="340" width="16" height="70" fill="url(#metalLeg)" stroke="#0a0a0d" />
                    <rect x="454" y="340" width="16" height="70" fill="url(#metalLeg)" stroke="#0a0a0d" />
                    <rect x="230" y="405" width="280" height="12" fill="#2c2c3a" rx="4" stroke="#121217" />

                    {/* VESSEL CUERPO VERTICAL (Cilindro Ancho Estirado) */}
                    {/* x inicial = 220, x final = 520 (ancho 300), y inicial = 120, y final = 340 */}
                    {/* Tapas semiesféricas arriba y abajo para un diseño limpio e industrial */}
                    <path d="
                        M 220 120 
                        C 220 70, 520 70, 520 120
                        L 520 340 
                        C 520 390, 220 390, 220 340 
                        Z
                    " fill="url(#metalVessel)" stroke="rgba(255,255,255,0.15)" strokeWidth="2.5" />

                    {/* TUBERÍAS Y FLUJOS */}
                    {/* Tubería Alimentación (Entrada lateral izquierda) */}
                    <path d="M 20 230 L 225 230" stroke="#2c2c3a" strokeWidth="15" fill="none" />
                    <path d="M 20 230 L 225 230" stroke="url(#feedFlow)" strokeWidth="9" strokeDasharray="8,8" fill="none">
                        <animate attributeName="stroke-dashoffset" values="32;0" dur={`${1.2 / feedSpeed}s`} repeatCount="indefinite" />
                    </path>
                    
                    {/* Tubería Vapor (Sale vertical por arriba) */}
                    <path d="M 370 75 L 370 40 L 740 40" stroke="#2c2c3a" strokeWidth="15" fill="none" />
                    <path d="M 370 75 L 370 40 L 740 40" stroke="url(#vaporFlow)" strokeWidth="9" strokeDasharray="8,8" fill="none">
                        <animate attributeName="stroke-dashoffset" values="32;0" dur={`${1.2 / vaporSpeed}s`} repeatCount="indefinite" />
                    </path>

                    {/* Tubería Líquido (Sale vertical por abajo) */}
                    <path d="M 370 380 L 370 425 L 740 425" stroke="#2c2c3a" strokeWidth="15" fill="none" />
                    <path d="M 370 380 L 370 425 L 740 425" stroke="url(#liquidFlow)" strokeWidth="9" strokeDasharray="8,8" fill="none">
                        <animate attributeName="stroke-dashoffset" values="0;32" dur={`${1.2 / liquidSpeed}s`} repeatCount="indefinite" />
                    </path>

                    {/* CONEXIONES Y VALVULA */}
                    <rect x="212" y="220" width="8" height="20" fill="#4b5563" stroke="#0f172a" />
                    <rect x="355" y="72" width="30" height="6" fill="#4b5563" stroke="#0f172a" />
                    <rect x="355" y="377" width="30" height="6" fill="#4b5563" stroke="#0f172a" />

                    <g transform="translate(110, 212)">
                        <polygon points="0,0 0,36 30,18" fill="#121217" stroke="#8b5cf6" strokeWidth="1.5" />
                        <polygon points="30,0 30,36 0,18" fill="#121217" stroke="#8b5cf6" strokeWidth="1.5" />
                        <rect x="12" y="-10" width="6" height="15" fill="#2c2c3a" />
                        <circle cx="15" cy="-10" r="10" fill="#ec4899" stroke="#9d174d" strokeWidth="1" />
                        <text x="15" y="-7" fill="#fff" fontSize="8.5" fontWeight="bold" textAnchor="middle">VLV</text>
                    </g>

                    {/* VENTANA DE INSPECCIÓN DEL TANQUE (Mirilla Vertical Interna Ancha) */}
                    <rect x="230" y="115" width="280" height="230" rx="25" fill="url(#innerGlass)" stroke="rgba(255,255,255,0.08)" strokeWidth="1.5" />

                    {/* FILTRO DEMISTER (Malla de retención de gotas superior) */}
                    <rect x="231" y="125" width="278" height="22" fill="url(#demisterMesh)" stroke="rgba(255,255,255,0.15)" strokeWidth="1" />

                    {/* FASE LÍQUIDA ACUMULADA (Oleaje longitudinal horizontal en fondo de cilindro) */}
                    {vf < 1.0 && (
                        <g>
                            <path d={`
                                M 231 ${liquidTopY} 
                                Q 301 ${liquidTopY - 5}, 370 ${liquidTopY} 
                                T 509 ${liquidTopY} 
                                L 509 338 
                                C 509 338, 231 338, 231 338 
                                Z
                            `} fill="url(#liquidGrad)" stroke="#8b5cf6" strokeWidth="1" opacity="0.85">
                                <animate 
                                    attributeName="d" 
                                    dur="3.2s" 
                                    repeatCount="indefinite"
                                    values={`
                                        M 231 ${liquidTopY} Q 301 ${liquidTopY - 5}, 370 ${liquidTopY} T 509 ${liquidTopY} L 509 338 L 231 338 Z;
                                        M 231 ${liquidTopY} Q 301 ${liquidTopY + 5}, 370 ${liquidTopY - 2} T 509 ${liquidTopY + 3} L 509 338 L 231 338 Z;
                                        M 231 ${liquidTopY} Q 301 ${liquidTopY - 5}, 370 ${liquidTopY} T 509 ${liquidTopY} L 509 338 L 231 338 Z
                                    `} 
                                />
                            </path>
                        </g>
                    )}

                    {/* DEFLECTOR DE ENTRADA INDUSTRIAL (Placa vertical de choque) */}
                    <path d="M 260 200 L 260 260" stroke="#94a3b8" strokeWidth="3.5" strokeLinecap="round" />

                    {/* BOQUILLA DE ESTRANGULACIÓN INTERNA */}
                    <path d="M 225 230 L 250 230" stroke="#64748b" strokeWidth="4" />
                    <path d="M 250 224 L 255 220 L 255 240 L 250 236 Z" fill="#3b3b4f" />

                    {/* ASPERSIÓN ATOMIZADA DE ALIMENTACIÓN */}
                    {vf > 0 && (
                        <path d="M 255 230 L 295 190 L 295 270 Z" fill="url(#sprayMist)" opacity="0.45">
                            <animate attributeName="opacity" values="0.15;0.55;0.15" dur="0.9s" repeatCount="indefinite" />
                        </path>
                    )}

                    {/* GOTAS DE CONDENSADO CAYENDO */}
                    {vf < 1.0 && vf > 0 && [...Array(6)].map((_, i) => (
                        <circle
                            key={`drop-${i}`}
                            cx={260 + (i % 2 === 0 ? 10 : -10) + (i % 3) * 4}
                            cy="235"
                            r="1.8"
                            fill="#a78bfa"
                            opacity="0"
                        >
                            <animate 
                                attributeName="cy" 
                                values={`235;${windowMaxY - 8}`} 
                                dur={`${0.9 / liquidSpeed}s`} 
                                begin={`${i * 0.16}s`} 
                                repeatCount="indefinite" 
                            />
                            <animate 
                                attributeName="opacity" 
                                values="0;1;1;0" 
                                dur={`${0.9 / liquidSpeed}s`} 
                                begin={`${i * 0.16}s`} 
                                repeatCount="indefinite" 
                            />
                        </circle>
                    ))}

                    {/* BURBUJEO TÉRMICO Y EVAPORACIÓN EN EL LECHO LÍQUIDO */}
                    {vf > 0 && vf < 1.0 && [...Array(8)].map((_, i) => (
                        <circle
                            key={`bubble-${i}`}
                            cx={250 + i * 34}
                            cy="325"
                            r={1.2 + (i % 2) * 0.8}
                            fill="#ec4899"
                            opacity="0"
                        >
                            <animate 
                                attributeName="cy" 
                                values="325;155" 
                                dur={`${1.6 / vaporSpeed}s`} 
                                begin={`${i * 0.22}s`} 
                                repeatCount="indefinite" 
                            />
                            <animate 
                                attributeName="opacity" 
                                values="0;0.75;0.75;0" 
                                dur={`${1.6 / vaporSpeed}s`} 
                                begin={`${i * 0.22}s`} 
                                repeatCount="indefinite" 
                            />
                            <animate 
                                attributeName="cx" 
                                values={`${250 + i * 34};${250 + i * 34 + (i % 2 === 0 ? 5 : -5)};${250 + i * 34}`} 
                                dur={`${1.6 / vaporSpeed}s`} 
                                begin={`${i * 0.22}s`} 
                                repeatCount="indefinite" 
                            />
                        </circle>
                    ))}

                    {/* NEBLINA EN LA FASE DE VAPOR SUPERIOR */}
                    {vf > 0 && (
                        <rect x="231" y="147" width="278" height="70" fill="url(#vaporMistCloud)" opacity="0.3">
                            <animate attributeName="opacity" values="0.15;0.45;0.15" dur="3.5s" repeatCount="indefinite" />
                        </rect>
                    )}

                    {/* VIDRIO VISOR DE NIVEL VERTICAL EXTERNO (Sight Glass) */}
                    <line x1="520" y1="160" x2="550" y2="160" stroke="#4b5563" strokeWidth="2.5" />
                    <line x1="520" y1="310" x2="550" y2="310" stroke="#4b5563" strokeWidth="2.5" />
                    {/* Carcasa del visor */}
                    <rect x="550" y="140" width="8" height="190" rx="3" fill="rgba(10,10,12,0.95)" stroke="#6d28d9" strokeWidth="1.2" />
                    {/* Columna de fluido */}
                    {vf < 1.0 && (
                        <rect x="551" y={Math.max(143, 327 - ((1.0 - vf) * 184))} width="6" height={Math.min(184, (1.0 - vf) * 184)} fill="url(#liquidFlow)" rx="1" opacity="0.9" />
                    )}

                    {/* CAJA DE INSTRUMENTACIÓN (Panel de control superior perfectamente centrado) */}
                    {/* Centrado a x=370, sin desvíos. Patas alineadas perfectamente con los centros de los medidores. */}
                    <g>
                        {/* Patas de montaje centradas en x=335 y x=405 */}
                        <rect x="332" y="90" width="6" height="20" fill="#475569" stroke="#0a0a0d" />
                        <rect x="402" y="90" width="6" height="20" fill="#475569" stroke="#0a0a0d" />
                        
                        {/* Caja del panel */}
                        <rect x="300" y="32" width="140" height="60" rx="5" fill="url(#metalVessel)" stroke="#6d28d9" strokeWidth="1.5" />
                        <rect x="303" y="35" width="134" height="54" rx="3" fill="#0a0a0d" stroke="#334155" strokeWidth="1" />
                        
                        {/* MANÓMETROS DE DIAL ANALÓGICOS */}
                        <g transform="translate(335, 70)">
                            <circle cx="0" cy="0" r="13" fill="#0a0a0d" stroke="#94a3b8" strokeWidth="1.2" />
                            <path d="M -7 0 L -4 0 M 0 -7 L 0 -4 M 7 0 L 4 0" stroke="#4b5563" strokeWidth="0.8" />
                            <g transform={`rotate(${pAngle})`}>
                                <line x1="0" y1="0" x2="10" y2="0" stroke="#ec4899" strokeWidth="1.5" strokeLinecap="round" />
                                <circle cx="0" cy="0" r="1.5" fill="#ec4899" />
                            </g>
                        </g>
                        <g transform="translate(405, 70)">
                            <circle cx="0" cy="0" r="13" fill="#0a0a0d" stroke="#94a3b8" strokeWidth="1.2" />
                            <path d="M -7 0 L -4 0 M 0 -7 L 0 -4 M 7 0 L 4 0" stroke="#4b5563" strokeWidth="0.8" />
                            <g transform={`rotate(${tAngle})`}>
                                <line x1="0" y1="0" x2="10" y2="0" stroke="#ec4899" strokeWidth="1.5" strokeLinecap="round" />
                                <circle cx="0" cy="0" r="1.5" fill="#ec4899" />
                            </g>
                        </g>
                        
                        {/* PANTALLAS DIGITALES */}
                        <g transform="translate(335, 48)">
                            <rect x="-26" y="-8" width="52" height="15" rx="2" fill="rgba(10,10,12,0.95)" stroke="rgba(255,255,255,0.15)" strokeWidth="0.5" />
                            <text x="0" y="3" fill="#f59e0b" fontSize="10" fontFamily="Outfit" fontWeight="bold" textAnchor="middle">{pressure.toFixed(2)} atm</text>
                        </g>
                        <g transform="translate(405, 48)">
                            <rect x="-26" y="-8" width="52" height="15" rx="2" fill="rgba(10,10,12,0.95)" stroke="rgba(255,255,255,0.15)" strokeWidth="0.5" />
                            <text x="0" y="3" fill="#a78bfa" fontSize="10" fontFamily="Outfit" fontWeight="bold" textAnchor="middle">{T_flash.toFixed(0)} °C</text>
                        </g>
                    </g>

                    {/* ETIQUETAS DE CORRIENTES */}
                    {/* Corriente de Alimentación (F) */}
                    <foreignObject x="15" y="275" width="200" height="120">
                        <div style={styles.badgeFeed}>
                            <div style={styles.badgeTitleFeed}>Alimentación (F)</div>
                            <div style={styles.badgeRow}>
                                Flujo: <strong>{feed.toFixed(0)} moles</strong>
                            </div>
                            <div style={styles.badgeRow}>
                                z<sub>{comp0.Componente}</sub>: <motion.strong key={comp0.z} animate={{ scale: [1, 1.12, 1] }}>{comp0.z.toFixed(3)}</motion.strong>
                            </div>
                            <div style={styles.badgeRow}>
                                z<sub>{comp1.Componente}</sub>: <motion.strong key={comp1.z} animate={{ scale: [1, 1.12, 1] }}>{comp1.z.toFixed(3)}</motion.strong>
                            </div>
                        </div>
                    </foreignObject>

                    {/* Corriente de Vapor (D) */}
                    <foreignObject x="545" y="55" width="200" height="120">
                        <div style={styles.badgeVapor}>
                            <div style={styles.badgeTitleVapor}>Vapor (D) - Destilado</div>
                            <div style={styles.badgeRow}>
                                Flujo: <strong>{(vf * feed).toFixed(1)} moles</strong>
                            </div>
                            <div style={styles.badgeRow}>
                                y<sub>{comp0.Componente}</sub>: <motion.strong key={yValues[0]} animate={{ scale: [1, 1.12, 1] }}>{(yValues[0] || 0).toFixed(3)}</motion.strong>
                            </div>
                            <div style={styles.badgeRow}>
                                y<sub>{comp1.Componente}</sub>: <motion.strong key={yValues[1]} animate={{ scale: [1, 1.12, 1] }}>{(yValues[1] || 0).toFixed(3)}</motion.strong>
                            </div>
                        </div>
                    </foreignObject>

                    {/* Corriente de Líquido (W) */}
                    <foreignObject x="545" y="255" width="200" height="120">
                        <div style={styles.badgeLiquid}>
                            <div style={styles.badgeTitleLiquid}>Líquido (W) - Residuo</div>
                            <div style={styles.badgeRow}>
                                Flujo: <strong>{((1.0 - vf) * feed).toFixed(1)} moles</strong>
                            </div>
                            <div style={styles.badgeRow}>
                                x<sub>{comp0.Componente}</sub>: <motion.strong key={xValues[0]} animate={{ scale: [1, 1.12, 1] }}>{(xValues[0] || 0).toFixed(3)}</motion.strong>
                            </div>
                            <div style={styles.badgeRow}>
                                x<sub>{comp1.Componente}</sub>: <motion.strong key={xValues[1]} animate={{ scale: [1, 1.12, 1] }}>{(xValues[1] || 0).toFixed(3)}</motion.strong>
                            </div>
                        </div>
                    </foreignObject>
                </svg>
            </div>
        </div>
    );
}

const styles = {
    container: {
        background: 'rgba(255, 255, 255, 0.01)',
        border: '1px solid rgba(139, 92, 246, 0.08)',
        padding: '16px',
        borderRadius: '16px',
        display: 'flex',
        flexDirection: 'column',
        gap: '12px',
        width: '100%',
    },
    header: {
        borderLeft: '3px solid #8b5cf6',
        paddingLeft: '10px',
        marginBottom: '2px',
    },
    title: {
        fontFamily: "'Outfit', sans-serif",
        fontSize: '0.9rem',
        fontWeight: 600,
        textTransform: 'uppercase',
        letterSpacing: '0.5px',
        color: '#f8fafc',
    },
    subtitle: {
        fontSize: '0.7rem',
        color: '#94a3b8',
        display: 'block',
        marginTop: '1px',
    },
    diagramWrapper: {
        position: 'relative',
        width: '100%',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        background: 'rgba(0, 0, 0, 0.25)',
        borderRadius: '12px',
        overflow: 'hidden',
        border: '1px solid rgba(255, 255, 255, 0.03)',
        padding: '8px',
    },
    svg: {
        background: 'rgba(10, 10, 12, 0.4)',
        borderRadius: '8px',
        maxHeight: '420px',
    },
    badgeFeed: {
        background: 'rgba(10, 10, 12, 0.95)',
        border: '1px solid rgba(255, 255, 255, 0.06)',
        borderLeft: '4px solid #8b5cf6',
        borderRadius: '6px',
        padding: '8px 12px',
        fontSize: '0.8rem',
        color: '#f8fafc',
        boxShadow: '0 4px 12px rgba(0,0,0,0.6)',
    },
    badgeTitleFeed: {
        fontWeight: 700,
        color: '#a78bfa',
        fontSize: '0.86rem',
        marginBottom: '4px',
    },
    badgeVapor: {
        background: 'rgba(10, 10, 12, 0.95)',
        border: '1px solid rgba(255, 255, 255, 0.06)',
        borderLeft: '4px solid #ec4899',
        borderRadius: '6px',
        padding: '8px 12px',
        fontSize: '0.8rem',
        color: '#f8fafc',
        boxShadow: '0 4px 12px rgba(0,0,0,0.6)',
    },
    badgeTitleVapor: {
        fontWeight: 700,
        color: '#ec4899',
        fontSize: '0.86rem',
        marginBottom: '4px',
    },
    badgeLiquid: {
        background: 'rgba(10, 10, 12, 0.95)',
        border: '1px solid rgba(255, 255, 255, 0.06)',
        borderLeft: '4px solid #f59e0b',
        borderRadius: '6px',
        padding: '8px 12px',
        fontSize: '0.8rem',
        color: '#f8fafc',
        boxShadow: '0 4px 12px rgba(0,0,0,0.6)',
    },
    badgeTitleLiquid: {
        fontWeight: 700,
        color: '#fbbf24',
        fontSize: '0.86rem',
        marginBottom: '4px',
    },
    badgeRow: {
        marginTop: '3px',
        color: '#e2e8f0',
    }
};
