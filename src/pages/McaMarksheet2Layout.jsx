// A4 "Semester Performance Report" layout for MCA marksheet 2, styled after the institution's security-paper format:
// teal guilloche border, pale green-to-blue body, watermark text, blue footer band. Page 2 is the evaluation scheme.
// Inline styles and px sizes keep the screen preview and the html2canvas PDF identical. 794 x 1123 px = A4 at 96 dpi.
import React from 'react';

export const PAGE_W = 794, PAGE_H = 1123;
export const COLORS = {
  teal: '#4fb0c0', tealLight: '#e2f3f6', frame: '#b98aa9', blue: '#2f6db6', red: '#a8262c', gold: '#e9a23b',
  greenCell: 'rgba(226, 238, 213, 0.82)', blueCell: 'rgba(226, 238, 247, 0.6)', line: '#3b3b3b', ink: '#111111',
  bodyTop: '#eef5e3', bodyBottom: '#d9e9f7', band: '#cfe2f2', markPink: '#f0a5b3', markBlue: '#b4c9e6'
};
const svg = s => `url("data:image/svg+xml;utf8,${encodeURIComponent(s)}")`;
const GUILLOCHE = svg(`<svg xmlns='http://www.w3.org/2000/svg' width='26' height='26'><rect width='26' height='26' fill='${COLORS.tealLight}'/><g fill='none' stroke='${COLORS.teal}' stroke-width='0.9'><circle cx='13' cy='13' r='9.5'/><circle cx='0' cy='0' r='9.5'/><circle cx='26' cy='0' r='9.5'/><circle cx='0' cy='26' r='9.5'/><circle cx='26' cy='26' r='9.5'/><circle cx='13' cy='13' r='4.5'/><circle cx='0' cy='13' r='4.5'/><circle cx='26' cy='13' r='4.5'/></g></svg>`);
const WAVES = svg(`<svg xmlns='http://www.w3.org/2000/svg' width='140' height='18'><path d='M0 9 Q17.5 1 35 9 T70 9 T105 9 T140 9' stroke='#c9dfc0' fill='none' stroke-width='0.7'/><path d='M0 13 Q17.5 5 35 13 T70 13 T105 13 T140 13' stroke='#cde0ee' fill='none' stroke-width='0.5'/></svg>`);
const BAND = svg(`<svg xmlns='http://www.w3.org/2000/svg' width='22' height='22'><rect width='22' height='22' fill='${COLORS.band}'/><g stroke='#ffffff' stroke-width='1.1' fill='none' opacity='0.85'><path d='M0 11 L11 0 L22 11 L11 22 Z'/><circle cx='11' cy='11' r='3'/></g></svg>`);

const text = v => String(v ?? '').trim();
const dash = v => (text(v) ? v : '-');
export const credit = v => { const n = Number(v); return v === '' || v == null || !Number.isFinite(n) ? dash(v) : n.toFixed(1); };
const twoDp = v => { const n = Number(v); return v === '' || v == null || !Number.isFinite(n) ? dash(v) : (Number.isInteger(n) ? String(n) : n.toFixed(2)); };
const score = (grade, obtained, total) => text(grade) || (Number(total) ? `${dash(obtained)}/${total}` : '-');
export const issueDate = d => { const x = d ? new Date(d + 'T00:00:00') : new Date(); return Number.isNaN(x.getTime()) ? text(d) : `${String(x.getDate()).padStart(2, '0')}-${String(x.getMonth() + 1).padStart(2, '0')}-${x.getFullYear()}`; };
// Fit the institution name on one line in the header (about 440 px wide), between 20 and 34 px.
export const nameSize = name => Math.max(20, Math.min(34, Math.floor(440 / (Math.max(1, name.length) * 0.6))));
const headerFont = "Rockwell, 'Roboto Slab', 'Rockwell Extra Bold', Georgia, 'Times New Roman', serif";
const bodyFont = "Arial, Helvetica, sans-serif";

const cell = { border: `1px solid ${COLORS.line}`, padding: '6px 8px', fontSize: 13, fontWeight: 700, color: COLORS.ink, verticalAlign: 'middle' };
const table = { width: '100%', borderCollapse: 'collapse', position: 'relative', zIndex: 1, fontFamily: bodyFont };

function Watermark({ name }) {
  const label = text(name).toUpperCase() || 'INSTITUTION';
  return (
    <div aria-hidden style={{ position: 'absolute', inset: 0, overflow: 'hidden', zIndex: 0, pointerEvents: 'none' }}>
      {Array.from({ length: 30 }, (_, r) => (
        <div key={r} style={{ position: 'absolute', top: 250 + r * 29, left: r % 2 ? 160 : 0, whiteSpace: 'nowrap', fontFamily: bodyFont, fontSize: 11, fontWeight: 700, letterSpacing: 0.3, color: r % 2 ? COLORS.markBlue : COLORS.markPink, opacity: 0.75 }}>
          {Array.from({ length: 5 }, (_, i) => <span key={i} style={{ display: 'inline-block', width: 310 }}>{label}</span>)}
        </div>
      ))}
    </div>
  );
}

// Page 1: Semester Performance Report.
// Watermark settings with safe bounds: opacity 2-40 %, logo size 120-560 px.
export const watermarkOf = (settings = {}, logo = '') => ({
  text: settings.textwatermark !== false,
  logo: settings.logowatermark !== false,
  src: text(settings.watermarkurl) || logo,
  opacity: Math.min(0.4, Math.max(0.02, Number(settings.watermarkopacity) || 0.08)),
  size: Math.min(560, Math.max(120, Number(settings.watermarksize) || 300))
});

// Blockchain QR in the footer band: white rounded tile, clickable on screen; the PDF adds a link over data-ms2-qr.
function VerifyQr({ qr, url }) {
  if (!qr) return <div style={{ width: 1 }} />;
  const tile = (
    <div data-ms2-qr="1" style={{ textAlign: 'center', marginBottom: -2 }}>
      <div style={{ background: '#fff', padding: 4, borderRadius: 8, border: `1.5px solid ${COLORS.teal}`, boxShadow: '0 2px 6px rgba(47,109,182,.18)', display: 'inline-block', lineHeight: 0 }}>
        <img src={qr} alt="Blockchain verification QR code" style={{ width: 64, height: 64, display: 'block' }} />
      </div>
      <div style={{ fontSize: 8.5, fontWeight: 700, letterSpacing: 0.4, color: COLORS.blue, marginTop: 2, textTransform: 'uppercase' }}>Scan to verify on blockchain</div>
    </div>
  );
  return url ? <a href={url} target="_blank" rel="noopener noreferrer" style={{ textDecoration: 'none' }} title="Open the verified copy">{tile}</a> : tile;
}

export function MarksheetPage({ data, settings = {}, forPdf = false, qr = '', verifyUrl = '' }) {
  const rows = data?.rows || [], first = rows[0] || {}, student = data?.student || {}, summary = data?.summary || {}, mooc = data?.mooc || [], ins = data?.institution || {};
  const name = text(ins.institutionname) || text(ins.university) || 'Institution';
  const logo = text(ins.logolink), photo = text(student.photo || first.photo), cors = forPdf ? { crossOrigin: 'anonymous' } : {};
  const statement = text(data?.statementno) || text(first.statementno) || text(first.blockchainrecordid) || '-';
  const label = { ...cell, width: '25%', background: COLORS.greenCell, whiteSpace: 'nowrap' };
  const wm = watermarkOf(settings, logo);
  const value = { ...cell, background: COLORS.greenCell };
  return (
    <div data-ms2-page="1" style={{ width: PAGE_W, height: PAGE_H, position: 'relative', background: '#fff', overflow: 'hidden', boxSizing: 'border-box', color: COLORS.ink, fontFamily: bodyFont }}>
      <div style={{ position: 'absolute', inset: 18, backgroundImage: GUILLOCHE, borderRadius: 4 }} />
      <div style={{ position: 'absolute', inset: 40, background: `linear-gradient(180deg, ${COLORS.bodyTop} 0%, #f3f8f0 30%, ${COLORS.bodyBottom} 100%)`, border: `3px double ${COLORS.frame}`, overflow: 'hidden' }}>
        <div style={{ position: 'absolute', inset: 0, backgroundImage: WAVES, opacity: 0.9 }} />
        {wm.text && <Watermark name={name} />}
        {wm.logo && wm.src && <img {...cors} data-ms2-watermark="1" src={wm.src} alt="" style={{ position: 'absolute', left: '50%', top: 580 - wm.size / 2, width: wm.size, height: wm.size, marginLeft: -wm.size / 2, objectFit: 'contain', opacity: wm.opacity, zIndex: 0 }} />}
        <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 92, backgroundImage: BAND, opacity: 0.9 }} />
        <div style={{ position: 'relative', zIndex: 1, padding: '16px 20px 0' }}>
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
            <div style={{ width: 120, height: 118, display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 'none' }}>
              {logo && <img {...cors} src={logo} alt="Institution logo" style={{ maxWidth: 118, maxHeight: 116, objectFit: 'contain' }} />}
            </div>
            <div style={{ flex: 1, textAlign: 'center', minWidth: 0 }}>
              <div style={{ fontFamily: headerFont, fontWeight: 800, fontSize: nameSize(name), lineHeight: 1.1, whiteSpace: name.length > 44 ? 'normal' : 'nowrap', color: COLORS.blue, letterSpacing: -0.3 }}>{name}</div>
              {text(settings.tagline) && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 2 }}>
                  <div style={{ flex: 1, height: 4, background: COLORS.gold, borderRadius: 2 }} />
                  <div style={{ fontFamily: headerFont, fontWeight: 700, fontSize: 20, color: COLORS.red, whiteSpace: 'nowrap' }}>{settings.tagline}</div>
                </div>
              )}
              {text(ins.address) && <div style={{ fontSize: 13, marginTop: 8 }}>{ins.address}</div>}
              {text(settings.establishedline) && <div style={{ fontSize: 13, marginTop: 2 }}>{settings.establishedline}</div>}
              <div style={{ fontSize: 18, fontWeight: 800, marginTop: 8 }}>{text(settings.title) || 'Semester Performance Report'}</div>
            </div>
            <div style={{ width: 96, height: 112, flex: 'none', border: photo ? '1px solid #9aa' : 'none', background: photo ? '#fff' : 'transparent' }}>
              {photo && <img {...cors} src={photo} alt="Student" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />}
            </div>
          </div>

          <table style={{ ...table, marginTop: 14 }}>
            <tbody>
              <tr><td style={label}>Programme</td><td style={value} colSpan={3}>{dash(first.program || student.program)}</td></tr>
              <tr><td style={label}>Specialization</td><td style={value} colSpan={3}>{dash(first.specialization)}</td></tr>
              <tr><td style={label}>Enrollment No.</td><td style={{ ...value, width: '27%' }}>{dash(first.regno || student.regno)}</td><td style={{ ...label, width: '23%' }}>Old Enrollment No.</td><td style={value}>{dash(first.oldenrolmmentno)}</td></tr>
              <tr><td style={label}>Exam Period</td><td style={value}>{dash(first.exam)}</td><td style={label}>Semester</td><td style={value}>{dash(first.semester || student.semester)}</td></tr>
              <tr><td style={label}>Medium of Instruction</td><td style={value}>{dash(first.mediumofinstruction)}</td><td style={label}>ABC ID</td><td style={value}>{dash(first.abcid || student.abcid)}</td></tr>
              <tr><td style={label}>Name</td><td style={value} colSpan={3}>{dash(first.student || student.name)}</td></tr>
            </tbody>
          </table>

          <table style={{ ...table, marginTop: 8, border: `1px solid ${COLORS.line}`, background: COLORS.blueCell }}>
            <thead>
              <tr>{[['Course Code', '11%'], ['Course Title', '42%'], ['Credit', '9%'], ['CCE', '9%'], ['SEE(T)', '10%'], ['SEE(P)', '10%'], ['Grade', '9%']].map(([h, w]) => <th key={h} style={{ ...cell, width: w, textAlign: 'center', fontSize: 13.5, lineHeight: 1.2 }}>{h}</th>)}</tr>
            </thead>
            <tbody>
              {rows.map((r, i) => {
                const td = { ...cell, borderTop: 0, borderBottom: i === rows.length - 1 ? cell.border : 0, padding: '7px 6px', textAlign: 'center' };
                return (
                  <tr key={r._id || `${r.coursecode}-${i}`}>
                    <td style={{ ...td, textAlign: 'left' }}>{dash(r.coursecode)}</td>
                    <td style={{ ...td, textAlign: 'left' }}>{dash(r.course)}</td>
                    <td style={td}>{credit(r.credit)}</td>
                    <td style={td}>{score(r.ccegrade, r.cceobtained, r.ccetotal)}</td>
                    <td style={td}>{score(r.seetheorygrade, r.seetheoryobtained, r.seetheorytotal)}</td>
                    <td style={td}>{score(r.seepracticalgrade, r.seepracticalobtained, r.seepracticaltotal)}</td>
                    <td style={td}>{dash(r.overallgrade)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          <table style={{ ...table, marginTop: 8, background: COLORS.blueCell }}>
            <tbody>
              <tr><td colSpan={4} style={{ ...cell, textAlign: 'center' }}>Semester Performance Index</td></tr>
              <tr>
                <td style={{ ...cell, textAlign: 'center' }}>Credits Offered : {twoDp(summary.creditsOffered)}</td>
                <td style={{ ...cell, textAlign: 'center' }}>Credits Earned : {twoDp(summary.creditsEarned)}</td>
                <td style={{ ...cell, textAlign: 'center' }}>Grade Points Earned (G) : {twoDp(summary.gradePointsEarned)}</td>
                <td style={{ ...cell, textAlign: 'center' }}>SPI : {twoDp(summary.spi)}</td>
              </tr>
            </tbody>
          </table>

          {(mooc.length > 0 || settings.showEmptyMooc) && (
            <table style={{ ...table, marginTop: 8, background: COLORS.blueCell }}>
              <thead><tr><th style={{ ...cell, width: '45%' }}># MOOC Course Title</th><th style={{ ...cell, width: '21%' }}>Platform</th><th style={cell}>University Name</th></tr></thead>
              <tbody>
                {mooc.length ? mooc.map((m, i) => (
                  <tr key={m._id || i}><td style={cell}>{dash(m.valueaddedcourse)}</td><td style={{ ...cell, textAlign: 'center' }}>{dash(m.provider)}</td><td style={{ ...cell, textAlign: 'center' }}>{dash(m.universityname || m.department)}</td></tr>
                )) : <tr><td colSpan={3} style={{ ...cell, textAlign: 'center' }}>-</td></tr>}
              </tbody>
            </table>
          )}

          <table style={{ ...table, marginTop: 8, background: COLORS.blueCell }}>
            <tbody><tr><td style={{ ...cell, width: '50%', textAlign: 'center' }}>Result : {dash(summary.result)}</td><td style={{ ...cell, textAlign: 'center' }}>Class : {dash(summary.classassigned)}</td></tr></tbody>
          </table>

          <div style={{ position: 'relative', zIndex: 1, marginTop: 14, fontSize: 13.5, fontWeight: 700, lineHeight: 1.75 }}>
            {(settings.notes || []).filter(n => text(n)).map((n, i) => <div key={i}>{n}</div>)}
            <div style={{ marginTop: 4 }}>Date of issue : {issueDate(settings.issuedate)}</div>
          </div>
        </div>
        <div style={{ position: 'absolute', left: 0, right: 0, bottom: 10, zIndex: 2, display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', padding: '0 64px 0 72px', fontSize: 13.5, fontWeight: 700 }}>
          <div style={{ flex: 1, minWidth: 0, paddingRight: 12 }}>Statement No. : <span style={statement.length > 14 ? { display: 'block', fontSize: 11.5, letterSpacing: 0.3, marginTop: 1 } : {}}>{statement}</span></div>
          <VerifyQr qr={qr} url={forPdf ? '' : verifyUrl} />
          <div style={{ flex: 1, minWidth: 0, display: 'flex', justifyContent: 'flex-end', paddingLeft: 12 }}><div style={{ textAlign: 'center', minWidth: 150 }}>
            {text(settings.signatureurl) ? <img {...cors} src={settings.signatureurl} alt="Signature" style={{ height: 46, maxWidth: 180, objectFit: 'contain', display: 'block', margin: '0 auto 2px' }} /> : <div style={{ height: 48 }} />}
            <div>{text(settings.signatorytitle) || 'Registrar'}</div>
          </div></div>
        </div>
      </div>
    </div>
  );
}

// Page 2: evaluation scheme built from the chosen grading template and class rules.
export function EvaluationPage({ grades = [], classes = [], settings = {} }) {
  const th = { border: '2px solid #111', padding: '4px 10px', fontSize: 14, fontWeight: 700 };
  const td = { border: '1.5px solid #111', padding: '3px 10px', fontSize: 14, fontWeight: 700 };
  const lowest = grades[grades.length - 1];
  return (
    <div data-ms2-page="2" style={{ width: PAGE_W, height: PAGE_H, position: 'relative', background: '#fff', boxSizing: 'border-box', padding: '40px 48px', fontFamily: "Calibri, Carlito, Arial, sans-serif", color: '#111' }}>
      <div style={{ border: '2px solid #111', height: '100%', boxSizing: 'border-box', padding: '28px 52px' }}>
        <div style={{ textAlign: 'center', fontSize: 22, fontWeight: 700, marginBottom: 18 }}>EVALUATION SCHEME</div>
        <p style={{ fontSize: 14.5, lineHeight: 1.6, textAlign: 'justify', margin: '0 0 18px' }}>{settings.evaluationintro}</p>
        {grades.length > 0 && (
          <table style={{ borderCollapse: 'collapse', margin: '0 auto 22px', minWidth: 420, textAlign: 'center' }}>
            <thead><tr><th colSpan={2} style={th}>Percentage</th><th style={th}>Grade Point</th><th style={th}>Grade</th></tr></thead>
            <tbody>
              {grades.map((g, i) => (
                <tr key={i}>
                  {g === lowest && Number(g.frommarks) <= 0
                    ? <td colSpan={2} style={td}>less than {Number(g.tomarks) + 1 || g.tomarks}</td>
                    : <><td style={{ ...td, textAlign: 'left' }}>{g.frommarks}</td><td style={{ ...td, textAlign: 'right' }}>{g.tomarks}</td></>}
                  <td style={td}>{g.gradepoint}</td><td style={td}>{g.grade}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <p style={{ fontSize: 14.5, lineHeight: 1.6, textAlign: 'justify', margin: '0 0 8px' }}>{settings.spitext}</p>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, margin: '10px 0 14px', fontSize: 20, fontWeight: 700 }}>
          <span>SPI =</span>
          <span style={{ display: 'inline-flex', flexDirection: 'column', alignItems: 'center', fontFamily: "'Times New Roman', serif", fontStyle: 'italic', fontWeight: 400, fontSize: 21 }}>
            <span style={{ padding: '0 6px' }}>&Sigma;<sub>i=1</sub><sup>n</sup> C<sub>i</sub>G<sub>i</sub></span>
            <span style={{ borderTop: '1.5px solid #111', padding: '0 6px' }}>&Sigma;<sub>i=1</sub><sup>n</sup> C<sub>i</sub></span>
          </span>
        </div>
        {(settings.schemenotes || []).filter(n => text(n)).map((n, i) => <p key={i} style={{ fontSize: 14.5, lineHeight: 1.5, margin: '10px 0' }}>{n}</p>)}
        {classes.length > 0 && (
          <div style={{ fontSize: 15.5, marginTop: 14, lineHeight: 1.7 }}>
            <div>Class as per SPI / CGPA are given below</div>
            {classes.map((c, i) => <div key={i} style={{ paddingLeft: 10 }}><span style={{ display: 'inline-block', minWidth: 120 }}>{c.fromsgpa} to {c.tosgpa} :</span> {c.classassigned}</div>)}
          </div>
        )}
        {(settings.abbreviations || []).some(a => text(a)) && (
          <div style={{ fontSize: 15.5, marginTop: 22, lineHeight: 1.5 }}>
            <div style={{ fontWeight: 700 }}>Abbreviations</div>
            {settings.abbreviations.filter(a => text(a)).map((a, i) => <div key={i}>{a}</div>)}
          </div>
        )}
      </div>
    </div>
  );
}

export function MarksheetDocument({ data, settings, scheme, forPdf = false, qr = '', verifyUrl = '' }) {
  return (
    <div>
      <MarksheetPage data={data} settings={settings} forPdf={forPdf} qr={qr} verifyUrl={verifyUrl} />
      {settings?.showevaluation && <EvaluationPage grades={scheme?.grades || []} classes={scheme?.classes || []} settings={settings} />}
    </div>
  );
}
