import React, { useEffect, useState } from 'react';
import { invoke } from '@forge/bridge';

const colors = {
  bg: '#F4F5F7',
  surface: '#FFFFFF',
  border: '#DFE1E6',
  text: '#172B4D',
  subtle: '#5E6C84',
  primary: '#0052CC',
  primaryHover: '#0747A6',
  primaryBg: '#DEEBFF',
  danger: '#BF2600',
  dangerBg: '#FFEBE6',
  dangerBorder: '#FFBDAD',
  success: '#006644',
  successBg: '#E3FCEF',
  warn: '#974F0C',
  warnBg: '#FFFAE6',
  neutralBg: '#EBECF0',
};

const statusStyle = (status = '') => {
  const s = status.toLowerCase();
  if (s.includes('progress') || s.includes('review')) {
    return { background: colors.primaryBg, color: colors.primary };
  }
  if (s.includes('done') || s.includes('resolved')) {
    return { background: colors.successBg, color: colors.success };
  }
  if (s.includes('block')) {
    return { background: colors.dangerBg, color: colors.danger };
  }
  return { background: colors.neutralBg, color: '#42526E' };
};

const badge = {
  display: 'inline-block',
  padding: '2px 8px',
  borderRadius: 3,
  fontSize: 11,
  fontWeight: 700,
  letterSpacing: '0.02em',
  textTransform: 'uppercase',
  whiteSpace: 'nowrap',
};

function App() {
  const [data, setData] = useState(null);
  const [err, setErr] = useState(null);
  const [whatIf, setWhatIf] = useState({});
  const [loadingWhatIf, setLoadingWhatIf] = useState({});
  const [expanded, setExpanded] = useState({});

  useEffect(() => {
    invoke('getRootBlockers').then(setData).catch((e) => setErr(String(e)));
  }, []);

  const runWhatIf = async (key) => {
    setLoadingWhatIf((s) => ({ ...s, [key]: true }));
    try {
      const r = await invoke('whatIfResolved', { key });
      setWhatIf((w) => ({ ...w, [key]: r }));
    } finally {
      setLoadingWhatIf((s) => ({ ...s, [key]: false }));
    }
  };

  const toggleExpand = (key) => {
    setExpanded((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  if (err) {
    return (
      <div style={{ fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif', padding: 24, background: colors.bg, minHeight: '100vh' }}>
        <div style={{ maxWidth: 960, margin: '0 auto', background: colors.dangerBg, border: `1px solid ${colors.dangerBorder}`, color: colors.danger, padding: 16, borderRadius: 8 }}>
          <strong>Error loading root blockers:</strong> {err}
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div style={{ fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif', padding: 40, background: colors.bg, minHeight: '100vh', color: colors.subtle, textAlign: 'center' }}>
        Scanning open issues and building dependency graph...
      </div>
    );
  }

  const totalBlocked = data.roots.reduce((sum, r) => sum + (r.count || 0), 0);
  const topBlocker = data.roots[0];

  return (
    <div style={{ fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif', background: colors.bg, minHeight: '100vh', padding: '24px 20px', color: colors.text }}>
      <div style={{ maxWidth: 1040, margin: '0 auto' }}>
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12, marginBottom: 20 }}>
          <div>
            <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, letterSpacing: '-0.02em', color: colors.text }}>
              Root Blockers
            </h1>
            <p style={{ margin: '6px 0 0', color: colors.subtle, fontSize: 13 }}>
              Scanned <strong>{data.total}</strong> open issues across all projects you can access. Based on explicit <code>"blocks"</code> links only.
            </p>
          </div>
          <span style={{ ...badge, background: colors.primaryBg, color: colors.primary, padding: '6px 10px', fontSize: 11 }}>
            Deterministic Graph Engine
          </span>
        </div>

        {/* Summary KPI Strip */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12, marginBottom: 18 }}>
          <div style={{ background: colors.surface, border: `1px solid ${colors.border}`, borderRadius: 8, padding: '14px 16px' }}>
            <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', color: colors.subtle, letterSpacing: '0.04em' }}>Issues Scanned</div>
            <div style={{ fontSize: 26, fontWeight: 700, marginTop: 4, color: colors.text }}>{data.total}</div>
          </div>
          <div style={{ background: colors.surface, border: `1px solid ${colors.border}`, borderRadius: 8, padding: '14px 16px' }}>
            <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', color: colors.subtle, letterSpacing: '0.04em' }}>Root Blockers</div>
            <div style={{ fontSize: 26, fontWeight: 700, marginTop: 4, color: colors.primary }}>{data.roots.length}</div>
          </div>
          <div style={{ background: colors.surface, border: `1px solid ${colors.border}`, borderRadius: 8, padding: '14px 16px' }}>
            <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', color: colors.subtle, letterSpacing: '0.04em' }}>Blocked Connections</div>
            <div style={{ fontSize: 26, fontWeight: 700, marginTop: 4, color: colors.text }}>{totalBlocked}</div>
          </div>
          <div style={{ background: colors.surface, border: `1px solid ${colors.border}`, borderRadius: 8, padding: '14px 16px' }}>
            <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', color: colors.subtle, letterSpacing: '0.04em' }}>Circular Warnings</div>
            <div style={{ fontSize: 26, fontWeight: 700, marginTop: 4, color: data.cycles.length > 0 ? colors.danger : colors.success }}>
              {data.cycles.length}
            </div>
          </div>
        </div>

        {/* Cycle Warning Banner */}
        {data.cycles.length > 0 && (
          <div style={{ background: colors.dangerBg, border: `1px solid ${colors.dangerBorder}`, borderLeft: `4px solid ${colors.danger}`, borderRadius: 6, padding: '12px 16px', marginBottom: 18, display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{ fontSize: 16 }}>⚠️</span>
            <div style={{ fontSize: 13, color: colors.danger }}>
              <strong>Circular blocking detected:</strong>{' '}
              {data.cycles.map((c) => (
                <span key={c} style={{ background: '#FFD2CC', padding: '1px 6px', borderRadius: 3, fontWeight: 700, marginRight: 6 }}>
                  {c}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Empty State */}
        {data.roots.length === 0 ? (
          <div style={{ background: colors.surface, border: `1px solid ${colors.border}`, borderRadius: 8, padding: '48px 24px', textAlign: 'center' }}>
            <div style={{ fontSize: 32, marginBottom: 8 }}>✅</div>
            <h3 style={{ margin: '0 0 8px', fontSize: 18, color: colors.text }}>No root blockers found</h3>
            <p style={{ margin: 0, color: colors.subtle, fontSize: 14, maxWidth: 460, marginInline: 'auto' }}>
              Create two issues in any project and link one to the other with <strong>"blocks"</strong>, then reload this page.
            </p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {data.roots.map((r, idx) => {
              const isExpanded = !!expanded[r.key];
              const isTop = topBlocker && r.key === topBlocker.key && idx === 0;
              const sim = whatIf[r.key];

              return (
                <div
                  key={r.key}
                  style={{
                    background: colors.surface,
                    border: `1px solid ${isTop ? '#B3D4FF' : colors.border}`,
                    borderLeft: `4px solid ${isTop ? colors.primary : '#97A0AF'}`,
                    borderRadius: 8,
                    padding: '16px 18px',
                    boxShadow: '0 1px 3px rgba(9, 30, 66, 0.08)',
                  }}
                >
                  {/* Top Row */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16, flexWrap: 'wrap' }}>
                    <div style={{ flex: 1, minWidth: 260 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 4 }}>
                        <span style={{ fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace', fontWeight: 700, fontSize: 13, color: colors.primary, background: colors.primaryBg, padding: '2px 7px', borderRadius: 4 }}>
                          {r.key}
                        </span>
                        <span style={{ ...badge, ...statusStyle(r.status) }}>{r.status}</span>
                        {isTop && (
                          <span style={{ ...badge, background: colors.warnBg, color: colors.warn }}>
                            Top Blocker
                          </span>
                        )}
                      </div>
                      <div style={{ fontSize: 16, fontWeight: 600, color: colors.text, marginTop: 4 }}>
                        {r.summary}
                      </div>
                      <div style={{ fontSize: 12, color: colors.subtle, marginTop: 6, display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                        <span>Assignee: <strong style={{ color: colors.text }}>{r.assignee || 'Unassigned'}</strong></span>
                        <span style={{ display: 'flex', alignItems: 'center', gap: 4, flexWrap: 'wrap' }}>
                          Projects:{' '}
                          {r.projects.map((p) => (
                            <span key={p} style={{ background: colors.neutralBg, color: '#42526E', padding: '1px 6px', borderRadius: 3, fontSize: 11, fontWeight: 600 }}>
                              {p}
                            </span>
                          ))}
                        </span>
                      </div>
                    </div>

                    {/* Impact Count Pill */}
                    <div style={{ textAlign: 'right', minWidth: 100 }}>
                      <div style={{ fontSize: 24, fontWeight: 700, color: isTop ? colors.primary : colors.text, lineHeight: 1 }}>
                        {r.count}
                      </div>
                      <div style={{ fontSize: 11, fontWeight: 600, color: colors.subtle, textTransform: 'uppercase', marginTop: 4 }}>
                        open blocked
                      </div>
                    </div>
                  </div>

                  {/* Action Bar */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 14, paddingTop: 12, borderTop: `1px solid ${colors.neutralBg}`, flexWrap: 'wrap' }}>
                    <button
                      onClick={() => runWhatIf(r.key)}
                      disabled={loadingWhatIf[r.key]}
                      style={{
                        background: colors.primary,
                        color: '#FFFFFF',
                        border: 'none',
                        borderRadius: 4,
                        padding: '6px 12px',
                        fontSize: 13,
                        fontWeight: 600,
                        cursor: 'pointer',
                        opacity: loadingWhatIf[r.key] ? 0.7 : 1,
                      }}
                    >
                      {loadingWhatIf[r.key] ? 'Simulating...' : `What if ${r.key} is resolved?`}
                    </button>

                    <button
                      onClick={() => toggleExpand(r.key)}
                      style={{
                        background: 'transparent',
                        color: colors.subtle,
                        border: `1px solid ${colors.border}`,
                        borderRadius: 4,
                        padding: '5px 11px',
                        fontSize: 13,
                        fontWeight: 600,
                        cursor: 'pointer',
                      }}
                    >
                      {isExpanded ? 'Hide' : 'Show'} {r.count} blocked tickets
                    </button>
                  </div>

                  {/* What-If Result Box */}
                  {sim && (
                    <div style={{ marginTop: 12, background: '#F7F8F9', border: `1px solid ${colors.border}`, borderRadius: 6, padding: '10px 14px', fontSize: 13 }}>
                      <div style={{ marginBottom: 4 }}>
                        <strong style={{ color: colors.success }}>Direct freed ({sim.freed.length}):</strong>{' '}
                        {sim.freed.length > 0 ? sim.freed.join(', ') : 'none'}
                      </div>
                      <div>
                        <strong style={{ color: colors.warn }}>Still blocked ({sim.stillBlocked.length}):</strong>{' '}
                        {sim.stillBlocked.length > 0
                          ? sim.stillBlocked.map((s) => `${s.key} (by ${s.remainingBlockers.join(', ')})`).join('; ')
                          : 'none'}
                      </div>
                    </div>
                  )}

                  {/* Expanded Downstream List */}
                  {isExpanded && (
                    <div style={{ marginTop: 12, background: colors.bg, borderRadius: 6, padding: '10px 14px' }}>
                      <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', color: colors.subtle, marginBottom: 8 }}>
                        Downstream Open Tickets
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                        {r.downstream.map((d) => (
                          <div key={d.key} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, background: colors.surface, padding: '6px 10px', borderRadius: 4, border: `1px solid ${colors.border}`, fontSize: 13 }}>
                            <div>
                              <span style={{ fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace', fontWeight: 700, color: colors.primary, marginRight: 8 }}>
                                {d.key}
                              </span>
                              <span>{d.summary}</span>
                            </div>
                            <span style={{ ...badge, ...statusStyle(d.status) }}>{d.status}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export default App;