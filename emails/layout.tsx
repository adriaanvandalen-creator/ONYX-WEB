import type { CSSProperties, ReactNode } from "react";

/** Email clients cannot read CSS variables, so the brand tokens are repeated here as plain values. */
const c = { void: "#0b0b0c", panel: "#18181b", purple: "#6d28d9", text: "#f3f1ed", muted: "#a5a29c", line: "#2c2c2f", rule: "#7d7b77" };
const font = "Barlow, 'Segoe UI', Helvetica, Arial, sans-serif";

export function Layout({ preview, title, children, appUrl }: { preview: string; title: string; children: ReactNode; appUrl: string }) {
  return (
    <html lang="en-ZA">
      {/* eslint-disable-next-line @next/next/no-head-element -- an email, not a page. */}
      <head>
        <meta name="color-scheme" content="dark" />
        <title>{title}</title>
      </head>
      <body style={{ margin: 0, backgroundColor: c.void, fontFamily: font, color: c.text }}>
        <div style={{ display: "none", overflow: "hidden", maxHeight: 0, opacity: 0 }}>{preview}</div>
        <table role="presentation" width="100%" cellPadding={0} cellSpacing={0} style={{ backgroundColor: c.void }}>
          <tbody>
            <tr>
              <td align="center" style={{ padding: "32px 12px" }}>
                <table role="presentation" width="100%" cellPadding={0} cellSpacing={0} style={{ maxWidth: 560, backgroundColor: c.panel, border: `1px solid ${c.line}` }}>
                  <tbody>
                    <tr>
                      <td align="center" style={{ padding: "28px 24px 18px", borderBottom: `1px solid ${c.line}`, backgroundColor: c.void }}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={`${appUrl}/brand/logo.png`} width={170} alt="ONYX RP" style={{ display: "block" }} />
                      </td>
                    </tr>
                    <tr>
                      <td style={{ padding: "30px 32px 34px" }}>
                        <h1 style={{ margin: "0 0 16px", fontSize: 24, lineHeight: "30px", color: "#FFFFFF" }}>{title}</h1>
                        {children}
                      </td>
                    </tr>
                    <tr>
                      <td style={{ padding: "18px 32px", borderTop: `1px solid ${c.line}`, fontSize: 12, lineHeight: "18px", color: c.muted }}>
                        ONYX RP. Proudly South African, playing on SAST.
                        <br />
                        You get this because of something you did on <a href={appUrl} style={{ color: c.text }}>our website</a>. Manage emails under <a href={`${appUrl}/account?tab=settings`} style={{ color: c.text }}>account settings</a>.
                      </td>
                    </tr>
                  </tbody>
                </table>
              </td>
            </tr>
          </tbody>
        </table>
      </body>
    </html>
  );
}

const p: CSSProperties = { margin: "0 0 14px", fontSize: 15, lineHeight: "24px", color: c.text };
export const P = ({ children }: { children: ReactNode }) => <p style={p}>{children}</p>;
export const Quote = ({ children }: { children: ReactNode }) => <p style={{ ...p, whiteSpace: "pre-wrap", padding: "12px 16px", borderLeft: `2px solid ${c.rule}`, backgroundColor: c.void }}>{children}</p>;
export const Cta = ({ href, children }: { href: string; children: ReactNode }) => (
  <p style={{ margin: "22px 0 8px" }}>
    <a href={href} style={{ display: "inline-block", padding: "13px 26px", backgroundColor: c.purple, color: "#FFFFFF", fontSize: 15, fontWeight: 700, textDecoration: "none" }}>{children}</a>
  </p>
);
export function Rows({ rows }: { rows: [string, string][] }) {
  return (
    <table role="presentation" width="100%" cellPadding={0} cellSpacing={0} style={{ margin: "6px 0 18px", borderTop: `1px solid ${c.line}` }}>
      <tbody>
        {rows.map(([k, v]) => (
          <tr key={k}>
            <td style={{ padding: "10px 0", borderBottom: `1px solid ${c.line}`, fontSize: 14, color: c.muted }}>{k}</td>
            <td align="right" style={{ padding: "10px 0", borderBottom: `1px solid ${c.line}`, fontSize: 14, fontWeight: 600, color: c.text }}>{v}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
