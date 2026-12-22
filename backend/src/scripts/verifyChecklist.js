const fs = require('fs');
const path = require('path');
const assert = require('assert');
const http = require('http');
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const env = require('../config/env');
const Admin = require('../models/Admin');
const User = require('../models/User');
const Enrollment = require('../models/Enrollment');
const Payment = require('../models/Payment');
const Certificate = require('../models/Certificate');
const Internship = require('../models/Internship');
const Settings = require('../models/Settings');
const app = require('../app');

// Minimal 1x1 valid PNG buffer
const TINY_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64'
);

class TestClient {
  constructor(baseUrl) {
    this.baseUrl = baseUrl;
    this.cookies = new Map();
  }

  updateCookies(setCookieHeaders) {
    if (!setCookieHeaders) return;
    const list = Array.isArray(setCookieHeaders) ? setCookieHeaders : [setCookieHeaders];
    for (const raw of list) {
      const first = raw.split(';')[0];
      const eqIdx = first.indexOf('=');
      if (eqIdx > 0) {
        const name = first.slice(0, eqIdx).trim();
        const val = first.slice(eqIdx + 1).trim();
        if (!val) {
          this.cookies.delete(name);
        } else {
          this.cookies.set(name, val);
        }
      }
    }
  }

  cookieHeader() {
    return Array.from(this.cookies.entries())
      .map(([k, v]) => `${k}=${v}`)
      .join('; ');
  }

  async ensureCsrf() {
    if (!this.cookies.has('qorvexa_csrf')) {
      await this.request('GET', '/api/csrf-token');
    }
    return this.cookies.get('qorvexa_csrf') || '';
  }

  async request(method, urlPath, body = null, isFormData = false) {
    const headers = {};
    if (this.cookies.size > 0) {
      headers['Cookie'] = this.cookieHeader();
    }
    if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(method.toUpperCase())) {
      const csrf = await this.ensureCsrf();
      headers['X-CSRF-Token'] = csrf;
      if (this.cookies.size > 0) {
        headers['Cookie'] = this.cookieHeader();
      }
    }

    let fetchBody = body;
    if (body && !isFormData && typeof body === 'object' && !(body instanceof Buffer)) {
      headers['Content-Type'] = 'application/json';
      fetchBody = JSON.stringify(body);
    }

    const res = await fetch(`${this.baseUrl}${urlPath}`, {
      method,
      headers,
      body: fetchBody,
    });

    const setCookies = res.headers.getSetCookie ? res.headers.getSetCookie() : [];
    this.updateCookies(setCookies);

    const contentType = res.headers.get('content-type') || '';
    if (contentType.includes('application/pdf')) {
      const buf = Buffer.from(await res.arrayBuffer());
      return { status: res.status, data: buf, isPdf: true };
    }

    const data = await res.json().catch(() => ({}));
    return { status: res.status, data };
  }

  async uploadFile(urlPath, fieldName, filename, buffer) {
    const csrf = await this.ensureCsrf();
    const form = new FormData();
    form.append(fieldName, new Blob([buffer], { type: 'image/png' }), filename);

    const res = await fetch(`${this.baseUrl}${urlPath}`, {
      method: 'POST',
      headers: {
        Cookie: this.cookieHeader(),
        'X-CSRF-Token': csrf,
      },
      body: form,
    });
    const setCookies = res.headers.getSetCookie ? res.headers.getSetCookie() : [];
    this.updateCookies(setCookies);
    const data = await res.json().catch(() => ({}));
    return { status: res.status, data };
  }
}

async function runChecklist() {
  await connectDB();

  // Capture dev OTP from console.log during test
  let capturedOtp = '';
  const origLog = console.log;
  console.log = (...args) => {
    const line = args.join(' ');
    const match = line.match(/\[DEV OTP\]\s+\S+\s+=>\s+(\d{6})/);
    if (match) capturedOtp = match[1];
    origLog(...args);
  };

  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const port = server.address().port;
  const baseUrl = `http://127.0.0.1:${port}`;

  const results = [];
  const testEmail = `checklist_student_${Date.now()}@example.com`;
  const freeEmail = `checklist_free_${Date.now()}@example.com`;

  try {
    const adminClient = new TestClient(baseUrl);
    const studentClient = new TestClient(baseUrl);

    // Ensure admin is unlocked before starting
    await Admin.updateOne(
      { userId: env.adminUserId },
      { $set: { failedLoginAttempts: 0, lockUntil: null } }
    );

    // 1. Admin logs in, and 5 wrong passwords cause lockout
    for (let i = 1; i <= 5; i++) {
      const r = await adminClient.request('POST', '/api/admin/login', {
        userId: env.adminUserId,
        password: 'WrongPassword123',
      });
      if (i < 5) assert.strictEqual(r.status, 401, `Expected 401 on attempt ${i}`);
      else assert.strictEqual(r.status, 423, 'Expected 423 lockout on 5th failed attempt');
    }
    // Even correct password is blocked while locked
    const lockedTry = await adminClient.request('POST', '/api/admin/login', {
      userId: env.adminUserId,
      password: env.adminPassword,
    });
    assert.strictEqual(lockedTry.status, 423, 'Expected 423 while locked');

    // Reset lockout for rest of test and log in as admin
    await Admin.updateOne(
      { userId: env.adminUserId },
      { $set: { failedLoginAttempts: 0, lockUntil: null } }
    );
    const adminLogin = await adminClient.request('POST', '/api/admin/login', {
      userId: env.adminUserId,
      password: env.adminPassword,
    });
    assert.strictEqual(adminLogin.status, 200, 'Admin login should succeed');
    results.push('1. Admin login & 5-attempt lockout: PASS');

    // 2. Admin uploads UPI QR and signature, and sets fee
    const qrRes = await adminClient.uploadFile('/api/admin/settings/upload-qr', 'qr', 'test-qr.png', TINY_PNG);
    assert.strictEqual(qrRes.status, 200, 'QR upload failed');
    const sigRes = await adminClient.uploadFile('/api/admin/settings/upload-signature', 'signature', 'test-sig.png', TINY_PNG);
    assert.strictEqual(sigRes.status, 200, 'Signature upload failed');
    const setRes = await adminClient.request('PUT', '/api/admin/settings', {
      upiId: env.defaultUpiId,
      feeInr: 59,
      manualReview: false,
      showComplimentaryPublicly: false,
      contactEmail: env.defaultContactEmail,
      accreditationText: '',
      siteTitle: 'Qorvexa Internships',
      defaultMetaDescription: 'Project-based virtual internships with 3 GitHub & YouTube phases and QR-verified certificates.',
      googleSiteVerification: 'test_gsc_token',
    });
    assert.strictEqual(setRes.status, 200, 'Settings update failed');
    results.push('2. Admin uploads UPI QR & signature and sets fee (Rs 59): PASS');

    // 3. Student registers, verifies OTP and logs in
    const regRes = await studentClient.request('POST', '/api/auth/register', {
      name: 'Test Student',
      email: testEmail,
      phone: '9876543210',
      college: 'Qorvexa Test Institute',
      password: 'Password@123',
    });
    assert.strictEqual(regRes.status, 201, `Register failed: ${regRes.data.error}`);
    assert.ok(capturedOtp, 'OTP should be generated');
    const otpRes = await studentClient.request('POST', '/api/auth/verify-otp', {
      email: testEmail,
      otp: capturedOtp,
    });
    assert.strictEqual(otpRes.status, 200, `OTP verify failed: ${otpRes.data.error}`);
    const loginRes = await studentClient.request('POST', '/api/auth/login', {
      email: testEmail,
      password: 'Password@123',
    });
    assert.strictEqual(loginRes.status, 200, 'Student login failed');
    results.push('3. Student registers, verifies OTP, and logs in: PASS');

    // 4. Student enrolls, all phases start locked until admin unlocks Phase 1, and cannot open phase 2 before phase 1 passes
    const internship = await Internship.findOne({ isActive: true });
    assert.ok(internship, 'Seeded internship required');
    const enrollRes = await studentClient.request('POST', '/api/student/enroll', {
      internshipId: internship._id.toString(),
    });
    assert.strictEqual(enrollRes.status, 201, 'Enroll failed');
    const enrollmentId = enrollRes.data.enrollment._id;

    const phase1Locked = await studentClient.request(
      'GET',
      `/api/student/enrollments/${enrollmentId}/phases/1`
    );
    assert.strictEqual(phase1Locked.status, 403, 'Phase 1 should start locked until admin unlocks');

    const adminUnlockP1 = await adminClient.request(
      'POST',
      `/api/admin/submissions/${enrollmentId}/phases/1/review`,
      { action: 'unlock' }
    );
    assert.strictEqual(adminUnlockP1.status, 200, 'Admin unlock Phase 1 failed');

    const phase2Blocked = await studentClient.request(
      'GET',
      `/api/student/enrollments/${enrollmentId}/phases/2`
    );
    assert.strictEqual(phase2Blocked.status, 403, 'Phase 2 should be 403 Locked before Phase 1 passes');
    results.push('4. Student enrolls, admin unlocks Phase 1, Phase 2 is server-blocked (403) before Phase 1 passes: PASS');

    // 5. Invalid GitHub link rejected, valid GitHub accepted
    const badLinks = await studentClient.request(
      'POST',
      `/api/student/enrollments/${enrollmentId}/phases/1/submit`,
      { githubUrl: 'https://gitlab.com/user/repo' }
    );
    assert.strictEqual(badLinks.status, 400, 'Invalid GitHub link should return 400');

    const p1Ok = await studentClient.request(
      'POST',
      `/api/student/enrollments/${enrollmentId}/phases/1/submit`,
      {
        githubUrl: 'https://github.com/qorvexa-test/phase1-demo',
      }
    );
    assert.strictEqual(p1Ok.status, 200, `Phase 1 valid submit failed: ${p1Ok.data.error}`);
    results.push('5. Invalid GitHub link rejected, valid GitHub accepted: PASS');

    // 6. After 3 phases, payment page unlocks
    const p2Ok = await studentClient.request(
      'POST',
      `/api/student/enrollments/${enrollmentId}/phases/2/submit`,
      {
        githubUrl: 'https://github.com/qorvexa-test/phase2-demo',
      }
    );
    assert.strictEqual(p2Ok.status, 200, 'Phase 2 submit failed');
    const p3Ok = await studentClient.request(
      'POST',
      `/api/student/enrollments/${enrollmentId}/phases/3/submit`,
      {
        githubUrl: 'https://github.com/qorvexa-test/phase3-demo',
      }
    );
    assert.strictEqual(p3Ok.status, 200, 'Phase 3 submit failed');
    assert.strictEqual(p3Ok.data.enrollment.allPhasesPassed, true, 'All 3 phases should be passed');
    results.push('6. After 3 phases pass, payment unlocks: PASS');

    // 7. Duplicate or badly formatted UTR is rejected
    const badUtr = await studentClient.request(
      'POST',
      `/api/student/enrollments/${enrollmentId}/payment`,
      { utr: '12345' }
    );
    assert.strictEqual(badUtr.status, 400, 'Badly formatted UTR should return 400');

    const uniqueUtr = String(Math.floor(100000000000 + Math.random() * 899999999999));
    const goodUtr = await studentClient.request(
      'POST',
      `/api/student/enrollments/${enrollmentId}/payment`,
      { utr: uniqueUtr }
    );
    assert.strictEqual(goodUtr.status, 201, `Valid UTR failed: ${goodUtr.data.error}`);
    assert.strictEqual(goodUtr.data.payment.status, 'Pending');

    const dupUtr = await studentClient.request(
      'POST',
      `/api/student/enrollments/${enrollmentId}/payment`,
      { utr: uniqueUtr }
    );
    assert.strictEqual(dupUtr.status, 409, 'Duplicate/active UTR should return 409');
    results.push('7. Badly formatted and duplicate UTRs rejected: PASS');

    // 8. Valid UTR goes to Pending, admin approves, certificate PDF generated
    const approveRes = await adminClient.request(
      'POST',
      `/api/admin/payments/${goodUtr.data.payment._id}/approve`
    );
    assert.strictEqual(approveRes.status, 200, `Payment approve failed: ${approveRes.data.error}`);
    const paidCert = approveRes.data.certificate;
    assert.ok(paidCert.certificateNumber.startsWith('QRX-'), 'Certificate number format');

    const pdfRes = await studentClient.request(
      'GET',
      `/api/student/certificates/${paidCert._id}/download`
    );
    assert.strictEqual(pdfRes.status, 200, 'PDF download failed');
    assert.ok(pdfRes.isPdf && pdfRes.data.toString('utf8', 0, 5) === '%PDF-', 'Valid PDF output');
    results.push('8. Pending UTR -> Admin approve -> Certificate PDF generated: PASS');

    // 9. Verify page shows Valid, and Revoked after admin revokes
    const verifyValid = await studentClient.request(
      'GET',
      `/api/public/verify/${paidCert.certificateNumber}`
    );
    assert.strictEqual(verifyValid.status, 200);
    assert.strictEqual(verifyValid.data.certificate.status, 'Valid');

    const revokeRes = await adminClient.request(
      'POST',
      `/api/admin/certificates/${paidCert._id}/revoke`,
      { reason: 'Checklist verification test' }
    );
    assert.strictEqual(revokeRes.status, 200);

    const verifyRevoked = await studentClient.request(
      'GET',
      `/api/public/verify/${paidCert.certificateNumber}`
    );
    assert.strictEqual(verifyRevoked.status, 200);
    assert.strictEqual(verifyRevoked.data.certificate.status, 'Revoked');
    results.push('9. Verify shows Valid then Revoked after admin revoke: PASS');

    // 10. Admin generates free certificate; duplicate blocked; Verify hides "Complimentary" by default; admin list shows type
    const freeRes = await adminClient.request('POST', '/api/admin/free-certificates', {
      studentName: 'Free Cert Student',
      studentEmail: freeEmail,
      internshipId: internship._id.toString(),
      startDate: '2026-01-01',
      completionDate: '2026-02-01',
      reasonNote: 'Scholarship grant',
    });
    assert.strictEqual(freeRes.status, 201, `Free cert failed: ${freeRes.data.error}`);
    const freeCert = freeRes.data.certificate;
    assert.strictEqual(freeCert.type, 'Complimentary');

    const dupFree = await adminClient.request('POST', '/api/admin/free-certificates', {
      studentName: 'Free Cert Student',
      studentEmail: freeEmail,
      internshipId: internship._id.toString(),
      startDate: '2026-01-01',
      completionDate: '2026-02-01',
      reasonNote: 'Duplicate attempt',
    });
    assert.strictEqual(dupFree.status, 409, 'Duplicate free certificate should be blocked (409)');

    const verifyFree = await studentClient.request(
      'GET',
      `/api/public/verify/${freeCert.certificateNumber}`
    );
    assert.strictEqual(verifyFree.status, 200);
    assert.strictEqual(verifyFree.data.certificate.certificateType, undefined, 'Complimentary label must be hidden publicly by default');

    const adminCertList = await adminClient.request('GET', '/api/admin/certificates');
    const foundInAdmin = adminCertList.data.certificates.find(
      (c) => c.certificateNumber === freeCert.certificateNumber
    );
    assert.strictEqual(foundInAdmin.type, 'Complimentary', 'Admin list must show Complimentary type');
    results.push('10. Free certificate generated, duplicate blocked, label hidden publicly, visible in admin: PASS');

    // 11. Student account gets 403 on every /admin route including free certificate generation
    const adminRoutesToTest = [
      ['GET', '/api/admin/dashboard'],
      ['GET', '/api/admin/internships'],
      ['GET', '/api/admin/payments'],
      ['GET', '/api/admin/certificates'],
      ['POST', '/api/admin/free-certificates', {}],
      ['GET', '/api/admin/settings'],
      ['GET', '/api/admin/audit-logs'],
    ];
    for (const [m, p, b] of adminRoutesToTest) {
      const r = await studentClient.request(m, p, b || null);
      assert.strictEqual(r.status, 403, `Expected 403 for student on ${m} ${p}, got ${r.status}`);
    }
    results.push('11. Student account receives 403 on all /api/admin routes including free-certificates: PASS');

    // Cleanup test records created by checklist
    await Certificate.deleteMany({ studentEmail: { $in: [testEmail, freeEmail] } });
    await Payment.deleteMany({ enrollmentId });
    await Enrollment.deleteMany({ _id: enrollmentId });
    await User.deleteMany({ email: testEmail });

    origLog('\n=== QORVEXA TEST CHECKLIST RESULTS ===');
    for (const line of results) origLog(line);
    origLog('ALL 11 CHECKLIST ITEMS PASSED!\n');
  } finally {
    console.log = origLog;
    server.close();
    await mongoose.disconnect();
  }
}

runChecklist().catch((err) => {
  console.error('\nCHECKLIST FAILED:', err);
  process.exit(1);
});
