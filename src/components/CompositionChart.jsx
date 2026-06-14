import { Bar } from 'react-chartjs-2';
import {
    Chart as ChartJS,
    CategoryScale,
    LinearScale,
    BarElement,
    Title,
    Tooltip,
    Legend
} from 'chart.js';

// Registrar los módulos necesarios de Chart.js
ChartJS.register(
    CategoryScale,
    LinearScale,
    BarElement,
    Title,
    Tooltip,
    Legend
);

export default function CompositionChart({ components, xValues = [], yValues = [] }) {
    const labels = components.map(c => c.Componente);
    const zData = components.map(c => c.z);
    
    const data = {
        labels: labels,
        datasets: [
            {
                label: 'Alimentación (z_F)',
                data: zData,
                backgroundColor: 'rgba(139, 92, 246, 0.75)', // violet
                borderColor: '#8b5cf6',
                borderWidth: 1.5,
                borderRadius: 4
            },
            {
                label: 'Líquido Residual (x_W)',
                data: xValues,
                backgroundColor: 'rgba(245, 158, 11, 0.75)', // amber
                borderColor: '#f59e0b',
                borderWidth: 1.5,
                borderRadius: 4
            },
            {
                label: 'Vapor Destilado (y_D)',
                data: yValues,
                backgroundColor: 'rgba(236, 72, 153, 0.75)', // magenta
                borderColor: '#ec4899',
                borderWidth: 1.5,
                borderRadius: 4
            }
        ]
    };

    const options = {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: {
                position: 'top',
                labels: {
                    boxWidth: 12,
                    padding: 15,
                    color: '#94a3b8',
                    font: {
                        family: "'Inter', sans-serif",
                        size: 11,
                        weight: 500
                    }
                }
            },
            tooltip: {
                backgroundColor: '#16161d',
                titleColor: '#ffffff',
                bodyColor: '#e2e8f0',
                borderColor: 'rgba(139, 92, 246, 0.15)',
                borderWidth: 1,
                padding: 10,
                cornerRadius: 6
            }
        },
        scales: {
            x: {
                grid: {
                    color: 'rgba(255, 255, 255, 0.03)'
                },
                ticks: {
                    color: '#94a3b8',
                    font: {
                        family: "'Inter', sans-serif",
                        size: 11
                    }
                }
            },
            y: {
                min: 0,
                max: 1,
                grid: {
                    color: 'rgba(255, 255, 255, 0.03)'
                },
                title: {
                    display: true,
                    text: 'Fracción Molar',
                    color: '#94a3b8',
                    font: {
                        family: "'Inter', sans-serif",
                        size: 11,
                        weight: 600
                    }
                },
                ticks: {
                    color: '#94a3b8',
                    font: {
                        family: "'Inter', sans-serif",
                        size: 11
                    }
                }
            }
        }
    };

    return (
        <div style={styles.container}>
            <h3 style={styles.title}>Distribución Molar en Equilibrio (z<sub>F</sub> vs. x<sub>W</sub> vs. y<sub>D</sub>)</h3>
            <div style={styles.chartWrapper}>
                <Bar data={data} options={options} />
            </div>
        </div>
    );
}

const styles = {
    container: {
        background: 'rgba(255, 255, 255, 0.01)',
        border: '1px solid rgba(139, 92, 246, 0.08)',
        padding: '20px',
        borderRadius: '12px',
        display: 'flex',
        flexDirection: 'column',
        gap: '16px',
    },
    title: {
        fontFamily: "'Outfit', sans-serif",
        fontSize: '0.9rem',
        fontWeight: 600,
        textTransform: 'uppercase',
        letterSpacing: '0.5px',
        color: '#f8fafc',
        borderLeft: '3px solid #ec4899',
        paddingLeft: '10px',
    },
    chartWrapper: {
        position: 'relative',
        height: '240px',
        width: '100%',
    }
};
