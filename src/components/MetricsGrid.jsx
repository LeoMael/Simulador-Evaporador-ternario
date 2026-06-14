import { Activity, Flame, ArrowUpRight, ArrowDownRight } from 'lucide-react';

export default function MetricsGrid({ wdRatio, vf, feed, results }) {
    const dFlow = vf * feed; // Moles de Vapor (D)
    const wFlow = feed - dFlow; // Moles de Líquido (W)

    // Determinar el estado físico del sistema
    let stateLabel = "Equilibrio Líquido-Vapor";
    let stateColor = "#a78bfa"; // violet
    let stateBg = "rgba(139, 92, 246, 0.1)";

    if (vf <= 0) {
        stateLabel = "Líquido Subenfriado";
        stateColor = "#3b82f6"; // blue
        stateBg = "rgba(59, 130, 246, 0.1)";
    } else if (vf >= 1) {
        stateLabel = "Vapor Sobrecalentado";
        stateColor = "#ec4899"; // magenta
        stateBg = "rgba(236, 72, 153, 0.1)";
    }

    const dH_vap_avg = results?.dH_vap_avg || 0; // cal/mol
    // Q = D * dH_vap_avg
    const heatDuty = (dFlow * dH_vap_avg) / 1000.0; // kcal por base de alimentación

    return (
        <div style={styles.grid}>
            {/* Card 1: Relación W/D */}
            <div style={{ ...styles.card, borderLeftColor: '#a78bfa' }}>
                <div style={styles.cardHeader}>
                    <span style={styles.cardTitle}>Relación Líquido/Vapor (W/D)</span>
                    <Activity size={16} color="#a78bfa" />
                </div>
                <div style={styles.valueRow}>
                    <span style={styles.value}>{vf > 0 && vf < 1 ? wdRatio.toFixed(3) : "N/A"}</span>
                </div>
                <div style={styles.footerRow}>
                    <span style={{ ...styles.stateBadge, color: stateColor, backgroundColor: stateBg }}>
                        {stateLabel}
                    </span>
                </div>
            </div>

            {/* Card 2: Vapor Destilado (D) */}
            <div style={{ ...styles.card, borderLeftColor: '#ec4899' }}>
                <div style={styles.cardHeader}>
                    <span style={styles.cardTitle}>Vapor Destilado (D)</span>
                    <ArrowUpRight size={16} color="#ec4899" />
                </div>
                <div style={styles.valueRow}>
                    <span style={styles.value}>{dFlow.toFixed(1)}</span>
                    <span style={styles.unit}>moles</span>
                </div>
                <div style={styles.footerRow}>
                    <span style={styles.footerText}>Fracción V/F: {(vf * 100).toFixed(1)}%</span>
                </div>
            </div>

            {/* Card 3: Líquido Residual (W) */}
            <div style={{ ...styles.card, borderLeftColor: '#f59e0b' }}>
                <div style={styles.cardHeader}>
                    <span style={styles.cardTitle}>Líquido Residual (W)</span>
                    <ArrowDownRight size={16} color="#f59e0b" />
                </div>
                <div style={styles.valueRow}>
                    <span style={styles.value}>{wFlow.toFixed(1)}</span>
                    <span style={styles.unit}>moles</span>
                </div>
                <div style={styles.footerRow}>
                    <span style={styles.footerText}>Fracción L/F: {((1 - vf) * 100).toFixed(1)}%</span>
                </div>
            </div>

            {/* Card 4: Carga de Calentamiento (Q) */}
            <div style={{ ...styles.card, borderLeftColor: '#8b5cf6' }}>
                <div style={styles.cardHeader}>
                    <span style={styles.cardTitle}>Carga Térmica (Q)</span>
                    <Flame size={16} color="#8b5cf6" />
                </div>
                <div style={styles.valueRow}>
                    <span style={styles.value}>{heatDuty.toFixed(1)}</span>
                    <span style={styles.unit}>kcal</span>
                </div>
                <div style={styles.footerRow}>
                    <span style={styles.footerText}>
                        dH vap prom: {dH_vap_avg.toFixed(0)} cal/mol
                    </span>
                </div>
            </div>
        </div>
    );
}

const styles = {
    grid: {
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
        gap: '12px',
        width: '100%',
    },
    card: {
        background: 'rgba(255, 255, 255, 0.01)',
        border: '1px solid rgba(139, 92, 246, 0.08)',
        borderLeftWidth: '4px',
        borderRadius: '8px',
        padding: '14px',
        display: 'flex',
        flexDirection: 'column',
        gap: '8px',
        boxShadow: '0 4px 6px rgba(0, 0, 0, 0.15)',
        transition: 'transform 0.2s ease',
    },
    cardHeader: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    cardTitle: {
        fontSize: '0.75rem',
        fontWeight: 600,
        color: '#94a3b8',
        textTransform: 'uppercase',
        letterSpacing: '0.3px',
    },
    valueRow: {
        display: 'flex',
        alignItems: 'baseline',
        gap: '6px',
        marginTop: '2px',
    },
    value: {
        fontFamily: "'Outfit', sans-serif",
        fontSize: '1.45rem',
        fontWeight: 700,
        color: '#f8fafc',
    },
    unit: {
        fontSize: '0.72rem',
        color: '#94a3b8',
    },
    footerRow: {
        marginTop: 'auto',
        paddingTop: '4px',
        display: 'flex',
        alignItems: 'center',
    },
    footerText: {
        fontSize: '0.68rem',
        color: '#64748b',
    },
    stateBadge: {
        padding: '2px 8px',
        fontSize: '0.68rem',
        fontWeight: 600,
        borderRadius: '10px',
        textTransform: 'uppercase',
        letterSpacing: '0.2px',
    }
};
