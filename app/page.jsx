"use client";
import { useState } from "react";

export default function Home() {
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [msgs, setMsgs] = useState([
    {
      role: "assistant",
      text:
        "Hi! I’m your Tuition AI Agent.\n\nHow can I assist you today?",
    },
  ]);

  async function send() {
    const text = input.trim();
    if (!text || loading) return;

    setMsgs((m) => [...m, { role: "user", text }]);
    setInput("");
    setLoading(true);

    try {
      const r = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text }),
      });

      const j = await r.json().catch(() => ({}));
      setMsgs((m) => [...m, { role: "assistant", text: j.reply || "No reply" }]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main style={styles.page}>
      <div style={styles.card}>
        <div style={styles.header}>
          <div>
            <div style={styles.title}>Tuition AI Agent</div>
            <div style={styles.subtitle}>Chat → AI Intent → API Gateway → Midterm APIs</div>
          </div>
          <div style={styles.badge}>Local</div>
        </div>

        <div style={styles.chatArea}>
          {msgs.map((m, i) => (
            <div
              key={i}
              style={{
                display: "flex",
                justifyContent: m.role === "user" ? "flex-end" : "flex-start",
                marginBottom: 10,
              }}
            >
              <div
                style={{
                  ...styles.bubble,
                  ...(m.role === "user" ? styles.userBubble : styles.agentBubble),
                }}
              >
                <pre style={styles.pre}>{m.text}</pre>
              </div>
            </div>
          ))}

          {loading && (
            <div style={{ display: "flex", justifyContent: "flex-start", marginBottom: 10 }}>
              <div style={{ ...styles.bubble, ...styles.agentBubble }}>
                <span style={{ opacity: 0.8 }}>Agent is typing…</span>
              </div>
            </div>
          )}
        </div>

        <div style={styles.inputRow}>
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Type a message… (e.g., Show tuition for student 1001)"
            style={styles.input}
            onKeyDown={(e) => e.key === "Enter" && send()}
          />
          <button onClick={send} style={styles.btn} disabled={loading}>
            Send
          </button>
        </div>
      </div>
    </main>
  );
}

const styles = {
  page: {
    minHeight: "100vh",
    display: "flex",
    justifyContent: "center",
    padding: 24,
    fontFamily: "Arial, sans-serif",
    background: "#f6f7fb",
  },
  card: {
    width: "100%",
    maxWidth: 820,
    background: "white",
    border: "1px solid #e7e7ef",
    borderRadius: 16,
    overflow: "hidden",
    boxShadow: "0 8px 30px rgba(0,0,0,0.06)",
  },
  header: {
    padding: "16px 18px",
    borderBottom: "1px solid #eee",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  title: { fontSize: 18, fontWeight: 700, color: "#111827" },
  subtitle: { fontSize: 13, opacity: 0.7, marginTop: 3, color: "#6b7280" },
  badge: {
    fontSize: 12,
    padding: "6px 10px",
    borderRadius: 999,
    background: "#eef2ff",
    color: "#3730a3",
    fontWeight: 700,
  },
  chatArea: {
    padding: 16,
    height: 520,
    overflowY: "auto",
    background: "#fafafa",
  },
  bubble: {
    maxWidth: "78%",
    padding: "10px 12px",
    borderRadius: 14,
    lineHeight: 1.35,
    whiteSpace: "pre-wrap",
  },
  userBubble: {
    background: "#2563eb",
    color: "white",
    borderTopRightRadius: 6,
  },
  agentBubble: {
    background: "white",
    color: "#111827",
    border: "1px solid #e5e7eb",
    borderTopLeftRadius: 6,
  },
  pre: {
    margin: 0,
    fontFamily: "inherit",
    whiteSpace: "pre-wrap",
  },
  inputRow: {
    display: "flex",
    gap: 10,
    padding: 14,
    borderTop: "1px solid #eee",
    background: "white",
  },
  input: {
    flex: 1,
    padding: "12px 12px",
    borderRadius: 12,
    border: "1px solid #e5e7eb",
    outline: "none",
    fontSize: 14,
    color: "#111827",
  },
  btn: {
    padding: "12px 16px",
    borderRadius: 12,
    border: "none",
    background: "#111827",
    color: "white",
    fontWeight: 700,
    cursor: "pointer",
  },
};
