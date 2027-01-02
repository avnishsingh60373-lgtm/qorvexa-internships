'use client';

import { useEffect, useRef, useState } from 'react';
import AdminShell from '../../../components/AdminShell';
import { UploadIndicator } from '../../../components/MotionPrimitives';
import { apiFetch, API_BASE, UPLOADS_BASE } from '../../../lib/api';

export default function AdminSettingsPage() {
  const [form, setForm] = useState({
    upiId: '',
    feeInr: 59,
    manualReview: false,
    autoInspect: true,
    showComplimentaryPublicly: false,
    razorpayEnabled: false,
    contactEmail: '',
    accreditationText: '',
    siteTitle: 'Qorvexa Internships',
    defaultMetaDescription: '',
    googleSiteVerification: '',
    announcementEnabled: false,
    announcementText: '',
    signatoryName: '',
    signatoryTitle: 'Founder & Program Head',
    certificateTheme: 'navy',
  });
  const [razorpayKeysConfigured, setRazorpayKeysConfigured] = useState(false);
  const [upiQrPath, setUpiQrPath] = useState('');
  const [signaturePath, setSignaturePath] = useState('');
  const [sigPreviewVersion, setSigPreviewVersion] = useState(0);
  const [sigPreviewUrl, setSigPreviewUrl] = useState('');
  const [qrFile, setQrFile] = useState(null);
  const [sigFile, setSigFile] = useState(null);
  const [uploadingQr, setUploadingQr] = useState(false);
  const [uploadingSig, setUploadingSig] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [team, setTeam] = useState(null);
  const [coAdminForm, setCoAdminForm] = useState({ name: '', email: '' });
  const [teamBusy, setTeamBusy] = useState(false);
  const [pwForm, setPwForm] = useState({
    currentPassword: '',
    otp: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [pwOtpSent, setPwOtpSent] = useState(false);
  const [pwBusy, setPwBusy] = useState(false);
  const [pwMsg, setPwMsg] = useState('');
  const [pwErr, setPwErr] = useState('');
  const pwOtpRef = useRef(null);

  useEffect(() => {
    if (pwOtpSent) {
      pwOtpRef.current?.focus();
    }
  }, [pwOtpSent]);

  async function handleRequestPasswordOtp(e) {
    e.preventDefault();
    setPwBusy(true);
    setPwMsg('');
    setPwErr('');
    try {
      const res = await apiFetch('/admin/password/request-otp', {
        method: 'POST',
        body: JSON.stringify({ currentPassword: pwForm.currentPassword }),
      });
      setPwOtpSent(true);
      setPwMsg(res.message || 'Verification OTP sent to your Main Admin email.');
    } catch (error) {
      setPwErr(error.message);
    } finally {
      setPwBusy(false);
    }
  }

  async function handleConfirmPasswordChange(e) {
    e.preventDefault();
    setPwMsg('');
    setPwErr('');
    if (pwForm.newPassword.length < 8) {
      setPwErr('New password must be at least 8 characters.');
      return;
    }
    if (pwForm.newPassword !== pwForm.confirmPassword) {
      setPwErr('New password and confirm password do not match.');
      return;
    }
    setPwBusy(true);
    try {
      const res = await apiFetch('/admin/password/confirm', {
        method: 'POST',
        body: JSON.stringify({
          currentPassword: pwForm.currentPassword,
          otp: pwForm.otp.trim(),
          newPassword: pwForm.newPassword,
        }),
      });
      setPwMsg(res.message || 'Admin password updated successfully.');
      setPwForm({ currentPassword: '', otp: '', newPassword: '', confirmPassword: '' });
      setPwOtpSent(false);
    } catch (error) {
      setPwErr(error.message);
    } finally {
      setPwBusy(false);
    }
  }

  async function loadTeam() {
    try {
      const t = await apiFetch('/admin/team');
      setTeam(t);
    } catch {
      setTeam(null);
    }
  }

  async function loadSettings() {
    try {
      const d = await apiFetch('/admin/settings');
      const s = d.settings;
      setForm({
        upiId: s.upiId || '',
        feeInr: s.feeInr ?? 59,
        manualReview: Boolean(s.manualReview),
        autoInspect: s.autoInspect !== false,
        showComplimentaryPublicly: Boolean(s.showComplimentaryPublicly),
        razorpayEnabled: Boolean(s.razorpayEnabled),
        contactEmail: s.contactEmail || '',
        accreditationText: s.accreditationText || '',
        siteTitle: s.siteTitle || 'Qorvexa Internships',
        defaultMetaDescription: s.defaultMetaDescription || '',
        googleSiteVerification: s.googleSiteVerification || '',
        announcementEnabled: Boolean(s.announcementEnabled),
        announcementText: s.announcementText || '',
        signatoryName: /^as\s*\.?\s*rathore$/i.test(String(s.signatoryName || '').trim())
          ? ''
          : s.signatoryName || '',
        signatoryTitle: s.signatoryTitle || 'Founder & Program Head',
        certificateTheme: s.certificateTheme || 'navy',
      });
      setRazorpayKeysConfigured(Boolean(d.razorpayKeysConfigured));
      setUpiQrPath(s.upiQrPath || '');
      setSignaturePath(s.signaturePath || '');
    } catch (e) {
      setErr(e.message);
    }
  }

  useEffect(() => {
    loadSettings();
    loadTeam();
  }, []);

  useEffect(() => {
    let active = true;
    let objectUrl = '';
    fetch(`${API_BASE}/admin/settings/signature-preview?v=${sigPreviewVersion}`, {
      credentials: 'include',
    })
      .then((res) => (res.ok ? res.blob() : null))
      .then((blob) => {
        if (!active || !blob) return;
        objectUrl = URL.createObjectURL(blob);
        setSigPreviewUrl(objectUrl);
      })
      .catch(() => {});
    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [sigPreviewVersion]);

  async function handleCreateCoAdmin(e) {
    e.preventDefault();
    setMsg('');
    setErr('');
    setTeamBusy(true);
    try {
      const res = await apiFetch('/admin/co-admin', {
        method: 'POST',
        body: JSON.stringify(coAdminForm),
      });
      setCoAdminForm({ name: '', email: '' });
      setMsg(res.message);
      await loadTeam();
    } catch (e2) {
      setErr(e2.message);
    } finally {
      setTeamBusy(false);
    }
  }

  async function handleRemoveCoAdmin() {
    if (!window.confirm('Remove the Co-Admin account and revoke their access immediately?')) return;
    setMsg('');
    setErr('');
    setTeamBusy(true);
    try {
      const res = await apiFetch('/admin/co-admin', { method: 'DELETE' });
      setMsg(res.message);
      await loadTeam();
    } catch (e2) {
      setErr(e2.message);
    } finally {
      setTeamBusy(false);
    }
  }

  async function handleSaveSettings(e) {
    e.preventDefault();
    setMsg('');
    setErr('');
    try {
      const res = await apiFetch('/admin/settings', {
        method: 'PUT',
        body: JSON.stringify({ ...form, feeInr: Number(form.feeInr) }),
      });
      setMsg(res.message);
    } catch (e2) {
      setErr(e2.message);
    }
  }

  async function handleUploadQr(e) {
    e.preventDefault();
    if (!qrFile) return;
    setUploadingQr(true);
    setMsg('');
    setErr('');
    try {
      const fd = new FormData();
      fd.append('qr', qrFile);
      const res = await apiFetch('/admin/settings/upload-qr', { method: 'POST', body: fd });
      setUpiQrPath(res.upiQrPath);
      setQrFile(null);
      setMsg(res.message);
    } catch (e2) {
      setErr(e2.message);
    } finally {
      setUploadingQr(false);
    }
  }

  async function handleUploadSignature(e) {
    e.preventDefault();
    if (!sigFile) return;
    setUploadingSig(true);
    setMsg('');
    setErr('');
    try {
      const fd = new FormData();
      fd.append('signature', sigFile);
      const res = await apiFetch('/admin/settings/upload-signature', { method: 'POST', body: fd });
      setSignaturePath(res.signaturePath);
      setSigPreviewVersion((v) => v + 1);
      setSigFile(null);
      setMsg(res.message);
    } catch (e2) {
      setErr(e2.message);
    } finally {
      setUploadingSig(false);
    }
  }

  return (
    <AdminShell>
      <div className="max-w-2xl mx-auto space-y-6">
        <h1 className="text-2xl font-bold">Platform Settings</h1>

        {err && <p className="text-sm text-red-600 bg-red-50 border border-red-200 p-3 rounded">{err}</p>}
        {msg && <p className="text-sm text-green-700 bg-green-50 border border-green-200 p-3 rounded">{msg}</p>}

        {/* Admin Team & Co-Admin Hard Limit Card */}
        {team && (
          <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4 text-sm shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-bold text-base text-[#0a1526]">Admin Team Access (Strict Limit: 2 Max)</h2>
                <p className="text-xs text-slate-500">
                  1 Main Admin Gmail + max 1 Co-Admin Gmail. Both use the same User ID (<span className="font-mono">{team.sharedUserId}</span>) &amp; Password — their Gmail determines their role &amp; OTP.
                </p>
              </div>
              <span
                className={`px-3 py-1 rounded-full text-xs font-bold ${
                  team.usedSlots >= team.maxAdmins
                    ? 'bg-rose-100 text-rose-800 border border-rose-200'
                    : 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                }`}
              >
                {team.usedSlots} / {team.maxAdmins} Slots Used
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* Main Admin Slot */}
              <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-3.5 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-amber-800">Slot 1 • Main Admin</span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-200/70 text-amber-900">Protected</span>
                </div>
                {team.mainAdmin ? (
                  <>
                    <p className="font-bold text-[#0a1526]">{team.mainAdmin.name}</p>
                    <p className="text-xs font-mono text-slate-600">{team.mainAdmin.userId}</p>
                    <p className="text-xs text-slate-500">{team.mainAdmin.emailMasked || 'No Gmail linked'}</p>
                  </>
                ) : (
                  <p className="text-xs text-slate-500">Not configured</p>
                )}
              </div>

              {/* Single Co-Admin Slot */}
              <div className="rounded-xl border border-cyan-200 bg-cyan-50/40 p-3.5 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-cyan-900">Slot 2 • Co-Admin</span>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      team.coAdmin ? 'bg-indigo-100 text-indigo-800' : 'bg-slate-200 text-slate-700'
                    }`}
                  >
                    {team.coAdmin ? 'Filled (Locked)' : 'Open (1 left)'}
                  </span>
                </div>
                {team.coAdmin ? (
                  <>
                    <p className="font-bold text-[#0a1526]">{team.coAdmin.name}</p>
                    <p className="text-xs font-mono text-slate-600">{team.coAdmin.userId}</p>
                    <p className="text-xs text-slate-500">{team.coAdmin.emailMasked || 'No Gmail linked'}</p>
                    <p className="text-[11px] text-slate-500">
                      {team.coAdmin.isEmailVerified ? '✓ Gmail OTP Verified' : '⏳ Pending first OTP login'}
                    </p>
                    {team.currentRole === 'main' && (
                      <button
                        type="button"
                        disabled={teamBusy}
                        onClick={handleRemoveCoAdmin}
                        className="mt-2 bg-gradient-to-r from-[#ff2a2a] to-[#e11d48] text-white px-3 py-1 rounded-lg text-xs font-bold hover:brightness-110 disabled:opacity-50 cursor-pointer"
                      >
                        Remove Co-Admin
                      </button>
                    )}
                  </>
                ) : (
                  <p className="text-xs text-slate-600 pt-1">
                    No Co-Admin yet. {team.currentRole === 'main' ? 'Use the form below to create the single Co-Admin.' : 'Only Main Admin can create one.'}
                  </p>
                )}
              </div>
            </div>

            {team.canCreateCoAdmin && (
              <form onSubmit={handleCreateCoAdmin} className="border-t border-slate-200 pt-4 space-y-3">
                <h3 className="font-bold text-sm text-[#0a1526]">Add the Single Co-Admin Gmail</h3>
                <p className="text-xs text-slate-500">
                  They will log in with the same Admin User ID (<span className="font-mono font-semibold text-slate-700">{team.sharedUserId}</span>) &amp; Password, enter this Gmail, verify via OTP, and see their <strong>Co-Admin</strong> badge automatically.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium mb-1">Co-Admin Full Name</label>
                    <input
                      type="text"
                      required
                      minLength={2}
                      maxLength={80}
                      placeholder="e.g. Priya Sharma"
                      value={coAdminForm.name}
                      onChange={(e) => setCoAdminForm({ ...coAdminForm, name: e.target.value })}
                      className="w-full border border-slate-300 rounded px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">Co-Admin Gmail Address</label>
                    <input
                      type="email"
                      required
                      placeholder="coadmin@gmail.com"
                      value={coAdminForm.email}
                      onChange={(e) => setCoAdminForm({ ...coAdminForm, email: e.target.value })}
                      className="w-full border border-slate-300 rounded px-3 py-2 text-xs"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={teamBusy}
                  className="bg-[#0a1526] text-white px-4 py-2 rounded-lg text-xs font-bold hover:bg-cyan-700 disabled:opacity-50 cursor-pointer"
                >
                  {teamBusy ? 'Saving...' : 'Add Co-Admin Gmail (1/1 Slot)'}
                </button>
              </form>
            )}

            {team.coAdmin && (
              <p className="text-xs font-medium text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
                Admin creation is locked (2/2 slots filled). No additional admin account can be formed or log in.
              </p>
            )}
          </section>
        )}

        <form onSubmit={handleSaveSettings} className="bg-white border border-slate-200 rounded p-6 space-y-4 text-sm">
          <div>
            <label className="block font-medium mb-1">UPI ID</label>
            <input
              type="text"
              required
              value={form.upiId}
              onChange={(e) => setForm({ ...form, upiId: e.target.value })}
              className="w-full border border-slate-300 rounded px-3 py-2"
            />
          </div>

          <div>
            <label className="block font-medium mb-1">Certificate Fee (INR)</label>
            <input
              type="number"
              min={0}
              required
              value={form.feeInr}
              onChange={(e) => setForm({ ...form, feeInr: e.target.value })}
              className="w-full border border-slate-300 rounded px-3 py-2"
            />
          </div>

          <div>
            <label className="block font-medium mb-1">Contact Email</label>
            <input
              type="email"
              required
              value={form.contactEmail}
              onChange={(e) => setForm({ ...form, contactEmail: e.target.value })}
              className="w-full border border-slate-300 rounded px-3 py-2"
            />
          </div>

          <div>
            <label className="block font-medium mb-1">
              Optional Accreditation / Registration Text (Leave blank if none)
            </label>
            <input
              type="text"
              placeholder="e.g. MSME UDYAM-XX-00-0000000 (shown only if filled)"
              value={form.accreditationText}
              onChange={(e) => setForm({ ...form, accreditationText: e.target.value })}
              className="w-full border border-slate-300 rounded px-3 py-2"
            />
          </div>

          <div className="border-t border-slate-200 pt-4 space-y-3">
            <h2 className="font-bold text-base">SEO &amp; Search Console Settings</h2>
            <div>
              <label className="block font-medium mb-1">Site Title (max 60 chars)</label>
              <input
                type="text"
                required
                maxLength={60}
                value={form.siteTitle}
                onChange={(e) => setForm({ ...form, siteTitle: e.target.value })}
                className="w-full border border-slate-300 rounded px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-medium mb-1">Default Meta Description (max 160 chars)</label>
              <input
                type="text"
                required
                maxLength={160}
                value={form.defaultMetaDescription}
                onChange={(e) => setForm({ ...form, defaultMetaDescription: e.target.value })}
                className="w-full border border-slate-300 rounded px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-medium mb-1">
                Google Search Console Verification Token (content attribute)
              </label>
              <input
                type="text"
                placeholder="e.g. abc123xyz_google_verification_code"
                value={form.googleSiteVerification}
                onChange={(e) => setForm({ ...form, googleSiteVerification: e.target.value })}
                className="w-full border border-slate-300 rounded px-3 py-2 font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block font-medium mb-1">Certificate Signatory Name (Optional)</label>
              <input
                type="text"
                maxLength={80}
                placeholder="Leave blank to show signature only"
                value={form.signatoryName}
                onChange={(e) => setForm({ ...form, signatoryName: e.target.value })}
                className="w-full border border-slate-300 rounded px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-medium mb-1">Certificate Signatory Title</label>
              <input
                type="text"
                required
                maxLength={120}
                value={form.signatoryTitle}
                onChange={(e) => setForm({ ...form, signatoryTitle: e.target.value })}
                className="w-full border border-slate-300 rounded px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-medium mb-1">Certificate Border Theme</label>
              <select
                value={form.certificateTheme}
                onChange={(e) => setForm({ ...form, certificateTheme: e.target.value })}
                className="w-full border border-slate-300 rounded px-3 py-2 bg-white"
              >
                <option value="navy">Classic Navy &amp; Gold</option>
                <option value="teal">Royal Teal &amp; Cyan</option>
                <option value="gold">Slate &amp; Amber Gold</option>
              </select>
            </div>
          </div>

          <div className="bg-cyan-50/70 border border-cyan-200 rounded p-4 space-y-3">
            <h3 className="font-bold text-[#0e2a33]">Student Portal Announcement Bar</h3>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={form.announcementEnabled}
                onChange={(e) => setForm({ ...form, announcementEnabled: e.target.checked })}
              />
              <span>Show live announcement banner at the top of the Student Portal</span>
            </label>
            <input
              type="text"
              maxLength={220}
              placeholder="e.g. New Batch Open! Complete 3 phases & get verified certificates for Rs 59."
              value={form.announcementText}
              onChange={(e) => setForm({ ...form, announcementText: e.target.value })}
              className="w-full border border-slate-300 rounded px-3 py-2"
            />
          </div>

          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={form.autoInspect}
              onChange={(e) => setForm({ ...form, autoInspect: e.target.checked })}
            />
            <span>Auto-Inspect GitHub Links (auto-pass valid github.com/user/repo links directly to next phase)</span>
          </label>

          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={form.manualReview}
              onChange={(e) => setForm({ ...form, manualReview: e.target.checked })}
            />
            <span>Require Manual Admin Review for Phase Submissions</span>
          </label>

          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={form.showComplimentaryPublicly}
              onChange={(e) => setForm({ ...form, showComplimentaryPublicly: e.target.checked })}
            />
            <span>Show &ldquo;Complimentary&rdquo; Label Publicly on Verify Page (Default: OFF)</span>
          </label>

          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={form.razorpayEnabled}
              onChange={(e) => setForm({ ...form, razorpayEnabled: e.target.checked })}
            />
            <span>
              Enable Razorpay Instant Checkout (
              {razorpayKeysConfigured
                ? 'Keys configured in .env'
                : 'Add RAZORPAY_KEY_ID & RAZORPAY_KEY_SECRET in .env'}
              )
            </span>
          </label>

          <button
            type="submit"
            className="bg-cyan-600 text-white px-5 py-2 rounded-lg font-medium hover:bg-cyan-700 cursor-pointer shadow-xs"
          >
            Save Settings
          </button>
        </form>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <form onSubmit={handleUploadQr} className="bg-white border border-slate-200 rounded p-5 space-y-3 text-sm">
            <h2 className="font-bold">UPI QR Code Image</h2>
            {upiQrPath && (
              <img
                src={`${UPLOADS_BASE}/uploads/${upiQrPath}`}
                alt="Admin UPI QR Code for Payment"
                loading="lazy"
                className="w-36 h-36 object-contain border border-slate-200 rounded p-1"
              />
            )}
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={(e) => setQrFile(e.target.files?.[0] || null)}
            />
            <button
              type="submit"
              disabled={!qrFile || uploadingQr}
              className="bg-slate-900 text-white px-4 py-1.5 rounded text-xs disabled:opacity-50 cursor-pointer"
            >
              {uploadingQr ? 'Uploading...' : 'Upload QR'}
            </button>
            {uploadingQr && <UploadIndicator label="Uploading QR image..." />}
          </form>

          <form onSubmit={handleUploadSignature} className="bg-white border border-slate-200 rounded p-5 space-y-3 text-sm">
            <h2 className="font-bold">Admin Signature Image</h2>
            <p className="text-xs text-slate-600">
              Your scanned signature is stored permanently and always appears on certificates &amp; offer letters. Upload a new PNG/JPG/WebP anytime to replace it.
            </p>
            {sigPreviewUrl ? (
              <img
                src={sigPreviewUrl}
                alt="Authorized Admin Signature"
                className="w-44 h-20 object-contain bg-white border border-slate-200 rounded p-1"
              />
            ) : (
              <p className="text-xs text-slate-500">Loading signature preview...</p>
            )}
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={(e) => setSigFile(e.target.files?.[0] || null)}
            />
            <div className="flex flex-wrap gap-2">
              <button
                type="submit"
                disabled={!sigFile || uploadingSig}
                className="bg-[#0e2a33] text-white px-4 py-1.5 rounded-lg text-xs disabled:opacity-50 cursor-pointer"
              >
                {uploadingSig ? 'Uploading...' : 'Upload Signature'}
              </button>
              <a
                href={`${API_BASE}/admin/settings/sample-certificate`}
                target="_blank"
                rel="noreferrer"
                className="bg-cyan-50 border border-cyan-200 text-cyan-800 px-3 py-1.5 rounded-lg text-xs font-medium hover:bg-cyan-100"
              >
                Preview Sample Certificate PDF ↗
              </a>
            </div>
            {uploadingSig && <UploadIndicator label="Uploading signature..." />}
          </form>
        </div>

        {/* Main Admin Password Change (Current Password + Email OTP) */}
        {team?.currentRole === 'main' && (
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4 shadow-sm">
            <div>
              <h2 className="font-bold text-[#0a1526] text-base">
                Change Main Admin Password (2FA OTP)
              </h2>
              <p className="text-xs text-slate-600 mt-0.5">
                Requires your current password and a 6-digit OTP sent to your Main Admin Gmail.
                All other active admin &amp; co-admin sessions are automatically signed out.
              </p>
            </div>

            {pwMsg && (
              <div className="rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 px-3.5 py-2 text-xs font-semibold">
                {pwMsg}
              </div>
            )}
            {pwErr && (
              <div className="rounded-xl bg-red-50 border border-red-200 text-red-800 px-3.5 py-2 text-xs font-semibold">
                {pwErr}
              </div>
            )}

            {!pwOtpSent ? (
              <form onSubmit={handleRequestPasswordOtp} className="space-y-3 max-w-md text-sm">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Current Admin Password
                  </label>
                  <input
                    type="password"
                    required
                    autoComplete="current-password"
                    value={pwForm.currentPassword}
                    onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })}
                    placeholder="Enter current password"
                    className="w-full border border-slate-300 rounded-xl px-3.5 py-2"
                  />
                </div>
                <button
                  type="submit"
                  disabled={pwBusy || !pwForm.currentPassword}
                  className="bg-[#0a1526] hover:bg-[#152b47] text-white px-4 py-2 rounded-xl text-xs font-bold disabled:opacity-50 cursor-pointer"
                >
                  {pwBusy ? 'Sending OTP...' : 'Send 6-Digit OTP to Admin Gmail'}
                </button>
              </form>
            ) : (
              <form onSubmit={handleConfirmPasswordChange} className="space-y-3 max-w-md text-sm">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    6-Digit Email OTP
                  </label>
                  <input
                    ref={pwOtpRef}
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    required
                    maxLength={6}
                    pattern="\d{6}"
                    value={pwForm.otp}
                    onChange={(e) =>
                      setPwForm({ ...pwForm, otp: e.target.value.replace(/\D/g, '').slice(0, 6) })
                    }
                    placeholder="123456"
                    className="w-full border border-slate-300 rounded-xl px-3.5 py-2 font-mono tracking-widest text-center text-base font-bold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    New Password (min 8 characters)
                  </label>
                  <input
                    type="password"
                    required
                    minLength={8}
                    autoComplete="new-password"
                    value={pwForm.newPassword}
                    onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })}
                    placeholder="Enter strong new password"
                    className="w-full border border-slate-300 rounded-xl px-3.5 py-2"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Confirm New Password
                  </label>
                  <input
                    type="password"
                    required
                    minLength={8}
                    autoComplete="new-password"
                    value={pwForm.confirmPassword}
                    onChange={(e) => setPwForm({ ...pwForm, confirmPassword: e.target.value })}
                    placeholder="Re-enter new password"
                    className="w-full border border-slate-300 rounded-xl px-3.5 py-2"
                  />
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="submit"
                    disabled={pwBusy}
                    className="qrx-btn-coral-luxe px-5 py-2 rounded-xl text-xs font-bold disabled:opacity-50 cursor-pointer"
                  >
                    {pwBusy ? 'Updating Password...' : 'Update Admin Password'}
                  </button>
                  <button
                    type="button"
                    disabled={pwBusy}
                    onClick={() => {
                      setPwOtpSent(false);
                      setPwForm({ ...pwForm, otp: '', newPassword: '', confirmPassword: '' });
                      setPwMsg('');
                      setPwErr('');
                    }}
                    className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}
          </div>
        )}
      </div>
    </AdminShell>
  );
}
