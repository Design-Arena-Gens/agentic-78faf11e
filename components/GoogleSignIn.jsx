"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

const GIS_SRC = "https://accounts.google.com/gsi/client";
const SCOPES = [
  "openid",
  "email",
  "profile",
  "https://www.googleapis.com/auth/youtube.upload",
  "https://www.googleapis.com/auth/youtube.readonly",
].join(" ");

export default function GoogleSignIn({ onToken, onUser }) {
  const [loading, setLoading] = useState(false);
  const [accessToken, setAccessToken] = useState(null);
  const clientId = useMemo(() => process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || "", []);

  useEffect(() => {
    if (!onToken) return;
    onToken(accessToken);
  }, [accessToken, onToken]);

  useEffect(() => {
    const existing = document.querySelector(`script[src='${GIS_SRC}']`);
    if (existing) return; // already loaded
    const s = document.createElement("script");
    s.src = GIS_SRC;
    s.async = true;
    s.defer = true;
    document.head.appendChild(s);
    return () => {
      // keep script cached
    };
  }, []);

  const fetchUser = useCallback(async (token) => {
    try {
      const res = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        onUser?.(data);
      }
    } catch (e) {
      // ignore
    }
  }, [onUser]);

  const signIn = useCallback(() => {
    if (!clientId) {
      alert("Missing NEXT_PUBLIC_GOOGLE_CLIENT_ID env var.");
      return;
    }
    if (!window.google?.accounts?.oauth2) {
      alert("Google script not yet loaded. Try again in a moment.");
      return;
    }
    setLoading(true);
    const tokenClient = window.google.accounts.oauth2.initTokenClient({
      client_id: clientId,
      scope: SCOPES,
      prompt: "consent",
      callback: (resp) => {
        setLoading(false);
        if (resp?.access_token) {
          setAccessToken(resp.access_token);
          fetchUser(resp.access_token);
        } else {
          alert("Failed to obtain access token");
        }
      },
    });
    tokenClient.requestAccessToken();
  }, [clientId, fetchUser]);

  const signOut = useCallback(async () => {
    if (accessToken) {
      try {
        await fetch(`https://oauth2.googleapis.com/revoke?token=${encodeURIComponent(accessToken)}`, {
          method: "POST",
          headers: { "Content-type": "application/x-www-form-urlencoded" },
        });
      } catch {}
    }
    setAccessToken(null);
    onUser?.(null);
  }, [accessToken, onUser]);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      <div className="badge">
        <span style={{ width: 8, height: 8, borderRadius: 999, background: accessToken ? "var(--ok)" : "#666" }} />
        {accessToken ? "Connected to Google" : "Not connected"}
      </div>
      <div style={{ display: "flex", gap: 8 }}>
        <button className="button primary" onClick={signIn} disabled={loading}>
          {loading ? "Connecting?" : accessToken ? "Re-connect" : "Sign in with Google"}
        </button>
        {accessToken && (
          <button className="button ghost" onClick={signOut}>Sign out</button>
        )}
      </div>
      {!clientId && (
        <div style={{ color: "#ffcc88", fontSize: 13 }}>
          Add <code>NEXT_PUBLIC_GOOGLE_CLIENT_ID</code> to enable sign-in.
        </div>
      )}
    </div>
  );
}
