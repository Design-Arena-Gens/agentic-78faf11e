"use client";

import { useState } from "react";
import GoogleSignIn from "@/components/GoogleSignIn";
import UploadForm from "@/components/UploadForm";

export default function DashboardPage() {
  const [token, setToken] = useState(null);
  const [user, setUser] = useState(null);

  return (
    <div className="grid">
      <div className="card" style={{ gridColumn: "span 4" }}>
        <h3 style={{ marginTop: 0 }}>1) Connect Google</h3>
        <GoogleSignIn onToken={setToken} onUser={setUser} />
        {user && (
          <div style={{ marginTop: 12, color: "var(--muted)" }}>
            Signed in as <b>{user?.email || user?.name || "YouTube Creator"}</b>
          </div>
        )}
      </div>

      <div className="card" style={{ gridColumn: "span 8" }}>
        <h3 style={{ marginTop: 0 }}>2) Upload & Automate</h3>
        <UploadForm accessToken={token} />
      </div>
    </div>
  );
}
