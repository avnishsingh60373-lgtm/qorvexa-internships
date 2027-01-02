import { ImageResponse } from 'next/og';

export const runtime = 'nodejs';
export const alt = 'Qorvexa Internships — Project-Based Virtual Internships';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default async function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '64px 72px',
          background: 'linear-gradient(135deg, #07101f 0%, #0e2a33 52%, #132944 100%)',
          color: '#ffffff',
          fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
          position: 'relative',
        }}
      >
        {/* Top Accent Stripe */}
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            height: 10,
            background: 'linear-gradient(90deg, #ff6b4a 0%, #e11d48 50%, #06b6d4 100%)',
          }}
        />

        {/* Subtle Glowing Orb */}
        <div
          style={{
            position: 'absolute',
            right: -80,
            top: -80,
            width: 420,
            height: 420,
            borderRadius: 9999,
            background: 'radial-gradient(circle, rgba(240,90,64,0.38) 0%, rgba(240,90,64,0) 70%)',
          }}
        />
        <div
          style={{
            position: 'absolute',
            left: -100,
            bottom: -120,
            width: 460,
            height: 460,
            borderRadius: 9999,
            background: 'radial-gradient(circle, rgba(6,182,212,0.28) 0%, rgba(6,182,212,0) 70%)',
          }}
        />

        {/* Brand Row */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', zIndex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <div
              style={{
                width: 64,
                height: 64,
                borderRadius: 18,
                background: 'linear-gradient(135deg, #ff6b4a 0%, #f05a40 50%, #e11d48 100%)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 38,
                fontWeight: 900,
                color: '#ffffff',
                boxShadow: '0 10px 30px rgba(240,90,64,0.45)',
              }}
            >
              Q
            </div>
            <div style={{ fontSize: 44, fontWeight: 800, letterSpacing: -1, color: '#ffffff' }}>
              orvexa
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              padding: '10px 22px',
              borderRadius: 999,
              background: 'rgba(255,255,255,0.1)',
              border: '1px solid rgba(255,255,255,0.22)',
              fontSize: 20,
              fontWeight: 700,
              color: '#a5f3fc',
              letterSpacing: 1,
              textTransform: 'uppercase',
            }}
          >
            Virtual Internships
          </div>
        </div>

        {/* Hero Headline */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20, maxWidth: 980, zIndex: 1 }}>
          <div
            style={{
              fontSize: 64,
              fontWeight: 900,
              lineHeight: 1.08,
              letterSpacing: -1.5,
              color: '#ffffff',
            }}
          >
            Build Real GitHub Projects. Earn Verified Certificates.
          </div>
          <div style={{ fontSize: 28, lineHeight: 1.4, color: '#cbd5e1', fontWeight: 500 }}>
            3-phase hands-on project internships with Hindi &amp; English video guides and instant QR + Barcode verification.
          </div>
        </div>

        {/* Bottom Feature Pills */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap', zIndex: 1 }}>
          {['200+ Tech Tracks', '100% Free Enrollment', 'Hindi & English Guides', 'QR-Verified PDF'].map(
            (label) => (
              <div
                key={label}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  padding: '12px 24px',
                  borderRadius: 999,
                  background: 'rgba(255,255,255,0.12)',
                  border: '1px solid rgba(255,255,255,0.2)',
                  fontSize: 21,
                  fontWeight: 700,
                  color: '#f8fafc',
                }}
              >
                {label}
              </div>
            )
          )}
        </div>
      </div>
    ),
    { ...size }
  );
}
