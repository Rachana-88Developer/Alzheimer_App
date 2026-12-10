import { useState, useEffect, useRef } from 'react'
import { useNavigate, useParams, useSearchParams, Link } from 'react-router-dom'
import { apiGet, apiPost, fetchPatientMRIs, uploadMRI } from '../api'

// ── Inline MRI section: select existing scan OR upload a new one ─────────────
function MriSection({ patientId, mriScans, setMriScans, selectedMriId, setSelectedMriId }) {
  const [showUpload, setShowUpload] = useState(false)
  const [uploadFile, setUploadFile] = useState(null)
  const [uploading, setUploading] = useState(false)
  const [uploadError, setUploadError] = useState('')
  const [uploadSuccess, setUploadSuccess] = useState('')
  const [dragOver, setDragOver] = useState(false)
  const fileRef = useRef()

  function handleDrop(e) {
    e.preventDefault()
    setDragOver(false)
    const f = e.dataTransfer.files[0]
    if (f) { setUploadFile(f); setUploadError('') }
  }

  async function handleUpload(e) {
    e.preventDefault()
    if (!uploadFile) return setUploadError('Please select an MRI image file.')
    setUploading(true)
    setUploadError('')
    setUploadSuccess('')
    try {
      const res = await uploadMRI(patientId, uploadFile)
      setMriScans(prev => [...prev, res])
      setSelectedMriId(res.id)
      setUploadSuccess(
        `✅ Scan uploaded & analysed: "${res.filename}" — ${res.predicted_stage} (${res.confidence_score}% confidence). It is now selected below.`
      )
      setShowUpload(false)
      setUploadFile(null)
      if (fileRef.current) fileRef.current.value = ''
    } catch (err) {
      setUploadError(err.message)
    } finally {
      setUploading(false)
    }
  }

  return (
    <div style={{ marginBottom: 24, padding: 18, background: '#f1f5f9', borderRadius: 10, border: '1px solid #e2e8f0' }}>
      <label style={{ fontWeight: 700, display: 'block', marginBottom: 8, color: '#1e293b', fontSize: 14 }}>
        🧠 Link MRI Brain Scan <span style={{ color: '#64748b', fontWeight: 400 }}>(Optional — Fuses Deep Learning Model)</span>
      </label>

      {/* Existing-scan dropdown */}
      <select
        value={selectedMriId}
        onChange={(e) => setSelectedMriId(e.target.value)}
        className="input-select"
        style={{ marginBottom: 10 }}
      >
        <option value="">-- No Attached MRI Scan (Tabular Cognitive Staging Only) --</option>
        {mriScans.map(scan => (
          <option key={scan.id} value={scan.id}>
            Scan #{scan.id}: {scan.filename} ({scan.predicted_stage} - {scan.confidence_score}% Confidence)
          </option>
        ))}
      </select>

      {/* Toggle upload panel */}
      <button
        type="button"
        onClick={() => { setShowUpload(v => !v); setUploadError(''); setUploadSuccess('') }}
        style={{
          display: 'inline-flex', alignItems: 'center', gap: 6,
          padding: '7px 16px', fontSize: 13, fontWeight: 600,
          borderRadius: 8, border: '1.5px dashed #6366f1',
          background: showUpload ? '#eef2ff' : 'white',
          color: '#6366f1', cursor: 'pointer',
          transition: 'all 0.2s', marginBottom: showUpload ? 12 : 0
        }}
      >
        📎 {showUpload ? '✕ Cancel Upload' : 'Upload New MRI Scan'}
      </button>

      {/* Upload panel */}
      {showUpload && (
        <form
          onSubmit={handleUpload}
          style={{
            background: 'white', border: '1.5px solid #c7d2fe',
            borderRadius: 10, padding: '18px 20px', marginTop: 4
          }}
        >
          <p style={{ margin: '0 0 12px', fontSize: 13, color: '#475569' }}>
            Supported formats: <strong>PNG, JPG, JPEG, DICOM (.dcm)</strong>. The scan will be AI-analysed immediately after upload.
          </p>

          {/* Drag-and-drop / click area */}
          <label
            htmlFor="mri-file-input"
            onDragOver={(e) => { e.preventDefault(); setDragOver(true) }}
            onDragLeave={() => setDragOver(false)}
            onDrop={handleDrop}
            style={{
              display: 'flex', flexDirection: 'column', alignItems: 'center',
              justifyContent: 'center', gap: 8, padding: '28px 16px',
              borderRadius: 10, cursor: 'pointer', transition: 'all 0.2s',
              border: `2px dashed ${dragOver ? '#4f46e5' : uploadFile ? '#6366f1' : '#94a3b8'}`,
              background: dragOver ? '#e0e7ff' : uploadFile ? '#eef2ff' : '#f8fafc',
              marginBottom: 14
            }}
          >
            <span style={{ fontSize: 42 }}>🧠</span>
            <span style={{ fontWeight: 600, color: uploadFile ? '#4f46e5' : '#64748b', fontSize: 14, textAlign: 'center' }}>
              {uploadFile
                ? uploadFile.name
                : dragOver
                  ? 'Drop it here!'
                  : 'Click to select or drag & drop MRI image'}
            </span>
            {uploadFile && (
              <span style={{ fontSize: 12, color: '#6366f1', background: '#e0e7ff', padding: '2px 10px', borderRadius: 20 }}>
                {(uploadFile.size / 1024).toFixed(1)} KB
              </span>
            )}
            {!uploadFile && (
              <span style={{ fontSize: 12, color: '#94a3b8' }}>PNG · JPG · DCM</span>
            )}
            <input
              id="mri-file-input"
              ref={fileRef}
              type="file"
              accept=".dcm,.dicom,.png,.jpg,.jpeg"
              style={{ display: 'none' }}
              onChange={(e) => { setUploadFile(e.target.files[0]); setUploadError('') }}
            />
          </label>

          {uploadFile && (
            <button
              type="button"
              onClick={() => { setUploadFile(null); if (fileRef.current) fileRef.current.value = '' }}
              style={{ fontSize: 12, color: '#ef4444', background: 'none', border: 'none', cursor: 'pointer', marginBottom: 10 }}
            >
              ✕ Remove selected file
            </button>
          )}

          {uploadError && (
            <div className="error-alert" style={{ marginBottom: 12 }}>{uploadError}</div>
          )}

          <button
            type="submit"
            disabled={uploading || !uploadFile}
            className="btn btn-primary"
            style={{ width: '100%', opacity: (!uploadFile || uploading) ? 0.65 : 1, fontSize: 14 }}
          >
            {uploading ? '⏳ Uploading & Running AI Analysis...' : '🚀 Upload & Analyse MRI Scan'}
          </button>
        </form>
      )}

      {/* Success banner after upload */}
      {uploadSuccess && (
        <div style={{
          marginTop: 10, padding: '10px 14px', borderRadius: 8,
          background: '#f0fdf4', border: '1px solid #86efac',
          color: '#166534', fontSize: 13, fontWeight: 500, lineHeight: 1.5
        }}>
          {uploadSuccess}
        </div>
      )}

      <span style={{ fontSize: 12, color: '#64748b', display: 'block', marginTop: 8 }}>
        If no scan is attached, the assessment accurately evaluates tabular instruments without synthetic placeholders.
      </span>
    </div>
  )
}

// ── Main Assessment page ─────────────────────────────────────────────────────
export default function Assessment() {
  const { id } = useParams()
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const queryMriId = searchParams.get('mri_id')

  const [patient, setPatient] = useState(null)
  const [form, setForm] = useState({
    mmse_score: '',
    moca_score: '',
    adl_score: '',
    behaviour_score: '',
    language_score: '',
    attention_score: '',
    executive_score: '',
    mri_atrophy: '',
    voice_biomarker: '',
  })
  const [mriScans, setMriScans] = useState([])
  const [selectedMriId, setSelectedMriId] = useState(queryMriId || '')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    // Fetch patient info for clinical context
    apiGet(`/api/patients/${id}`)
      .then(setPatient)
      .catch(() => {})

    fetchPatientMRIs(id)
      .then(scans => {
        setMriScans(scans)
        if (queryMriId) {
          setSelectedMriId(queryMriId)
        } else if (scans.length > 0) {
          setSelectedMriId(scans[0].id)
        }
      })
      .catch(() => {})
  }, [id, queryMriId])

  function update(k, v) { setForm({ ...form, [k]: v }) }

  function fillDemo() {
    setForm({
      mmse_score: '22',
      moca_score: '20',
      adl_score: '25',
      behaviour_score: '15',
      language_score: '20',
      attention_score: '25',
      executive_score: '30',
      mri_atrophy: '0.35',
      voice_biomarker: '0.20',
    })
    setError('')
  }

  async function submit(e) {
    e.preventDefault()
    setError('')

    const mmse = Number(form.mmse_score)
    if (form.mmse_score === '' || isNaN(mmse) || mmse < 0 || mmse > 30) {
      return setError('MMSE Score is required and must be between 0 and 30.')
    }

    const moca = Number(form.moca_score)
    if (form.moca_score === '' || isNaN(moca) || moca < 0 || moca > 30) {
      return setError('MoCA Score is required and must be between 0 and 30.')
    }

    const adl = Number(form.adl_score)
    if (form.adl_score === '' || isNaN(adl) || adl < 0 || adl > 100) {
      return setError('ADL/IADL Impairment Score is required and must be between 0 and 100.')
    }

    setSubmitting(true)
    try {
      const payload = {
        mmse_score: mmse,
        moca_score: moca,
        adl_score: adl,
        behaviour_score: Number(form.behaviour_score || 0),
        language_score: Number(form.language_score || 0),
        attention_score: Number(form.attention_score || 0),
        executive_score: Number(form.executive_score || 0),
        mri_atrophy: Number(form.mri_atrophy || 0),
        voice_biomarker: Number(form.voice_biomarker || 0),
      }
      if (selectedMriId) {
        payload.mri_scan_id = Number(selectedMriId)
      }
      const a = await apiPost(`/api/patients/${id}/assessments`, payload)
      navigate(`/assessments/${a.id}`)
    } catch (err) {
      setError(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="container">
      {/* Patient Clinical Context Card */}
      {patient && (
        <div className="card" style={{ backgroundColor: '#f8fafc', borderColor: '#cbd5e1', padding: '16px 20px', marginBottom: 20 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <span style={{ fontSize: 12, color: '#64748b', fontWeight: 600, textTransform: 'uppercase' }}>Active Patient Profile</span>
              <h2 style={{ margin: '4px 0 2px', color: '#0f172a' }}>{patient.full_name} (#{patient.id})</h2>
              <span style={{ fontSize: 13, color: '#475569' }}>
                Age: <strong>{patient.age} yrs</strong> • Gender: <strong>{patient.gender}</strong> • Education: <strong>{patient.education_years} yrs</strong>
              </span>
            </div>
            <Link to="/patients" className="btn btn-secondary" style={{ fontSize: 12, padding: '6px 12px' }}>
              ← Back to Patients
            </Link>
          </div>
        </div>
      )}

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <div>
          <h1>Clinical Assessment &amp; Multimodal Staging</h1>
          <p className="subtitle">Enter verified clinical cognitive instruments (Inputs start unpopulated)</p>
        </div>
        <button type="button" onClick={fillDemo} className="btn btn-secondary" style={{ fontSize: 13 }}>
          ⚡ Load Sample Clinical Scores
        </button>
      </div>

      <div className="card shadow-glow">
        <form onSubmit={submit}>

          {/* ── MRI Section (select or upload) ─────────────────────────── */}
          <MriSection
            patientId={id}
            mriScans={mriScans}
            setMriScans={setMriScans}
            selectedMriId={selectedMriId}
            setSelectedMriId={setSelectedMriId}
          />

          <h3 style={{ fontSize: 15, margin: '16px 0 8px', color: '#1e293b' }}>1. Primary Validated Cognitive Scales *</h3>
          <div className="grid2">
            <div className="form-group">
              <label>MMSE Cognitive Score (0 - 30) *</label>
              <input
                type="number"
                min="0"
                max="30"
                step="1"
                placeholder="0 - 30 (e.g. 24)"
                value={form.mmse_score}
                onChange={(e) => update('mmse_score', e.target.value)}
                className="input-field"
                required
              />
              <span style={{ fontSize: 11, color: '#64748b' }}>Normal: 27-30 | Mild Impairment: 20-26 | Dementia: &lt;20</span>
            </div>

            <div className="form-group">
              <label>MoCA Cognitive Score (0 - 30) *</label>
              <input
                type="number"
                min="0"
                max="30"
                step="1"
                placeholder="0 - 30 (e.g. 22)"
                value={form.moca_score}
                onChange={(e) => update('moca_score', e.target.value)}
                className="input-field"
                required
              />
              <span style={{ fontSize: 11, color: '#64748b' }}>Normal: 26-30 | MCI Threshold: &lt;26</span>
            </div>
          </div>

          <h3 style={{ fontSize: 15, margin: '20px 0 8px', color: '#1e293b' }}>2. Functional Independence (ADL / IADL) *</h3>
          <div className="form-group">
            <label>Activities of Daily Living Impairment (0 - 100) *</label>
            <input
              type="number"
              min="0"
              max="100"
              step="1"
              placeholder="0 (Fully independent) to 100 (Fully dependent)"
              value={form.adl_score}
              onChange={(e) => update('adl_score', e.target.value)}
              className="input-field"
              required
            />
          </div>

          <h3 style={{ fontSize: 15, margin: '20px 0 8px', color: '#1e293b' }}>3. Neuropsychiatric &amp; Domain Deficits (Optional Scales, 0 - 100)</h3>
          <div className="grid2">
            <div className="form-group">
              <label>Behavioural Symptoms (0 - 100)</label>
              <input type="number" min="0" max="100" placeholder="0 - 100" value={form.behaviour_score} onChange={(e) => update('behaviour_score', e.target.value)} />
            </div>
            <div className="form-group">
              <label>Language Impairment (0 - 100)</label>
              <input type="number" min="0" max="100" placeholder="0 - 100" value={form.language_score} onChange={(e) => update('language_score', e.target.value)} />
            </div>
            <div className="form-group">
              <label>Attention Deficit (0 - 100)</label>
              <input type="number" min="0" max="100" placeholder="0 - 100" value={form.attention_score} onChange={(e) => update('attention_score', e.target.value)} />
            </div>
            <div className="form-group">
              <label>Executive Dysfunction (0 - 100)</label>
              <input type="number" min="0" max="100" placeholder="0 - 100" value={form.executive_score} onChange={(e) => update('executive_score', e.target.value)} />
            </div>
          </div>

          {error && <div className="error-alert" style={{ marginTop: 16 }}>{error}</div>}
          <div style={{ marginTop: 24 }}>
            <button className="btn btn-primary btn-lg" type="submit" disabled={submitting}>
              {submitting ? 'Running Clinical CDSS Prediction...' : '⚡ Run CDSS Staging & SHAP Analysis →'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
