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
  maintenancesCount?: number;
};

type MaintenanceRecord = {
  id: string;
  truckId: string;
  date: string; // ISO
  type: string;
  cost: number;
  reason: string;
  nextMaintenanceDate?: string | null; // ISO
  odometerKm?: number | null;
  notes?: string | null;
};

export default function Trucks() {
  const [trucks, setTrucks] = useState<Truck[]>([]);
  const [maintenances, setMaintenances] = useState<MaintenanceRecord[]>([]);
  const [error, setError] = useState<string | null>(null);

  // ✅ Search
  const [search, setSearch] = useState("");

  // ---- Add Truck form
  const [plateNumber, setPlateNumber] = useState("");
  const [brand, setBrand] = useState("");
  const [model, setModel] = useState("");
  const [year, setYear] = useState<number>(2020);
  const [capacityTons, setCapacityTons] = useState<number>(10);
  const [status, setStatus] = useState("Active"); // Active | Maintenance | OutOfService

  // ---- Add Maintenance form
  const [selectedTruckId, setSelectedTruckId] = useState<string>("");
  const [mDate, setMDate] = useState<string>(() =>
    new Date().toISOString().slice(0, 16)
  );
  const [mType, setMType] = useState<string>("OilChange");
  const [mReason, setMReason] = useState<string>("");
  const [mCost, setMCost] = useState<number>(0);
  const [mOdometerKm, setMOdometerKm] = useState<number>(0);
  const [mNextDate, setMNextDate] = useState<string>("");
  const [mNotes, setMNotes] = useState<string>("");

  function getToken() {
    return localStorage.getItem("token") || "";
  }

  async function loadTrucks() {
    try {
      const res = await fetch(`${API_BASE}/api/trucks?page=1&pageSize=100`, {
        headers: { Authorization: `Bearer ${getToken()}` },
      });

      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(data?.message || "Erreur API");

      // ✅ backend renvoie { page, pageSize, total, items }
      const list: Truck[] = Array.isArray(data) ? data : data?.items ?? [];
      setTrucks(list);
      setError(null);

      if (!selectedTruckId && list.length > 0) {
        setSelectedTruckId(list[0].id);
      }
    } catch (e: any) {
      setError(e?.message || "Impossible de charger les camions");
    }
  }

  async function loadMaintenances() {
    try {
      const res = await fetch(`${API_BASE}/api/maintenancerecords`, {
        headers: { Authorization: `Bearer ${getToken()}` },
      });

      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(data?.message || "Erreur API");

      // ton controller renvoie soit un tableau, soit {items:[]}
      const list: MaintenanceRecord[] = Array.isArray(data) ? data : data?.items ?? [];
      setMaintenances(list);
      setError(null);
    } catch (e: any) {
      setError(e?.message || "Impossible de charger les maintenances");
    }
  }

  async function addTruck(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    try {
      const res = await fetch(`${API_BASE}/api/trucks`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${getToken()}`,
        },
        body: JSON.stringify({
          plateNumber,
          brand,
          model,
          year,
          capacityTons,
          status,
        }),
      });

      const data = await res.json().catch(() => null);

      if (!res.ok) {
        setError(data?.message || "Erreur ajout camion");
        return;
      }

      setPlateNumber("");
      setBrand("");
      setModel("");

      await loadTrucks();
    } catch {
      setError("Erreur serveur");
    }
  }

  async function addMaintenance(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!selectedTruckId) {
      setError("Choisis un camion d'abord.");
      return;
    }

    const payload = {
      truckId: selectedTruckId,
      date: new Date(mDate).toISOString(),
      type: mType,
      cost: Number(mCost),
      reason: mReason,
      nextMaintenanceDate: mNextDate ? new Date(mNextDate).toISOString() : null,
      odometerKm: mOdometerKm ? Number(mOdometerKm) : null,
      notes: mNotes || null,
    };

    try {
      const res = await fetch(`${API_BASE}/api/maintenancerecords`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${getToken()}`,
        },
        body: JSON.stringify(payload),
      });

      const data = await res.json().catch(() => null);

      if (!res.ok) {
        setError(data?.message || "Erreur ajout maintenance");
        return;
      }

      setMReason("");
      setMCost(0);
      setMNotes("");

      await loadMaintenances();
      await loadTrucks(); // pour maintenancesCount
    } catch {
      setError("Erreur serveur");
    }
  }

  async function updateTruckStatus(truck: Truck, newStatus: string) {
    setError(null);

    try {
      const res = await fetch(`${API_BASE}/api/trucks/${truck.id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${getToken()}`,
        },
        body: JSON.stringify({
          plateNumber: truck.plateNumber,
          brand: truck.brand,
          model: truck.model,
          year: truck.year ?? null,
          capacityTons: truck.capacityTons ?? null,
          status: newStatus,
        }),
      });

      const data = await res.json().catch(() => null);

      // PUT retourne 204 NoContent => data est null, c'est OK
      if (!res.ok) {
        setError(data?.message || "Erreur mise à jour status");
        return;
      }

      await loadTrucks();
    } catch {
      setError("Erreur serveur");
    }
  }

  useEffect(() => {
    loadTrucks();
    loadMaintenances();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const maintenanceForSelectedTruck = useMemo(() => {
    if (!selectedTruckId) return [];
    return maintenances
      .filter((m) => m.truckId === selectedTruckId)
      .sort((a, b) => (a.date < b.date ? 1 : -1));
  }, [maintenances, selectedTruckId]);

  const filteredTrucks = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return trucks;
    return trucks.filter((t) => {
      return (
        t.plateNumber.toLowerCase().includes(q) ||
        t.brand.toLowerCase().includes(q) ||
        t.model.toLowerCase().includes(q)
      );
    });
  }, [trucks, search]);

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
      background: "white",
      boxSizing: "border-box",
    },
    full: { gridColumn: "1 / -1" },
    error: {
      background: "#fff2f2",
      border: "1px solid #ffd1d1",
      color: "#9b1c1c",
      padding: "10px 12px",
      borderRadius: 12,
      marginBottom: 14,
      fontWeight: 700,
    },
    tableWrap: { overflowX: "auto" },
    table: {
      width: "100%",
      borderCollapse: "separate",
      borderSpacing: 0,
      border: "1px solid #e8e8ee",
      borderRadius: 14,
      overflow: "hidden",
      background: "white",
    },
    th: {
      textAlign: "left",
      padding: "12px 12px",
      background: "#f3f4f7",
      fontSize: 13,
      fontWeight: 800,
      borderBottom: "1px solid #e8e8ee",
      whiteSpace: "nowrap",
    },
    td: {
      padding: "12px 12px",
      borderBottom: "1px solid #f0f0f4",
      fontSize: 14,
      whiteSpace: "nowrap",
      verticalAlign: "middle",
    },
    badgeActive: {
      display: "inline-block",
      padding: "4px 12px",
      borderRadius: 999,
      border: "1px solid #b7f7c7",
      background: "#eaffef",
      color: "#116329",
      fontSize: 12,
      fontWeight: 800,
    },
    badgeMaintenance: {
      display: "inline-block",
      padding: "4px 12px",
      borderRadius: 999,
      border: "1px solid #ffd7a8",
      background: "#fff4e6",
      color: "#7a3e00",
      fontSize: 12,
      fontWeight: 800,
    },
    badgeOut: {
      display: "inline-block",
      padding: "4px 12px",
      borderRadius: 999,
      border: "1px solid #e5e7eb",
      background: "#f3f4f6",
      color: "#374151",
      fontSize: 12,
      fontWeight: 800,
    },
    footerRow: {
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center",
      gap: 12,
      marginTop: 10,
      flexWrap: "wrap",
    },
    hint: { fontSize: 12, color: "#666", margin: 0 },
    small: { fontSize: 12, color: "#555", margin: "6px 0 0 0" },
    actionsRow: { display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" },
  };

  function getBadgeStyle(s: string) {
    if (s === "Active") return styles.badgeActive;
    if (s === "Maintenance") return styles.badgeMaintenance;
    return styles.badgeOut;
  }

  function getToggleText(s: string) {
    if (s === "Active") return "Mettre en maintenance";
    if (s === "Maintenance") return "Réactiver";
    return "Réactiver";
  }

  function getToggleNextStatus(s: string) {
    if (s === "Active") return "Maintenance";
    return "Active";
  }

  return (
    <div style={styles.page}>
      <div style={styles.container}>
        <Header title="Camions" />

        {error && <div style={styles.error}>{error}</div>}

        <div style={styles.layout}>
          {/* LEFT */}
          <div>
            <div style={styles.card}>
              <h3 style={styles.cardTitle}>Ajouter un camion</h3>

              <form onSubmit={addTruck} style={styles.grid}>
                <input
                  style={styles.input}
                  placeholder="Plaque (PlateNumber)"
                  value={plateNumber}
                  onChange={(e) => setPlateNumber(e.target.value)}
                  required
                />
                <input
                  style={styles.input}
                  placeholder="Marque (Brand)"
                  value={brand}
                  onChange={(e) => setBrand(e.target.value)}
                  required
                />
                <input
                  style={styles.input}
                  placeholder="Modèle (Model)"
                  value={model}
                  onChange={(e) => setModel(e.target.value)}
                  required
                />

                <select
                  style={styles.input}
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                >
                  <option value="Active">Active</option>
                  <option value="Maintenance">Maintenance</option>
                  <option value="OutOfService">OutOfService</option>
                </select>

                <input
                  style={styles.input}
                  type="number"
                  placeholder="Année (Year)"
                  value={year}
                  onChange={(e) => setYear(Number(e.target.value))}
                  min={1950}
                  max={2100}
                  required
                />
                <input
                  style={styles.input}
                  type="number"
                  placeholder="Capacité (t) (CapacityTons)"
                  value={capacityTons}
                  onChange={(e) => setCapacityTons(Number(e.target.value))}
                  min={0}
                  step={1}
                  required
                />

                <div style={{ ...styles.footerRow, ...styles.full }}>
                  <p style={styles.hint}>Astuce : la plaque doit être unique.</p>
                  <button type="submit" style={styles.btnPrimary}>Ajouter</button>
                </div>
              </form>
            </div>

            <div style={styles.card}>
              <h3 style={styles.cardTitle}>Ajouter une maintenance</h3>
              <p style={styles.small}>Choisis un camion, puis remplis les infos.</p>

              <form onSubmit={addMaintenance} style={styles.grid}>
                <select
                  style={{ ...styles.input, ...styles.full }}
                  value={selectedTruckId}
                  onChange={(e) => setSelectedTruckId(e.target.value)}
                >
                  {trucks.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.plateNumber} — {t.brand} {t.model}
                    </option>
                  ))}
                </select>

                <input
                  style={styles.input}
                  type="datetime-local"
                  value={mDate}
                  onChange={(e) => setMDate(e.target.value)}
                  required
                />
                <input
                  style={styles.input}
                  placeholder="Type (ex: OilChange)"
                  value={mType}
                  onChange={(e) => setMType(e.target.value)}
                  required
                />

                <input
                  style={{ ...styles.input, ...styles.full }}
                  placeholder="Reason (ex: Vidange moteur)"
                  value={mReason}
                  onChange={(e) => setMReason(e.target.value)}
                  required
                />

                <input
                  style={styles.input}
                  type="number"
                  step="0.01"
                  placeholder="Cost"
                  value={mCost}
                  onChange={(e) => setMCost(Number(e.target.value))}
                  min={0}
                  required
                />
                <input
                  style={styles.input}
                  type="number"
                  placeholder="OdometerKm"
                  value={mOdometerKm}
                  onChange={(e) => setMOdometerKm(Number(e.target.value))}
                  min={0}
                />

                <input
                  style={{ ...styles.input, ...styles.full }}
                  type="datetime-local"
                  placeholder="NextMaintenanceDate"
                  value={mNextDate}
                  onChange={(e) => setMNextDate(e.target.value)}
                />

                <textarea
                  style={{ ...styles.input, ...styles.full, minHeight: 80, resize: "vertical" }}
                  placeholder="Notes"
                  value={mNotes}
                  onChange={(e) => setMNotes(e.target.value)}
                />

                <div style={{ ...styles.footerRow, ...styles.full }}>
                  <p style={styles.hint}>Après ajout, la liste se met à jour.</p>
                  <button type="submit" style={styles.btnPrimary}>Ajouter maintenance</button>
                </div>
              </form>
            </div>
          </div>

          {/* RIGHT */}
          <div>
            <div style={styles.card}>
              <h3 style={styles.cardTitle}>Liste des camions</h3>

              <input
                style={{ ...styles.input, marginBottom: 10 }}
                placeholder="Rechercher (plaque, marque, modèle)…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />

              <div style={styles.tableWrap}>
                <table style={styles.table}>
                  <thead>
                    <tr>
                      <th style={styles.th}>Plaque</th>
                      <th style={styles.th}>Marque</th>
                      <th style={styles.th}>Modèle</th>
                      <th style={styles.th}>Année</th>
                      <th style={styles.th}>Capacité (t)</th>
                      <th style={styles.th}>Status</th>
                      <th style={styles.th}>Maint.</th>
                      <th style={styles.th}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredTrucks.map((t) => (
                      <tr key={t.id}>
                        <td style={styles.td}>{t.plateNumber}</td>
                        <td style={styles.td}>{t.brand}</td>
                        <td style={styles.td}>{t.model}</td>
                        <td style={styles.td}>{t.year ?? ""}</td>
                        <td style={styles.td}>{t.capacityTons ?? ""}</td>
                        <td style={styles.td}>
                          <span style={getBadgeStyle(t.status)}>{t.status}</span>
                        </td>
                        <td style={styles.td}>{t.maintenancesCount ?? 0}</td>
                        <td style={styles.td}>
                          <div style={styles.actionsRow}>
                            <button
                              style={styles.btnSmall}
                              onClick={() => updateTruckStatus(t, getToggleNextStatus(t.status))}
                            >
                              {getToggleText(t.status)}
                            </button>

                            <button
                              style={styles.btnSmall}
                              onClick={() => updateTruckStatus(t, "OutOfService")}
                            >
                              OutOfService
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}

                    {filteredTrucks.length === 0 && (
                      <tr>
                        <td style={styles.td} colSpan={8}>
                          Aucun camion trouvé.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              <div style={{ marginTop: 10, display: "flex", gap: 10, flexWrap: "wrap" }}>
                <button style={styles.btn} onClick={loadTrucks}>Rafraîchir camions</button>
              </div>
            </div>

            <div style={styles.card}>
              <h3 style={styles.cardTitle}>Maintenances du camion sélectionné</h3>

              <div style={styles.tableWrap}>
                <table style={styles.table}>
                  <thead>
                    <tr>
                      <th style={styles.th}>Date</th>
                      <th style={styles.th}>Type</th>
                      <th style={styles.th}>Reason</th>
                      <th style={styles.th}>Cost</th>
                      <th style={styles.th}>OdometerKm</th>
                      <th style={styles.th}>Next</th>
                      <th style={styles.th}>Notes</th>
                    </tr>
                  </thead>
                  <tbody>
                    {maintenanceForSelectedTruck.map((m) => (
                      <tr key={m.id}>
                        <td style={styles.td}>{new Date(m.date).toLocaleString()}</td>
                        <td style={styles.td}>{m.type}</td>
                        <td style={styles.td}>{m.reason}</td>
                        <td style={styles.td}>{m.cost}</td>
                        <td style={styles.td}>{m.odometerKm ?? ""}</td>
                        <td style={styles.td}>
                          {m.nextMaintenanceDate ? new Date(m.nextMaintenanceDate).toLocaleString() : ""}
                        </td>
                        <td style={styles.td}>{m.notes ?? ""}</td>
                      </tr>
                    ))}

                    {maintenanceForSelectedTruck.length === 0 && (
                      <tr>
                        <td style={styles.td} colSpan={7}>
                          Aucune maintenance pour ce camion.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              <div style={{ marginTop: 10, display: "flex", gap: 10, flexWrap: "wrap" }}>
                <button style={styles.btn} onClick={loadMaintenances}>
                  Rafraîchir maintenances
                </button>
              </div>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
