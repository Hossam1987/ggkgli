import { useMemo, useState } from 'react';
import { report } from './reportData.js';

const tabs = [
  ['executive', 'Executive'],
  ['bod', 'BOD'],
  ['method', 'Method'],
  ['soc', 'SOC Curves'],
  ['crate', 'C-rate'],
  ['throughput', 'Throughput'],
  ['sohrte', 'SOH & RTE'],
  ['loss', 'Loss Chain'],
  ['st5015', 'ST5015 Sizing'],
  ['pt3', 'PT3 Sizing'],
  ['compare', 'Comparison'],
  ['qa', 'QA / RFQ']
];

function fmt(v, d = 2) {
  const n = Number(v);
  return Number.isFinite(n) ? n.toFixed(d) : v;
}

function Icon({ name }) {
  const paths = {
    battery: 'M20 42h70a12 12 0 0 1 12 12v20a12 12 0 0 1-12 12H20A12 12 0 0 1 8 74V54a12 12 0 0 1 12-12Zm86 14h8v16h-8M24 58h22v12H24m28-12h22v12H52',
    zap: 'M66 6 20 70h34l-8 52 46-68H58L66 6Z',
    grid: 'M16 16h36v36H16Zm60 0h36v36H76ZM16 76h36v36H16Zm60 0h36v36H76Z',
    chart: 'M18 104h92M26 92V58m22 34V36m22 56V68m22 24V22',
    alert: 'M64 14 8 112h112L64 14Zm0 34v30m0 16v4',
    check: 'M18 66 50 98 110 32',
    calc: 'M28 14h72v100H28Zm14 18h44v18H42Zm0 34h12m18 0h12m18 0h12M42 86h12m18 0h12m18 0h12',
    factory: 'M14 106V50l28 18V50l28 18V38h44v68Zm66-46h12v12H80Zm0 24h12v12H80Zm-48 0h12v12H32Z',
    layers: 'M64 12 14 38l50 26 50-26-50-26Zm-38 50 38 20 38-20M26 84l38 20 38-20'
  };
  return <svg viewBox="0 0 128 128" className="icon" aria-hidden="true"><path d={paths[name] || paths.battery} /></svg>;
}

function Section({ title, eyebrow, icon, children }) {
  return (
    <section className="section fade-in">
      <div className="section-head glass">
        <div>
          <div className="eyebrow"><Icon name={icon || 'chart'} />{eyebrow}</div>
          <h2>{title}</h2>
        </div>
        <button className="print-btn" onClick={() => window.print()}>Print / PDF</button>
      </div>
      {children}
    </section>
  );
}

function Metric({ label, value, unit, icon = 'battery', tone = 'cyan' }) {
  return (
    <div className={`metric glass tone-${tone}`}>
      <div className="metric-top"><span>{label}</span><Icon name={icon} /></div>
      <div className="metric-value">{value}<small>{unit}</small></div>
    </div>
  );
}

function Table({ columns, rows, dense = false }) {
  return (
    <div className="table-card glass">
      <div className="table-scroll">
        <table className={dense ? 'dense' : ''}>
          <thead><tr>{columns.map(c => <th key={c}>{c}</th>)}</tr></thead>
          <tbody>
            {rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j}>{c}</td>)}</tr>)}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function Formula({ title, formula, result, note }) {
  return (
    <div className="formula glass">
      <div className="formula-title"><Icon name="calc" />{title}</div>
      <pre>{formula}</pre>
      <div className="result">Result: <b>{result}</b></div>
      {note && <p>{note}</p>}
    </div>
  );
}

function LineChart({ data, series, xKey = 'x', yMin, yMax, title }) {
  const width = 820, height = 330, pad = 44;
  const xs = data.map(d => Number(d[xKey]));
  const allY = data.flatMap(d => series.map(s => Number(d[s.key])).filter(Number.isFinite));
  const minX = Math.min(...xs), maxX = Math.max(...xs);
  const minY = yMin ?? Math.min(...allY) * 0.95;
  const maxY = yMax ?? Math.max(...allY) * 1.05;
  const sx = x => pad + ((x - minX) / (maxX - minX || 1)) * (width - pad * 2);
  const sy = y => height - pad - ((y - minY) / (maxY - minY || 1)) * (height - pad * 2);
  const makePath = key => data.map((d, i) => `${i ? 'L' : 'M'}${sx(Number(d[xKey]))},${sy(Number(d[key]))}`).join(' ');
  return (
    <div className="chart glass">
      {title && <h3>{title}</h3>}
      <svg viewBox={`0 0 ${width} ${height}`} role="img">
        <g className="grid-lines">
          {[0,1,2,3,4].map(i => <line key={'h'+i} x1={pad} x2={width-pad} y1={pad+i*(height-pad*2)/4} y2={pad+i*(height-pad*2)/4} />)}
          {[0,1,2,3,4,5].map(i => <line key={'v'+i} y1={pad} y2={height-pad} x1={pad+i*(width-pad*2)/5} x2={pad+i*(width-pad*2)/5} />)}
        </g>
        <line className="axis" x1={pad} x2={width-pad} y1={height-pad} y2={height-pad}/>
        <line className="axis" x1={pad} x2={pad} y1={pad} y2={height-pad}/>
        {series.map(s => <path key={s.key} d={makePath(s.key)} stroke={s.color} className="line-path" fill="none" />)}
        {series.map(s => data.map((d, i) => <circle key={s.key+i} cx={sx(Number(d[xKey]))} cy={sy(Number(d[s.key]))} r="3" fill={s.color}/>))}
        <text x={pad} y={height-10} className="tick">{minX}</text>
        <text x={width-pad-24} y={height-10} className="tick">{maxX}</text>
        <text x="8" y={pad+4} className="tick">{fmt(maxY,0)}</text>
        <text x="8" y={height-pad} className="tick">{fmt(minY,0)}</text>
      </svg>
      <div className="legend">{series.map(s => <span key={s.key}><i style={{background:s.color}}/> {s.label}</span>)}</div>
    </div>
  );
}

function BarChart({ data, xKey, bars, title, horizontal = false }) {
  const width = 820, height = 330, pad = 44;
  const max = Math.max(...data.flatMap(d => bars.map(b => Number(d[b.key]) || 0)), 1);
  const groupW = (width - pad * 2) / data.length;
  const barGap = 4;
  const barW = Math.max(6, (groupW - 10) / bars.length - barGap);
  return (
    <div className="chart glass">
      {title && <h3>{title}</h3>}
      <svg viewBox={`0 0 ${width} ${height}`} role="img">
        <g className="grid-lines">{[0,1,2,3,4].map(i => <line key={i} x1={pad} x2={width-pad} y1={pad+i*(height-pad*2)/4} y2={pad+i*(height-pad*2)/4}/>)}</g>
        <line className="axis" x1={pad} x2={width-pad} y1={height-pad} y2={height-pad}/>
        <line className="axis" x1={pad} x2={pad} y1={pad} y2={height-pad}/>
        {data.map((d, i) => bars.map((b, j) => {
          const v = Number(d[b.key]) || 0;
          const h = (v / max) * (height - pad * 2);
          const x = pad + i * groupW + 6 + j * (barW + barGap);
          const y = height - pad - h;
          return <rect key={i+b.key} x={x} y={y} width={barW} height={h} rx="6" fill={b.color} className="bar" />;
        }))}
        {data.map((d, i) => <text key={i} x={pad+i*groupW+groupW/2} y={height-14} className="tick" textAnchor="middle">{String(d[xKey]).slice(0,10)}</text>)}
        <text x="8" y={pad+4} className="tick">{fmt(max,0)}</text>
      </svg>
      <div className="legend">{bars.map(b => <span key={b.key}><i style={{background:b.color}}/> {b.label}</span>)}</div>
    </div>
  );
}

function Donut({ data, title }) {
  const total = data.reduce((a,d)=>a+d.value,0);
  let angle = -90;
  const r = 98, cx = 160, cy = 160;
  const arcs = data.map(d => {
    const start = angle;
    const sweep = d.value/total*360;
    angle += sweep;
    const end = angle;
    const large = sweep > 180 ? 1 : 0;
    const p1 = polar(cx,cy,r,start), p2 = polar(cx,cy,r,end);
    return { ...d, path: `M${p1.x},${p1.y} A${r},${r} 0 ${large} 1 ${p2.x},${p2.y}` };
  });
  return (
    <div className="chart glass donut-card">
      <h3>{title}</h3>
      <div className="donut-layout">
        <svg viewBox="0 0 320 320" className="donut">
          {arcs.map(a => <path key={a.name} d={a.path} stroke={a.color} strokeWidth="38" fill="none" strokeLinecap="round"/>)}
          <text x="160" y="154" textAnchor="middle" className="donut-number">8,760</text>
          <text x="160" y="180" textAnchor="middle" className="donut-text">hours</text>
        </svg>
        <div className="donut-legend">{data.map(d => <div key={d.name}><i style={{background:d.color}}/> <span>{d.name}</span><b>{d.value.toLocaleString()} h</b></div>)}</div>
      </div>
    </div>
  );
}
function polar(cx,cy,r,angle){ const a=(angle-90)*Math.PI/180; return {x:cx+r*Math.cos(a), y:cy+r*Math.sin(a)}; }

function EnergyFlow(){
  const nodes = [
    ['Battery Containers','225 MWh BOL','battery'], ['PCS','56.25 MW','zap'], ['MV Transformer','Step-up','layers'], ['33 kV Switchgear','Collector/RMU','grid'], ['33 kV MV POI','RES MV system','factory']
  ];
  return <div className="flow glass">{nodes.map((n,i)=><div className="flow-node" key={n[0]}><Icon name={n[2]}/><b>{n[0]}</b><span>{n[1]}</span>{i<nodes.length-1&&<em>→</em>}</div>)}</div>;
}

function Executive(){
  const p = report.project;
  return <Section title="Complete BOD calculation report" eyebrow="Full report" icon="chart">
    <div className="metrics four">
      <Metric label="Battery limit" value={p.energyMWh} unit="MWh BOL" icon="battery" />
      <Metric label="PCS rating" value={p.pcsMW} unit="MW" icon="zap" tone="green" />
      <Metric label="Duration" value={p.duration} unit="hours" icon="calc" tone="amber" />
      <Metric label="POI voltage" value="33" unit="kV MV" icon="grid" tone="violet" />
    </div>
    <div className="two-col">
      <div className="card glass"><h3>{p.title}</h3><p>{p.subtitle}</p><div className="kv"><span>Project location</span><b>{p.location}</b><span>Prepared date</span><b>{p.prepared}</b><span>Renewables</span><b>{p.windMW} MW Wind + {p.solarMW} MW Solar</b><span>POI</span><b>{p.poi}</b><span>Frequency</span><b>{p.frequency}</b><span>Records</span><b>{p.records.toLocaleString()} hourly records</b></div></div>
      <div className="card glass"><h3>Tab-by-tab report map</h3><div className="tab-list">{tabs.slice(1).map(([id,label],i)=><a href={`#${id}`} key={id}>{String(i+1).padStart(2,'0')} · {label}<span>›</span></a>)}</div></div>
    </div>
    <EnergyFlow />
  </Section>
}
function BOD(){return <Section title="Base of Design and project battery limits" eyebrow="BOD" icon="check"><div className="metrics four"><Metric label="Max modeled SOC" value="223" unit="MWh"/><Metric label="Min observed SOC" value="19" unit="MWh" tone="amber"/><Metric label="Max charging" value="56.0" unit="MW" tone="green"/><Metric label="Max discharge" value="41.0" unit="MW" tone="violet"/></div><Table columns={['Metric','Value','Engineering interpretation']} rows={report.bod}/><div className="two-col"><Table columns={['Environmental condition','Design value']} rows={report.environment} dense/><div className="stack"><Note>POI is the 33 kV MV switchgear / RES plant MV system. HV transformer and HV cable losses are outside this design boundary.</Note><Note warn>The BOD case applies no minimum SOC operating reserve. If emergency reserve or SOC window is required, the energy limit must be re-sized.</Note></div></div></Section>}
function Method(){return <Section title="Input data basis and calculation method" eyebrow="Calculation by calculation" icon="calc"><div className="grid3">{report.formulas.slice(0,6).map(r=><Formula key={r[0]} title={r[0]} formula={r[1]} result={r[2]}/>)}</div><Table columns={['Calculation','Formula / basis','Result']} rows={report.formulas}/><Table columns={['Verification item','Result','Comment']} rows={report.socSummary}/></Section>}
function SOC(){const bars=report.critical.map(r=>({day:r[1], range:r[3]})); return <Section title="SOC profile and critical excursions" eyebrow="SOC curves" icon="chart"><div className="two-col"><LineChart title="SOC duration curve" data={report.socDuration} xKey="x" yMin={0} yMax={230} series={[{key:'soc',label:'SOC MWh',color:'#22d3ee'}]}/><BarChart title="Top 10 critical daily SOC ranges" data={bars} xKey="day" bars={[{key:'range',label:'SOC range MWh',color:'#38bdf8'}]}/></div><Table columns={['Rank','Day','Date','SOC range','Min SOC','Min SOC/BOL','Discharge','Daily EFC']} rows={report.critical} dense/><Note>The BESS remains at the observed full plateau of 223 MWh for 8,128 hours, or 92.8% of the annual record. Only 58 hours fall below 50% of the 225 MWh BOL limit.</Note></Section>}
function CRate(){return <Section title="Charge / discharge power and C-rate assessment" eyebrow="PCS envelope" icon="zap"><div className="metrics four"><Metric label="Design limit" value="0.25" unit="C"/><Metric label="Max charge" value="0.249" unit="C" tone="green"/><Metric label="Max discharge" value="0.182" unit="C" tone="amber"/><Metric label="Annual equivalent" value="0.0048" unit="C" tone="violet"/></div><BarChart title="C-rate compliance against 0.25C envelope" data={report.cRate} xKey="item" bars={[{key:'value',label:'C-rate',color:'#22c55e'}]}/><Note>The maximum observed charging power is 56.0 MW, equivalent to 0.249C, so it remains within the 0.25C / 56.25 MW PCS envelope.</Note></Section>}
function Throughput(){return <Section title="Energy throughput and operating state" eyebrow="Annual duty" icon="chart"><div className="two-col"><BarChart title="Monthly charge and discharge throughput" data={report.throughput} xKey="month" bars={[{key:'charge',label:'Charge MWh',color:'#22d3ee'},{key:'discharge',label:'Discharge MWh',color:'#f97316'}]}/><Donut title="Operating state time share" data={report.operatingState}/></div><Table columns={['Metric','Value']} rows={[['Annual charge throughput','9,394 MWh'],['Annual discharge throughput','9,394 MWh'],['EFC per year','41.75'],['EFC per day','0.114'],['Average discharge per day','25.7 MWh/day'],['Stable hours','8,035 h'],['Charging hours','347 h'],['Discharging hours','378 h']]}/></Section>}
function SOHRTE(){const rows=report.soh.map(r=>({year:r[0],soh:r[1],usable:r[2],orig:r[4],rte:r[5],delivered:r[6]})); return <Section title="SOH degradation, corrected RTEMV and EOL capacity" eyebrow="20-year calculation" icon="chart"><div className="metrics four"><Metric label="Year-20 SOH" value="76.04" unit="%" tone="amber"/><Metric label="Y20 usable" value="171.09" unit="MWh"/><Metric label="Y20 RTEMV" value="75.41" unit="%" tone="green"/><Metric label="Y20 delivered" value="129.01" unit="MWh" tone="red"/></div><div className="two-col"><LineChart title="SOH and usable capacity" data={rows} xKey="year" yMin={70} yMax={230} series={[{key:'usable',label:'Usable MWh',color:'#22d3ee'},{key:'soh',label:'SOH %',color:'#facc15'}]}/><LineChart title="Original RTE vs corrected RTEMV" data={rows} xKey="year" yMin={70} yMax={86} series={[{key:'orig',label:'Original RTE %',color:'#38bdf8'},{key:'rte',label:'Corrected RTEMV %',color:'#f97316'}]}/></div><div className="grid3"><Formula title="EOL capacity" formula="E_capacity,EOL = 225.00 MWh × 1.00 × 76.04%" result="171.09 MWh" note="Capacity loss vs SOL = 225.00 - 171.09 = 53.91 MWh."/><Formula title="MV delivered energy" formula="E_MV,y = Usable capacity_y × RTEMV_y / 100" result="129.01 MWh at Year 20"/><Formula title="EOL oversizing factor" formula="SOH20 × RTEMV20 = 0.7604 × 0.822098" result="0.625124" note="This factor is used for EOL delivered-energy sizing."/></div><Table dense columns={['Year','SOH %','Usable MWh','Capacity loss','Original RTE %','RTEMV %','Delivered MWh','RTE loss','Reduction vs SOL']} rows={report.soh}/></Section>}
function Loss(){return <Section title="MV-side RTE equation and loss-chain boundary" eyebrow="Boundary audit" icon="layers"><EnergyFlow/><div className="grid3"><Formula title="RTEMV definition" formula="RTEMV_y = E_discharge,MV,y / E_charge,MV,y" result="Round-trip efficiency at MV boundary"/><Formula title="Delivered MV energy" formula="MV delivered_y = Usable capacity_y × RTEMV_y / 100" result="Annual MV-side delivered energy"/><Formula title="RTE loss" formula="RTE loss_y = Usable capacity_y × (1 - RTEMV_y / 100)" result="Loss inside defined boundary"/></div><Table columns={['Loss element','Efficiency / treatment','Note']} rows={report.loss}/><Note warn>If the intended metric is one-way discharge energy only, do not apply full round-trip efficiency as a direct multiplier. This report follows the requested RTE recombination basis.</Note></Section>}
function ST5015(){const data=report.st5015.map(r=>({case:r[0], sol:r[6], y20:r[7], blocks:r[2]})); return <Section title="Sungrow ST5015 4-hour sizing and bulk oversizing" eyebrow="Configuration A" icon="battery"><div className="metrics four"><Metric label="Block energy" value="5.015" unit="MWh"/><Metric label="Block power" value="1.25" unit="MW" tone="green"/><Metric label="Base count" value="45" unit="blocks" tone="amber"/><Metric label="EOL count" value="72 / 80" unit="blocks" tone="violet"/></div><div className="two-col"><BarChart title="ST5015 sizing cases" data={data} xKey="case" bars={[{key:'sol',label:'SOL POI MWh',color:'#22d3ee'},{key:'y20',label:'Y20 POI MWh',color:'#22c55e'}]}/><div className="stack"><Formula title="Base SOL count" formula="CEILING(225 MWh / 5.015 MWh)" result="45 blocks" note="Installed DC energy = 45 × 5.015 = 225.675 MWh; installed power = 56.25 MW."/><Formula title="EOL 100% DoD count" formula="CEILING(360.03 MWh / 5.015 MWh)" result="72 blocks" note="Installed DC energy = 361.08 MWh; Year-20 POI ≈ 225.72 MWh."/></div></div><Table dense columns={['Case','Name','Blocks','BOL DC MWh','MW','DoD','SOL POI MWh','Y20 POI MWh','Interpretation']} rows={report.st5015}/></Section>}
function PT3(){const data=report.pt3.map(r=>({case:String(r[1]), sol:r[5], y20:r[7]})); return <Section title="PowerTitan 3.0 sizing and oversizing strategy" eyebrow="PowerTitan 3.0" icon="zap"><div className="metrics four"><Metric label="Block energy" value="6.904" unit="MWh"/><Metric label="Block power" value="1.726" unit="MW" tone="green"/><Metric label="BOD count" value="33" unit="blocks" tone="amber"/><Metric label="EOL count" value="53 / 58" unit="blocks" tone="violet"/></div><div className="two-col"><BarChart title="PowerTitan 3.0 delivered energy cases" data={data} xKey="case" bars={[{key:'sol',label:'SOL POI MWh',color:'#22d3ee'},{key:'y20',label:'Y20 POI MWh',color:'#22c55e'}]}/><div className="stack"><Formula title="Energy requirement blocks" formula="CEILING(225 MWh / 6.904 MWh per block)" result="33 blocks" note="Installed energy = 227.832 MWh; installed power = 56.96 MW."/><Formula title="EOL 90% DoD blocks" formula="CEILING(400.04 MWh / 6.904 MWh)" result="58 blocks" note="Installed energy = 400.43 MWh; Year-20 POI ≈ 225.22 MWh."/></div></div><Table dense columns={['Case','Blocks','Installed DC MWh','Effective DoD','Installed MW','SOL POI MWh','Y20 usable MWh','Y20 POI MWh']} rows={report.pt3}/></Section>}
function Compare(){const data=report.comparison.map(r=>({case:r[0].slice(0,22), st:Number(r[1].split(' ')[0]), pt3:Number(r[2].split(' ')[0])})); return <Section title="ST5015 4h versus PowerTitan 3.0" eyebrow="Comparison" icon="chart"><Table columns={['Design case','ST5015 4h basis','PowerTitan 3.0 basis','Difference']} rows={report.comparison}/><div className="two-col"><BarChart title="Block count comparison" data={data} xKey="case" bars={[{key:'st',label:'ST5015 blocks',color:'#38bdf8'},{key:'pt3',label:'PT3 blocks',color:'#22c55e'}]}/><div className="stack"><Note>For BOD-only 225 MWh / 56.25 MW, ST5015 requires 45 blocks, while PowerTitan 3.0 requires 33 blocks.</Note><Note>For 225 MWh delivered at the 33 kV MV POI in Year 20, PowerTitan 3.0 requires 53 blocks at 100% DoD or 58 blocks at 90% DoD.</Note><Note warn>The EOL delivered-energy target is different from the 225 MWh BOL battery-limit target. It must be clearly stated in the RFQ and warranty guarantee.</Note></div></div></Section>}
function QA(){return <Section title="QA flags, vendor inputs and RFQ readiness" eyebrow="Action list" icon="alert"><div className="qa-grid">{report.qa.map((r,i)=><div className="qa-card glass" key={r[0]}><div className="qa-icon"><Icon name={i===0?'alert':'check'}/></div><h3>{r[0]}</h3><p><b>Issue:</b> {r[1]}</p><p><b>Action:</b> {r[2]}</p></div>)}</div><div className="card glass"><h3>RFQ evidence checklist</h3><ul className="checklist">{['Certified ST5015 / PowerTitan 3.0 datasheets for 50 Hz project variant','RTE guarantee at 33 kV MV POI including auxiliaries and MV transformer losses','20-year SOH degradation table and warranty throughput limits','Ambient derating at 45–50°C and thermal model','Fire safety system, propagation test, gas detection and emergency response plan','MV transformer ratings, impedance, losses, cooling and oil containment','RMU / switchgear single-line diagram, relay philosophy and arc rating','EMS power limiting strategy for oversized block cases','Grid-forming / weak-grid / off-grid plant dynamic models','Layout, access roads, fire spacing and O&M replacement envelope'].map(x=><li key={x}>{x}</li>)}</ul></div></Section>}
function Note({children, warn=false}){return <div className={`note ${warn?'warn':''}`}><Icon name={warn?'alert':'check'}/><span>{children}</span></div>}

function renderTab(active){return {executive:<Executive/>, bod:<BOD/>, method:<Method/>, soc:<SOC/>, crate:<CRate/>, throughput:<Throughput/>, sohrte:<SOHRTE/>, loss:<Loss/>, st5015:<ST5015/>, pt3:<PT3/>, compare:<Compare/>, qa:<QA/>}[active] || <Executive/>;}

export default function App() {
  const [active, setActive] = useState('executive');
  const [menu, setMenu] = useState(false);
  const activeLabel = useMemo(() => tabs.find(t => t[0] === active)?.[1] || 'Executive', [active]);
  return (
    <div className="app">
      <header className="header">
        <button className="brand" onClick={() => setActive('executive')}>
          <span className="brand-icon"><Icon name="zap" /></span><span><b>BESS Complete Report</b><small>BOD · Sizing · Curves · Calculations</small></span>
        </button>
        <nav className="desktop-tabs">{tabs.map(([id,label])=><button key={id} className={active===id?'active':''} onClick={()=>setActive(id)}>{label}</button>)}</nav>
        <button className="menu-btn" onClick={()=>setMenu(true)}>☰</button>
      </header>
      {menu && <div className="mobile-menu"><button className="close" onClick={()=>setMenu(false)}>×</button>{tabs.map(([id,label])=><button key={id} className={active===id?'active':''} onClick={()=>{setActive(id);setMenu(false)}}>{label}</button>)}</div>}
      <main><div className="active-pill">Current tab: <b>{activeLabel}</b></div>{renderTab(active)}</main>
      <footer><b>Basis:</b> 225 MWh BOL · 0.25C · 56.25 MW PCS · 4h · 33 kV MV POI · 8,760-hour SOC profile · React/Vite Vercel-ready package.</footer>
    </div>
  );
}
