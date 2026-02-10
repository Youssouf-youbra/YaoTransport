import { useEffect, useMemo, useState } from "react";
import Header from "../components/Header";

const API_BASE = import.meta.env.VITE_API_URL ?? "http://localhost:5220";

type Truck = {
  id: string;
  plateNumber: string;
  brand: string;
  model: string;
  year?: number | null;
  capacityTons?: number | null;
  status: string; // Active | Maintenance | OutOfService
};

type Driver = {
  id: string;
  firstName: string;
  lastName: string;
  phone: string;
  licenseNumber: string;
  status: string; // Active | Inactive
  truckId: string | null;
  truckPlateNumber?: string | null; // ✅ vient du backend
};

export default function Drivers() {
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [trucks, setTrucks] = useState<Truck[]>([]);
  const [error, setError] = useState<string | null>(null);

  // Search
  const [search, setSearch] = useState("");

  // Add form
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [phone, setPhone] = useState("");
  const [licenseNumber, setLicenseNumber] = useState("");
  const [status, setStatus] = useState("Active");
  const [truckId, setTruckId] = useState<string>(""); // "" => null

  function getToken() {
    return localStorage.getItem("token") || "";
  }

  async function loadDrivers() {
    try {
      const res = await fetch(`${API_BASE}/api/drivers?page=1&pageSize=100`, {
        headers: { Authorization: `Bearer ${getToken()}` },
      });

      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(data?.message || "Erreur API");

      const list: Driver[] = Array.isArray(data) ? data : data?.items ?? [];
      setDrivers(list);
      setError(null);
    } catch (e: any) {
      setError(e?.message || "Impossible de charger les chauffeurs");
    }
  }

  async function loadTrucks() {
    try {
      const res = await fetch(`${API_BASE}/api/trucks?page=1&pageSize=100`, {
        headers: { Authorization: `Bearer ${getToken()}` },
      });

      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(data?.message || "Erreur API");

      const list: Truck[] = Array.isArray(data) ? data : data?.items ?? [];
      setTrucks(list);
      setError(null);
    } catch (e: any) {
      setError(e?.message || "Impossible de charger les camions");
    }
  }

  useEffect(() => {
    loadDrivers();
    loadTrucks();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function addDriver(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const payload = {
      firstName,
      lastName,
      phone,
      licenseNumber,
      status,
      truckId: truckId ? truckId : null,
    };

    try {
      const res = await fetch(`${API_BASE}/api/drivers`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${getToken()}`,
        },
        body: JSON.stringify(payload),
      });

      const data = await res.json().catch(() => null);

      if (!res.ok) {
        setError(data?.message || "Échec création chauffeur (Admin requis ?)");
        return;
      }

      setFirstName("");
      setLastName("");
      setPhone("");
      setLicenseNumber("");
      setStatus("Active");
      setTruckId("");

      await loadDrivers();
    } catch (e: any) {
      setError(e?.message || "Erreur serveur");
    }
  }

  async function deleteDriver(id: string) {
    if (!confirm("Supprimer ce chauffeur ?")) return;

    try {
      const res = await fetch(`${API_BASE}/api/drivers/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${getToken()}` },
      });

      // DELETE => 204 NoContent, pas de JSON
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        throw new Error(data?.message || "Suppression impossible");
      }

      await loadDrivers();
    } catch (e: any) {
      setError(e?.message || "Erreur suppression");
    }
  }

  async function toggleStatus(d: Driver) {
    const next = d.status === "Active" ? "Inactive" : "Active";

    const payload = {
      firstName: d.firstName,
      lastName: d.lastName,
      phone: d.phone,
      licenseNumber: d.licenseNumber,
      status: next,
      truckId: d.truckId,
    };

    try {
      const res = await fetch(`${API_BASE}/api/drivers/${d.id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${getToken()}`,
        },
        body: JSON.stringify(payload),
      });

      // PUT => 204 NoContent si OK
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        throw new Error(data?.message || "Mise à jour impossible (Admin requis ?)");
      }

      await loadDrivers();
    } catch (e: any) {
      setError(e?.message || "Erreur mise à jour");
    }
  }

  const filteredDrivers = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return drivers;

    return drivers.filter((d) => {
      const truckLabel = (d.truckPlateNumber || "").toLowerCase();

      return (
        d.firstName.toLowerCase().includes(q) ||
        d.lastName.toLowerCase().includes(q) ||
        d.licenseNumber.toLowerCase().includes(q) ||
        (d.phone || "").toLowerCase().includes(q) ||
        truckLabel.includes(q)
      );
    });
  }, [drivers, search]);

  const styles: Record<string, React.CSSProperties> = {
    page: {
      minHeight: "100vh",
      background: "#f6f7fb",
      padding: 0,
      fontFamily: "Arial",
    },
    container: {
      width: "100%",
      margin: 0,
      padding: "24px 24px",
      boxSizing: "border-box",
    },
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
      cursor: "pointer",
      fontWeight: 800,
      fontSize: 12,
      whiteSpace: "nowrap",
      color: "#9b1c1c",
    },
    card: {
      background: "white",
      border: "1px solid #e8e8ee",
      borderRadius: 14,
      padding: 14,
      boxShadow: "0 2px 10px rgba(0,0,0,0.04)",
      marginBottom: 14,
    },
    cardTitle: {
      margin: 0,
      fontSize: 16,
      fontWeight: 800,
      marginBottom: 10,
    },
    layout: {
      display: "grid",
      gridTemplateColumns: "1fr 1fr",
      gap: 14,
      alignItems: "start",
    },
    grid: {
      display: "grid",
      gridTemplateColumns: "1fr 1fr",
      gap: 10,
    },
    input: {
      padding: "10px 12px",
      borderRadius: 10,
      border: "1px solid #ddd",
      outline: "none",
      width: "100%",
      boxSizing: "border-box",
      background: "white",
    },
    hint: {
      marginTop: 8,
      color: "#666",
      fontSize: 12,
      lineHeight: 1.4,
    },
    tableWrap: { overflowX: "auto" },
    table: {
      width: "100%",
      borderCollapse: "separate",
      borderSpacing: 0,
      overflow: "hidden",
      border: "1px solid #eee",
      borderRadius: 12,
    },
    th: {
      textAlign: "left",
      padding: "10px 12px",
      fontSize: 12,
      color: "#666",
      background: "#fafafa",
      borderBottom: "1px solid #eee",
      whiteSpace: "nowrap",
    },
    td: {
      padding: "10px 12px",
      borderBottom: "1px solid #f0f0f0",
      fontSize: 13,
      verticalAlign: "middle",
      whiteSpace: "nowrap",
    },
    badge: {
      display: "inline-block",
      padding: "5px 10px",
      borderRadius: 999,
      fontSize: 12,
      fontWeight: 800,
      border: "1px solid #ddd",
      background: "#f3f4f6",
      whiteSpace: "nowrap",
    },
    badgeActive: { border: "1px solid #c7f0d2", background: "#eafff0" },
    badgeInactive: {
      border: "1px solid #ffd1d1",
      background: "#fff2f2",
      color: "#9b1c1c",
    },
    actions: {
      display: "flex",
      gap: 8,
      alignItems: "center",
      justifyContent: "flex-end",
    },
    error: {
      background: "#fff2f2",
      border: "1px solid #ffd1d1",
      color: "#9b1c1c",
      padding: "10px 12px",
      borderRadius: 12,
      marginBottom: 14,
      fontWeight: 700,
    },
  };

  return (
    <div style={styles.page}>
      <div style={styles.container}>
        <Header title="Chauffeurs" />

        {error && <div style={styles.error}>{error}</div>}

        <div style={styles.layout}>
          {/* Add driver */}
          <div style={styles.card}>
            <h2 style={styles.cardTitle}>Ajouter un chauffeur</h2>

            <form onSubmit={addDriver}>
              <div style={styles.grid}>
                <input
                  style={styles.input}
                  placeholder="Prénom (FirstName)"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                />
                <input
                  style={styles.input}
                  placeholder="Nom (LastName)"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                />

                <input
                  style={styles.input}
                  placeholder="Téléphone"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
                <input
                  style={styles.input}
                  placeholder="Numéro permis (LicenseNumber)"
                  value={licenseNumber}
                  onChange={(e) => setLicenseNumber(e.target.value)}
                />

                <select
                  style={styles.input}
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                >
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                </select>

                <select
                  style={styles.input}
                  value={truckId}
                  onChange={(e) => setTruckId(e.target.value)}
                >
                  <option value="">(Aucun camion assigné)</option>
                  {trucks.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.plateNumber} — {t.brand} {t.model}
                    </option>
                  ))}
                </select>
              </div>

              <div style={{ marginTop: 12, display: "flex", gap: 10 }}>
                <button style={styles.btnPrimary} type="submit">
                  Ajouter
                </button>
                <button
                  style={styles.btn}
                  type="button"
                  onClick={() => {
                    setFirstName("");
                    setLastName("");
                    setPhone("");
                    setLicenseNumber("");
                    setStatus("Active");
                    setTruckId("");
                  }}
                >
                  Reset
                </button>
              </div>

              <div style={styles.hint}>
                Astuce : le <b>numéro de permis</b> doit être <b>unique</b>. Le{" "}
                <b>truckId</b> est optionnel. Règle métier : un camion ne peut pas
                avoir <b>2 chauffeurs Active</b>.
              </div>
            </form>
          </div>

          {/* List drivers */}
          <div style={styles.card}>
            <h2 style={styles.cardTitle}>Liste des chauffeurs</h2>

            <input
              style={styles.input}
              placeholder="Rechercher (nom, permis, téléphone, plaque)..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />

            <div style={{ height: 10 }} />

            <div style={styles.tableWrap}>
              <table style={styles.table}>
                <thead>
                  <tr>
                    <th style={styles.th}>Nom</th>
                    <th style={styles.th}>Téléphone</th>
                    <th style={styles.th}>Permis</th>
                    <th style={styles.th}>Camion</th>
                    <th style={styles.th}>Statut</th>
                    <th style={{ ...styles.th, textAlign: "right" }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredDrivers.map((d) => {
                    const badgeStyle =
                      d.status === "Active"
                        ? { ...styles.badge, ...styles.badgeActive }
                        : { ...styles.badge, ...styles.badgeInactive };

                    const truckLabel = d.truckPlateNumber
                      ? d.truckPlateNumber
                      : d.truckId
                      ? "(Assigné)"
                      : "—";

                    return (
                      <tr key={d.id}>
                        <td style={styles.td}>
                          <b>
                            {d.lastName} {d.firstName}
                          </b>
                        </td>
                        <td style={styles.td}>{d.phone || "—"}</td>
                        <td style={styles.td}>{d.licenseNumber}</td>
                        <td style={styles.td}>{truckLabel}</td>
                        <td style={styles.td}>
                          <span style={badgeStyle}>{d.status}</span>
                        </td>
                        <td style={{ ...styles.td, textAlign: "right" }}>
                          <div style={styles.actions}>
                            <button style={styles.btnSmall} onClick={() => toggleStatus(d)}>
                              {d.status === "Active" ? "Désactiver" : "Réactiver"}
                            </button>

                            <button
                              style={styles.btnSmallDanger}
                              onClick={() => deleteDriver(d.id)}
                            >
                              Supprimer
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}

                  {filteredDrivers.length === 0 && (
                    <tr>
                      <td style={styles.td} colSpan={6}>
                        Aucun chauffeur trouvé.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div style={{ marginTop: 10, display: "flex", gap: 10 }}>
              <button style={styles.btn} onClick={loadDrivers}>
                Rafraîchir chauffeurs
              </button>
              <button style={styles.btn} onClick={loadTrucks}>
                Rafraîchir camions
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
