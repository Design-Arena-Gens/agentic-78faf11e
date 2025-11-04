"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

function generateTitleDescriptionTags(seedTopic, fileName) {
  const topic = (seedTopic || fileName || "Your Video").replace(/[_-]+/g, " ").replace(/\.[a-z0-9]+$/i, "").trim();
  const titleVariants = [
    `Top 10 ${topic} Tips (That Actually Work)`,
    `${topic}: Complete Guide in 10 Minutes`,
    `I Tried ${topic} So You Don?t Have To`,
    `${topic} ? Beginner to Pro (Step-by-Step)`,
    `${topic} Explained Simply (No Fluff)`
  ];
  const title = titleVariants[Math.floor(Math.random() * titleVariants.length)];
  const tags = Array.from(new Set([
    ...topic.split(/\s+/).slice(0, 6).map(w => w.toLowerCase()),
    "tutorial","guide","tips","howto","2025"
  ])).slice(0, 12);
  const description = [
    `${title} ? a fast, practical walkthrough.`,
    "Chapters:",
    "00:00 Intro",
    "00:30 What you?ll learn",
    "02:00 Core steps",
    "08:00 Pro tips",
    "09:30 Wrap up",
    "",
    "Resources:",
    "- Free templates: https://example.com/templates",
    "- Newsletter: https://example.com/newsletter",
    "",
    "If this helped, consider subscribing for more!",
  ].join("\n");
  return { title, description, tags };
}

export default function UploadForm({ accessToken }) {
  const [file, setFile] = useState(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [tags, setTags] = useState("");
  const [privacy, setPrivacy] = useState("private");
  const [topic, setTopic] = useState("");
  const [statusMsg, setStatusMsg] = useState("");
  const [progress, setProgress] = useState(0);
  const [videoLink, setVideoLink] = useState("");
  const [uploading, setUploading] = useState(false);

  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const previewUrl = useMemo(() => (file ? URL.createObjectURL(file) : ""), [file]);

  useEffect(() => () => { if (previewUrl) URL.revokeObjectURL(previewUrl); }, [previewUrl]);

  const handleFile = useCallback((e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    if (!f.type.startsWith("video/")) {
      alert("Please select a video file");
      return;
    }
    setFile(f);
    const auto = generateTitleDescriptionTags(topic, f.name);
    setTitle(auto.title);
    setDescription(auto.description);
    setTags(auto.tags.join(", "));
  }, [topic]);

  const captureFrame = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    const canvas = canvasRef.current;
    const w = video.videoWidth || 1280;
    const h = video.videoHeight || 720;
    canvas.width = w; canvas.height = h;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(video, 0, 0, w, h);
  }, []);

  const uploadResumable = useCallback(async () => {
    if (!accessToken) { alert("Connect Google first"); return; }
    if (!file) { alert("Choose a video file"); return; }

    setUploading(true); setProgress(0); setStatusMsg("Starting session?"); setVideoLink("");

    try {
      // Step 1: initiate resumable session
      const snippet = {
        snippet: {
          title: title || file.name,
          description: description || "",
          tags: tags.split(",").map(t => t.trim()).filter(Boolean),
          categoryId: "22" // People & Blogs as a safe default
        },
        status: { privacyStatus: privacy }
      };

      const initResp = await fetch("https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json; charset=UTF-8",
          "X-Upload-Content-Length": String(file.size),
          "X-Upload-Content-Type": file.type || "video/*",
        },
        body: JSON.stringify(snippet),
      });

      if (!initResp.ok) {
        const errText = await initResp.text();
        throw new Error(`Failed to init upload: ${initResp.status} ${errText}`);
      }

      const uploadUrl = initResp.headers.get("location");
      if (!uploadUrl) throw new Error("Missing upload URL from Google");

      setStatusMsg("Uploading video?");

      // Step 2: upload bytes with XHR to track progress
      const xhr = new XMLHttpRequest();
      const p = new Promise((resolve, reject) => {
        xhr.upload.onprogress = (e) => {
          if (e.lengthComputable) {
            setProgress(Math.round((e.loaded / e.total) * 100));
          }
        };
        xhr.onload = () => {
          if (xhr.status >= 200 && xhr.status < 300) resolve(xhr.responseText);
          else reject(new Error(`Upload failed ${xhr.status}: ${xhr.responseText}`));
        };
        xhr.onerror = () => reject(new Error("Network error during upload"));
      });

      xhr.open("PUT", uploadUrl, true);
      xhr.setRequestHeader("Content-Type", file.type || "application/octet-stream");
      xhr.send(file);

      const respText = await p;
      const data = (() => { try { return JSON.parse(respText); } catch { return null; } })();
      const videoId = data?.id;
      setStatusMsg("Processing on YouTube?");
      setProgress(100);
      if (videoId) setVideoLink(`https://youtu.be/${videoId}`);
      else setVideoLink("");

    } catch (err) {
      console.error(err);
      setStatusMsg(err.message || String(err));
    } finally {
      setUploading(false);
    }
  }, [accessToken, file, title, description, tags, privacy]);

  return (
    <div style={{ display: "grid", gridTemplateColumns: "1.2fr 1fr", gap: 16 }}>
      <div className="card" style={{ background: "transparent" }}>
        <div style={{ display: "grid", gap: 10 }}>
          <label className="badge">Video file</label>
          <input className="input" type="file" accept="video/*" onChange={handleFile} />

          {previewUrl && (
            <div className="card" style={{ overflow: "hidden" }}>
              <video ref={videoRef} src={previewUrl} controls style={{ width: "100%", borderRadius: 10 }} onLoadedMetadata={() => { /* ready */ }} />
              <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
                <button className="button" onClick={captureFrame}>Capture thumbnail</button>
                <span className="kbd">click while paused for precise frame</span>
              </div>
            </div>
          )}

          <label className="badge">Topic (influences auto metadata)</label>
          <input className="input" value={topic} onChange={(e) => setTopic(e.target.value)} placeholder="e.g. Notion workflows, Python tips, Fitness routine" />

          <div style={{ display: "flex", gap: 8 }}>
            <button className="button" onClick={() => {
              const m = generateTitleDescriptionTags(topic, file?.name || "");
              setTitle(m.title); setDescription(m.description); setTags(m.tags.join(", "));
            }}>Generate metadata</button>
            <button className="button ghost" onClick={() => { setTitle(""); setDescription(""); setTags(""); }}>Clear</button>
          </div>

          <label className="badge">Title</label>
          <input className="input" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Video title" />

          <label className="badge">Description</label>
          <textarea className="textarea" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Video description" />

          <div style={{ display: "grid", gridTemplateColumns: "1fr 160px", gap: 10 }}>
            <div>
              <label className="badge">Tags (comma-separated)</label>
              <input className="input" value={tags} onChange={(e) => setTags(e.target.value)} placeholder="tag1, tag2" />
            </div>
            <div>
              <label className="badge">Privacy</label>
              <select className="select" value={privacy} onChange={(e) => setPrivacy(e.target.value)}>
                <option value="private">Private</option>
                <option value="unlisted">Unlisted</option>
                <option value="public">Public</option>
              </select>
            </div>
          </div>

          <div className="progress"><span style={{ width: `${progress}%` }} /></div>
          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <button className="button primary" onClick={uploadResumable} disabled={!accessToken || !file || uploading}>
              {uploading ? `Uploading? ${progress}%` : "Upload to YouTube"}
            </button>
            <span style={{ color: "var(--muted)", fontSize: 13 }}>{statusMsg}</span>
          </div>

          {videoLink && (
            <a className="button" href={videoLink} target="_blank" rel="noreferrer">Open on YouTube</a>
          )}
        </div>
      </div>

      <div>
        <div className="card" style={{ marginBottom: 12 }}>
          <h4 style={{ marginTop: 0 }}>Thumbnail</h4>
          <canvas ref={canvasRef} style={{ width: "100%", borderRadius: 10, background: "#0e1528", border: "1px solid rgba(255,255,255,0.1)" }} />
          <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
            <a
              className="button"
              onClick={(e) => {
                const c = canvasRef.current; if (!c) return;
                const url = c.toDataURL("image/jpeg", 0.92);
                const a = document.createElement("a");
                a.href = url; a.download = (title || "thumbnail") + ".jpg"; a.click();
              }}
            >Download JPG</a>
            <span className="kbd">1280?720+ recommended</span>
          </div>
          <div style={{ color: "var(--muted)", fontSize: 12, marginTop: 6 }}>
            To set a custom thumbnail on YouTube, open the video details after processing and upload the downloaded image.
          </div>
        </div>
        <div className="card">
          <h4 style={{ marginTop: 0 }}>Tips</h4>
          <ul>
            <li>Connect a channel with YouTube Studio access and the correct scopes.</li>
            <li>Keep the tab open during upload for best reliability.</li>
            <li>If you hit quota errors, try again later or reduce API calls.</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
