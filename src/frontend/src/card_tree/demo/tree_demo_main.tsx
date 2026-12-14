import { StrictMode, useState } from 'react';
import { createRoot } from 'react-dom/client';
import '../../styles.css';
import { CardTreeView } from '../card_tree_view';
import { demoScenarios } from './tree_demo_data';

// TEMPORAL · Entrada de la demo local de T4.1 (SLAC-8), cargada por `tree_demo.html`.
// Es independiente de la aplicación principal (`index.html` -> `main.tsx` -> `app.tsx`) y
// no hace ninguna llamada a la API: los datos se pasan directamente al componente.

function TreeDemo() {
  const [scenarioId, setScenarioId] = useState(demoScenarios[0].id);
  const scenario = demoScenarios.find((s) => s.id === scenarioId) ?? demoScenarios[0];

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <header className="topbar">
        <h1>Bosque de tareas</h1>
        <p className="subtitle">Demo local de T4.1 (SLAC-8) · sin backend ni llamadas a la API</p>
      </header>
      <main style={{ padding: '24px 32px', display: 'grid', gap: 16, minWidth: 0 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 12 }}>
          <label htmlFor="tree-demo-scenario" style={{ fontWeight: 600 }}>
            Escenario
          </label>
          <select
            id="tree-demo-scenario"
            value={scenario.id}
            onChange={(event) => setScenarioId(event.target.value)}
            style={{ padding: '8px 10px', fontSize: '0.95rem', borderRadius: 8, border: '1px solid var(--border)' }}
          >
            {demoScenarios.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>
          <span className="subtitle" style={{ margin: 0 }}>
            {scenario.source} {scenario.nodes.length} tarjetas.
          </span>
        </div>
        {/* `key` reinicia el estado local (plegado, selección y vista) al cambiar de escenario. */}
        <CardTreeView
          key={scenario.id}
          nodes={scenario.nodes}
          initialExpandedDepth={scenario.initialExpandedDepth}
        />
      </main>
    </div>
  );
}

createRoot(document.getElementById('root') as HTMLElement).render(
  <StrictMode>
    <TreeDemo />
  </StrictMode>,
);
