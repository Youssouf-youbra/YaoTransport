import { useState } from "react";

const API_BASE = import.meta.env.VITE_API_URL ?? "http://localhost:5220";

export default function Login() {
  const [email, setEmail] = useState("admin@yaotransport.com");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setMessage(null);
    setLoading(true);

    try {
      const res = await fetch(`${API_BASE}/api/Auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        setMessage(data?.message || "Email ou mot de passe incorrect");
        setLoading(false);
        return;
      }

      const token = data?.token || data?.accessToken;
      if (!token) {
        setMessage("Token manquant dans la réponse du serveur");
        setLoading(false);
        return;
      }

      localStorage.setItem("token", token);

      // ✅ Redirection vers le Dashboard
      window.location.href = "/dashboard";
    } catch {
      setMessage("Erreur serveur");
      setLoading(false);
    }
  }

  const styles: Record<string, React.CSSProperties> = {
    page: {
      position: "fixed",
      inset: 0,
      width: "100vw",
      height: "100vh",
      display: "grid",
      placeItems: "center",
      padding: 16,
      background: "#f8f9fa",
      color: "#212529",
      fontFamily:
        'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, "Noto Sans", "Liberation Sans", sans-serif',
      overflow: "auto",
    },
    card: {
      width: "100%",
      maxWidth: 420,
      background: "#fff",
      border: "1px solid rgba(0,0,0,0.08)",
      borderRadius: 14,
      boxShadow: "0 10px 30px rgba(0,0,0,0.08)",
      padding: 22,
    },
    header: {
      textAlign: "center",
      marginBottom: 18,
    },
    logo: {
      width: 64,
      height: 64,
      borderRadius: 14,
      objectFit: "cover",
      border: "1px solid rgba(0,0,0,0.08)",
      marginBottom: 10,
    },
    title: {
      margin: 0,
      fontSize: 22,
      fontWeight: 800,
      letterSpacing: 0.2,
    },
    subtitle: {
      margin: "6px 0 0 0",
      fontSize: 13,
      color: "#6c757d",
      fontWeight: 600,
    },
    label: {
      fontSize: 13,
      fontWeight: 700,
      marginBottom: 6,
      display: "block",
    },
    input: {
      width: "100%",
      padding: "10px 12px",
      borderRadius: 10,
      border: "1px solid #ced4da",
      outline: "none",
      fontSize: 14,
      boxSizing: "border-box",
    },
    inputWrap: {
      marginBottom: 12,
    },
    btn: {
      width: "100%",
      padding: "10px 12px",
      borderRadius: 10,
      border: "1px solid #212529",
      background: "#212529",
      color: "#fff",
      fontWeight: 800,
      cursor: "pointer",
      fontSize: 14,
    },
    btnDisabled: {
      opacity: 0.75,
      cursor: "not-allowed",
    },
    alert: {
      marginTop: 12,
      background: "#f8d7da",
      border: "1px solid #f5c2c7",
      color: "#842029",
      padding: "10px 12px",
      borderRadius: 10,
      fontWeight: 700,
      fontSize: 13,
      textAlign: "center",
    },
    hr: {
      height: 1,
      background: "rgba(0,0,0,0.06)",
      border: 0,
      margin: "16px 0",
    },
    smallNote: {
      fontSize: 12,
      color: "#6c757d",
      textAlign: "center",
      margin: 0,
    },
    footer: {
      marginTop: 16,
      textAlign: "center",
      fontSize: 12,
      color: "#6c757d",
      fontWeight: 600,
    },
  };

  return (
    <div style={styles.page}>
      <div style={styles.card}>
        <div style={styles.header}>
          <img src="/bg.jpeg" alt="Yao Transport" style={styles.logo} />
          <h2 style={styles.title}>Connexion</h2>
          <p style={styles.subtitle}>Accès sécurisé — YaoTransport</p>
        </div>

        <form onSubmit={handleSubmit}>
          <div style={styles.inputWrap}>
            <label style={styles.label}>Email</label>
            <input
              style={styles.input}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="ex: admin@yaotransport.com"
              autoComplete="email"
            />
          </div>

          <div style={styles.inputWrap}>
            <label style={styles.label}>Mot de passe</label>
            <input
              style={styles.input}
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Mot de passe"
              autoComplete="current-password"
            />
          </div>

          <button
            type="submit"
            style={{ ...styles.btn, ...(loading ? styles.btnDisabled : {}) }}
            disabled={loading}
          >
            {loading ? "Connexion..." : "Se connecter"}
          </button>
        </form>

        {message && <div style={styles.alert}>{message}</div>}

        <hr style={styles.hr} />

        <p style={styles.smallNote}>
          API : <b>{API_BASE}</b>
        </p>

        <div style={styles.footer}>© {new Date().getFullYear()} Yao Transport SARL</div>
      </div>
    </div>
  );
}
