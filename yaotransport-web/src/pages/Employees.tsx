import { useEffect, useMemo, useState } from "react";
import Header from "../components/Header";

const API_BASE = import.meta.env.VITE_API_URL ?? "http://localhost:5220";

type Employee = {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  role: string; // Staff | Manager | Admin
  status: string; // Active | Inactive
};

export default function Employees() {
  const [items, setItems] = useState<Employee[]>([]);
  const [error, setError] = useState<string | null>(null);

  // Search
  const [search, setSearch] = useState("");

  // Form
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [role, setRole] = useState("Staff");
  const [status, setStatus] = useState("Active");

  function getToken() {
    return localStorage.getItem("token") || "";
  }

  async function loadEmployees() {
    try {
      const res = await fetch(`${API_BASE}/api/employees?page=1&pageSize=100`, {
        headers: { Authorization: `Bearer ${getToken()}` },
      });

      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(data?.message || "Erreur API");

      const list: Employee[] = Array.isArray(data) ? data : data?.items ?? [];
      setItems(list);
      setError(null);
    } catch (e: any) {
      setError(e?.message || "Impossible de charger les employés");
    }
  }

  useEffect(() => {
    loadEmployees();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function addEmployee(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    try {
      const res = await fetch(`${API_BASE}/api/employees`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${getToken()}`,
        },
        body: JSON.stringify({
          firstName,
          lastName,
          email,
          phone,
          role,
          status,
        }),
      });

      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setError(data?.message || "Création refusée (Admin requis ?)");
        return;
      }

      setFirstName("");
      setLastName("");
      setEmail("");
      setPhone("");
      setRole("Staff");
      setStatus("Active");

      await loadEmployees();
    } catch (e: any) {
      setError(e?.message || "Erreur serveur");
    }
  }

  async function deleteEmployee(id: string) {
    if (!confirm("Supprimer cet employé ?")) return;

    try {
      const res = await fetch(`${API_BASE}/api/employees/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${getToken()}` },
      });

      // DELETE => souvent 204 NoContent
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        throw new Error(data?.message || "Suppression impossible");
      }

      await loadEmployees();
    } catch (e: any) {
      setError(e?.message || "Erreur suppression");
    }
  }

  async function toggleStatus(emp: Employee) {
    const next = emp.status === "Active" ? "Inactive" : "Active";

    try {
      const res = await fetch(`${API_BASE}/api/employees/${emp.id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${getToken()}`,
        },
        body: JSON.stringify({
          firstName: emp.firstName,
          lastName: emp.lastName,
          email: emp.email,
          phone: emp.phone,
          role: emp.role,
          status: next,
        }),
      });

      // PUT => souvent 204 NoContent
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        throw new Error(data?.message || "Mise à jour refusée (Admin requis ?)");
      }

      await loadEmployees();
    } catch (e: any) {
      setError(e?.message || "Erreur mise à jour");
    }
  }

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return items;
    return items.filter((e) =>
      `${e.firstName} ${e.lastName} ${e.email} ${e.phone} ${e.role} ${e.status}`
        .toLowerCase()
        .includes(q)
    );
  }, [items, search]);

  const styles: Record<string, React.CSSProperties> = {
    page: { minHeight: "100vh", background: "#f6f7fb", fontFamily: "Arial" },
    container: { padding: "24px 24px" },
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
      border: "1px solid #111",
      background: "#111",
      color: "white",
      cursor: "pointer",
      fontWeight: 800,
    },
    btnSmall: {
      padding: "6px 10px",
      borderRadius: 10,
      border: "1px solid #ddd",
      background: "white",
      cursor: "pointer",
      fontWeight: 800,
      fontSize: 12,
      whiteSpace: "nowrap",
    },
    btnSmallDanger: {
      padding: "6px 10px",
      borderRadius: 10,
      border: "1px solid #ffd1d1",
      background: "#fff2f2",
      color: "#9b1c1c",
      cursor: "pointer",
      fontWeight: 800,
      fontSize: 12,
      whiteSpace: "nowrap",
    },
    card: {
      background: "white",
      border: "1px solid #e8e8ee",
      borderRadius: 14,
      padding: 14,
      boxShadow: "0 2px 10px rgba(0,0,0,0.04)",
      marginBottom: 14,
    },
    grid: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 },
    input: {
      padding: "10px 12px",
      borderRadius: 10,
      border: "1px solid #ddd",
      width: "100%",
      boxSizing: "border-box",
      background: "white",
      outline: "none",
    },
    tableWrap: { overflowX: "auto" },
    table: {
      width: "100%",
      borderCollapse: "separate",
      borderSpacing: 0,
      border: "1px solid #eee",
      borderRadius: 12,
      overflow: "hidden",
      background: "white",
    },
    th: {
      textAlign: "left",
      padding: 10,
      fontSize: 12,
      background: "#fafafa",
      borderBottom: "1px solid #eee",
      whiteSpace: "nowrap",
      color: "#666",
      fontWeight: 800,
    },
    td: {
      padding: 10,
      fontSize: 13,
      borderBottom: "1px solid #f0f0f0",
      whiteSpace: "nowrap",
      verticalAlign: "middle",
    },
    error: {
      background: "#fff2f2",
      border: "1px solid #ffd1d1",
      color: "#9b1c1c",
      padding: 10,
      borderRadius: 12,
      marginBottom: 14,
      fontWeight: 700,
    },
    actions: { display: "flex", gap: 8, flexWrap: "wrap" },
  };

  return (
    <div style={styles.page}>
      <div style={styles.container}>
        <Header title="Employés" />

        {error && <div style={styles.error}>{error}</div>}

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
          {/* FORM */}
          <div style={styles.card}>
            <h2 style={{ margin: 0, marginBottom: 10 }}>Ajouter un employé</h2>
            <form onSubmit={addEmployee}>
              <div style={styles.grid}>
                <input
                  style={styles.input}
                  placeholder="Prénom"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                />
                <input
                  style={styles.input}
                  placeholder="Nom"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                />
                <input
                  style={styles.input}
                  placeholder="Email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
                <input
                  style={styles.input}
                  placeholder="Téléphone"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />

                <select style={styles.input} value={role} onChange={(e) => setRole(e.target.value)}>
                  <option value="Staff">Staff</option>
                  <option value="Manager">Manager</option>
                  <option value="Admin">Admin</option>
                </select>

                <select
                  style={styles.input}
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                >
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </div>

              <div style={{ marginTop: 10 }}>
                <button type="submit" style={styles.btnPrimary}>
                  Ajouter
                </button>
              </div>
            </form>
          </div>

          {/* LIST */}
          <div style={styles.card}>
            <h2 style={{ margin: 0, marginBottom: 10 }}>Liste des employés</h2>

            <input
              style={{ ...styles.input, marginBottom: 10 }}
              placeholder="Rechercher…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />

            <div style={styles.tableWrap}>
              <table style={styles.table}>
                <thead>
                  <tr>
                    <th style={styles.th}>Nom</th>
                    <th style={styles.th}>Email</th>
                    <th style={styles.th}>Téléphone</th>
                    <th style={styles.th}>Rôle</th>
                    <th style={styles.th}>Statut</th>
                    <th style={styles.th}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((e) => (
                    <tr key={e.id}>
                      <td style={styles.td}>
                        <b>
                          {e.lastName} {e.firstName}
                        </b>
                      </td>
                      <td style={styles.td}>{e.email}</td>
                      <td style={styles.td}>{e.phone || "—"}</td>
                      <td style={styles.td}>{e.role}</td>
                      <td style={styles.td}>{e.status}</td>
                      <td style={styles.td}>
                        <div style={styles.actions}>
                          <button style={styles.btnSmall} onClick={() => toggleStatus(e)}>
                            {e.status === "Active" ? "Désactiver" : "Réactiver"}
                          </button>
                          <button style={styles.btnSmallDanger} onClick={() => deleteEmployee(e.id)}>
                            Supprimer
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}

                  {filtered.length === 0 && (
                    <tr>
                      <td style={styles.td} colSpan={6}>
                        Aucun employé trouvé.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div style={{ marginTop: 10 }}>
              <button style={styles.btn} onClick={loadEmployees}>
                Rafraîchir
              </button>
            </div>
          </div>
        </div>

        <div style={{ marginTop: 14, color: "#666", fontSize: 12 }}>
          API : <b>{API_BASE}</b>
        </div>
      </div>
    </div>
  );
}
