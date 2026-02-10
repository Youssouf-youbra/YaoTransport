type HeaderProps = {
  title: string;
};

export default function Header({ title }: HeaderProps) {
  const go = (path: string) => (window.location.href = path);

  function logout() {
    localStorage.removeItem("token");
    go("/");
  }

  const styles: Record<string, React.CSSProperties> = {
    header: {
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center",
      gap: 12,
      marginBottom: 14,
      flexWrap: "wrap",
    },
    title: { margin: 0, fontSize: 28, fontWeight: 800 },
    nav: { display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" },
    btn: {
      padding: "10px 14px",
      borderRadius: 10,
      border: "1px solid #ddd",
      background: "white",
      cursor: "pointer",
      fontWeight: 700,
    },
    btnPrimary: {
      padding: "10px 14px",
      borderRadius: 10,
      border: "1px solid #111827",
      background: "#111827",
      color: "white",
      cursor: "pointer",
      fontWeight: 800,
    },
  };

  return (
    <div style={styles.header}>
      <h1 style={styles.title}>{title}</h1>

      <div style={styles.nav}>
        <button style={styles.btn} onClick={() => go("/dashboard")}>
          Dashboard
        </button>

        <button style={styles.btn} onClick={() => go("/trucks")}>
          Camions
        </button>

        <button style={styles.btn} onClick={() => go("/drivers")}>
          Chauffeurs
        </button>

        <button style={styles.btn} onClick={() => go("/employees")}>
          Employés
        </button>

        {/* NOUVEAU : Gestion numérique */}
        <button style={styles.btnPrimary} onClick={() => go("/trips")}>
          Voyages
        </button>

        <button style={styles.btn} onClick={logout}>
          Déconnexion
        </button>
      </div>
    </div>
  );
}
