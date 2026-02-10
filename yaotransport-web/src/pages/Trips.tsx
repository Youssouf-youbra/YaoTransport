import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

type Truck = {
  id: string;
  plateNumber: string;
  brand: string;
  model: string;
  year: number;
  capacityTons: number;
  status: string;
};

type Trip = {
  id: string;
  truckId: string;
  truck: Truck | null;
  route: string;
  tripDate: string; // ISO
  netProfit: any; // numeric peut arriver en string
  status: string; // Completed | Planned | Cancelled
  createdAt: string;
  updatedAt: string;
};

const API_BASE = "http://localhost:5220";

function getToken() {
  return localStorage.getItem("token") || "";
}

function monthKey(d: Date) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  return `${y}-${m}`;
}

function formatMoney(n: number) {
  try {
    return new Intl.NumberFormat("fr-CA").format(n);
  } catch {
    return String(n);
  }
}

function toNumberSafe(v: any) {
  const n = typeof v === "string" ? parseFloat(v) : Number(v);
  return isNaN(n) ? 0 : n;
}

function isoToDateInput(iso: string) {
  try {
    const d = new Date(iso);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  } catch {
    return "";
  }
}

/**
 * ✅ FIX TIMEZONE
 * On envoie la date à 12:00 LOCAL (pas de Z)
 * => évite de retomber au mois précédent (ex: mars -> février au Québec)
 */
function dateInputToIso(dateStr: string) {
  return new Date(`${dateStr}T12:00:00`).toISOString();
}

function toCsvValue(v: any) {
  const s = String(v ?? "");
  const escaped = s.replace(/"/g, '""');
  if (/[",\n]/.test(escaped)) return `"${escaped}"`;
  return escaped;
}

export default function Trips() {
  const navigate = useNavigate();

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>("");
  const [trips, setTrips] = useState<Trip[]>([]);
  const [trucks, setTrucks] = useState<any>([]); // robuste si API renvoie pagination

  const safeTrucks: Truck[] = Array.isArray(trucks) ? trucks : [];

  const [selectedMonth, setSelectedMonth] = useState<string>(() => monthKey(new Date()));

  // Form Ajout
  const [truckId, setTruckId] = useState<string>("");
  const [route, setRoute] = useState<string>("Douala → N'Djamena");
  const [tripDate, setTripDate] = useState<string>(() => {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  });
  const [netProfit, setNetProfit] = useState<number>(2500000);
  const [status, setStatus] = useState<string>("Completed");

  // ===== Modal (édition) =====
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editId, setEditId] = useState<string>("");
  const [editTruckId, setEditTruckId] = useState<string>("");
  const [editRoute, setEditRoute] = useState<string>("");
  const [editDate, setEditDate] = useState<string>("");
  const [editProfit, setEditProfit] = useState<number>(0);
  const [editStatus, setEditStatus] = useState<string>("Planned");

  function openEditModal(t: Trip) {
    setEditId(t.id);
    setEditTruckId(t.truckId);
    setEditRoute(t.route || "");
    setEditDate(t.tripDate ? isoToDateInput(t.tripDate) : "");
    setEditProfit(toNumberSafe(t.netProfit));
    setEditStatus(t.status || "Planned");
    setIsModalOpen(true);
  }

  function closeModal() {
    setIsModalOpen(false);
  }

  async function fetchAll() {
    setError("");
    setLoading(true);
    try {
      const token = getToken();
      if (!token) {
        setError("Token manquant. Connecte-toi d’abord.");
        setLoading(false);
        return;
      }

      const [tripsRes, trucksRes] = await Promise.all([
        fetch(`${API_BASE}/api/trips`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch(`${API_BASE}/api/trucks?page=1&pageSize=200`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
      ]);

      if (!tripsRes.ok) throw new Error(`Trips: ${tripsRes.status} ${await tripsRes.text()}`);
      if (!trucksRes.ok) throw new Error(`Trucks: ${trucksRes.status} ${await trucksRes.text()}`);

      const tripsRaw = await tripsRes.json();
      const trucksRaw = await trucksRes.json();

      const tripsData: Trip[] = Array.isArray(tripsRaw) ? tripsRaw : tripsRaw?.items ?? [];
      const trucksData: Truck[] = Array.isArray(trucksRaw) ? trucksRaw : trucksRaw?.items ?? [];

      setTrips(tripsData);
      setTrucks(trucksData);

      if (!truckId && trucksData?.length) setTruckId(trucksData[0].id);
    } catch (e: any) {
      setError(e?.message || "Erreur inconnue");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filteredTrips = useMemo(() => {
    return trips.filter((t) => {
      if (!t.tripDate) return false;
      return monthKey(new Date(t.tripDate)) === selectedMonth;
    });
  }, [trips, selectedMonth]);

  const summary = useMemo(() => {
    const totalTrips = filteredTrips.length;
    const completedTrips = filteredTrips.filter((t) => t.status === "Completed").length;
    const totalNetProfit = filteredTrips.reduce((acc, t) => acc + toNumberSafe(t.netProfit), 0);

    const forecastTrips = safeTrucks.length * 2;
    const forecastNetProfit = forecastTrips * 2500000;

    const profitByTruck: Record<string, number> = {};
    for (const t of filteredTrips) {
      const key = t.truck?.plateNumber || t.truckId;
      profitByTruck[key] = (profitByTruck[key] || 0) + toNumberSafe(t.netProfit);
    }

    const byTruckList = Object.entries(profitByTruck)
      .map(([k, v]) => ({ key: k, value: v }))
      .sort((a, b) => b.value - a.value);

    return { totalTrips, completedTrips, totalNetProfit, forecastTrips, forecastNetProfit, byTruckList };
  }, [filteredTrips, safeTrucks]);

  async function createTrip() {
    setError("");
    setLoading(true);
    try {
      const token = getToken();
      if (!token) throw new Error("Token manquant. Connecte-toi d’abord.");
      if (!truckId) throw new Error("Choisis un camion.");
      if (!route.trim()) throw new Error("Route requise.");

      const payload = {
        truckId,
        route: route.trim(),
        tripDate: dateInputToIso(tripDate),
        netProfit: Number(netProfit) || 0,
        status,
      };

      const res = await fetch(`${API_BASE}/api/trips`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify(payload),
      });

      if (!res.ok) throw new Error(`POST trips: ${res.status} ${await res.text()}`);

      await fetchAll();
    } catch (e: any) {
      setError(e?.message || "Erreur création voyage");
    } finally {
      setLoading(false);
    }
  }

  async function saveEdit() {
    setError("");
    setLoading(true);
    try {
      const token = getToken();
      if (!token) throw new Error("Token manquant. Connecte-toi d’abord.");
      if (!editId) throw new Error("ID voyage manquant.");
      if (!editTruckId) throw new Error("Choisis un camion.");
      if (!editRoute.trim()) throw new Error("Route requise.");
      if (!editDate) throw new Error("Date requise.");

      const updated = {
        id: editId,
        truckId: editTruckId,
        truck: null,
        route: editRoute.trim(),
        tripDate: dateInputToIso(editDate),
        netProfit: Number(editProfit) || 0,
        status: editStatus,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      const res = await fetch(`${API_BASE}/api/trips/${editId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify(updated),
      });

      if (!res.ok) throw new Error(`PUT trips: ${res.status} ${await res.text()}`);

      closeModal();
      await fetchAll();
    } catch (e: any) {
      setError(e?.message || "Erreur modification voyage");
    } finally {
      setLoading(false);
    }
  }

  // ✅ SUPPRESSION uniquement pour les voyages Completed
  async function deleteTrip(id: string) {
    const ok = window.confirm("Supprimer ce voyage ? (action irréversible)");
    if (!ok) return;

    setError("");
    setLoading(true);
    try {
      const token = getToken();
      if (!token) throw new Error("Token manquant. Connecte-toi d’abord.");

      const res = await fetch(`${API_BASE}/api/trips/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!res.ok) throw new Error(`DELETE trips: ${res.status} ${await res.text()}`);

      if (isModalOpen && editId === id) closeModal();
      await fetchAll();
    } catch (e: any) {
      setError(e?.message || "Erreur suppression voyage");
    } finally {
      setLoading(false);
    }
  }

  function exportCsv() {
    const rows = filteredTrips.map((t) => {
      const truckLabel = t.truck?.plateNumber || t.truckId;
      return {
        Id: t.id,
        Truck: truckLabel,
        Route: t.route,
        Date: t.tripDate,
        NetProfit: toNumberSafe(t.netProfit),
        Status: t.status,
      };
    });

    const header = ["Id", "Truck", "Route", "Date", "NetProfit", "Status"];
    const csv =
      header.join(",") +
      "\n" +
      rows.map((r) => header.map((h) => toCsvValue((r as any)[h])).join(",")).join("\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `trips_${selectedMonth}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  const styles: Record<string, React.CSSProperties> = {
    page: { padding: 24 },
    headerRow: { display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" },
    title: { fontSize: 34, fontWeight: 900, margin: 0 },
    pill: { padding: "8px 12px", borderRadius: 999, border: "1px solid #e5e7eb", background: "white", fontWeight: 700 },
    btn: { padding: "10px 14px", borderRadius: 10, border: "1px solid #e5e7eb", background: "white", cursor: "pointer", fontWeight: 800 },
    btnDark: { padding: "10px 14px", borderRadius: 10, border: "1px solid #111827", background: "#111827", color: "white", cursor: "pointer", fontWeight: 800 },
    btnDanger: { padding: "10px 14px", borderRadius: 10, border: "1px solid #dc2626", background: "#dc2626", color: "white", cursor: "pointer", fontWeight: 900 },
    btnSmall: { padding: "8px 10px", borderRadius: 10, border: "1px solid #e5e7eb", background: "white", cursor: "pointer", fontWeight: 800, fontSize: 12 },
    btnSmallDanger: { padding: "8px 10px", borderRadius: 10, border: "1px solid #dc2626", background: "#fff", cursor: "pointer", fontWeight: 900, fontSize: 12, color: "#dc2626" },
    grid: { display: "grid", gridTemplateColumns: "repeat(12, 1fr)", gap: 16, marginTop: 16 },
    card: { gridColumn: "span 4", background: "white", border: "1px solid #e5e7eb", borderRadius: 16, padding: 16, boxShadow: "0 2px 10px rgba(0,0,0,0.04)" },
    cardWide: { gridColumn: "span 8", background: "white", border: "1px solid #e5e7eb", borderRadius: 16, padding: 16, boxShadow: "0 2px 10px rgba(0,0,0,0.04)" },
    sectionTitle: { fontSize: 16, fontWeight: 900, margin: "0 0 10px" },
    small: { color: "#6b7280", fontWeight: 700 },
    formRow: { display: "grid", gridTemplateColumns: "repeat(12, 1fr)", gap: 12 },
    field: { gridColumn: "span 4", display: "flex", flexDirection: "column", gap: 6 },
    input: { padding: "10px 12px", borderRadius: 10, border: "1px solid #e5e7eb" },
    table: { width: "100%", borderCollapse: "collapse" },
    th: { textAlign: "left", fontWeight: 900, padding: "10px 8px", borderBottom: "1px solid #e5e7eb" },
    td: { padding: "10px 8px", borderBottom: "1px solid #f1f5f9", verticalAlign: "top" },
    err: { marginTop: 12, color: "#b91c1c", fontWeight: 800 },

    overlay: { position: "fixed", inset: 0, background: "rgba(0,0,0,0.35)", display: "flex", alignItems: "center", justifyContent: "center", padding: 16, zIndex: 9999 },
    modal: { width: "100%", maxWidth: 720, background: "white", borderRadius: 18, border: "1px solid #e5e7eb", boxShadow: "0 30px 80px rgba(0,0,0,0.25)", padding: 18 },
    modalHeader: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, marginBottom: 12 },
    modalTitle: { margin: 0, fontSize: 18, fontWeight: 900 },
    modalFooter: { display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 14, flexWrap: "wrap" },
  };

  return (
    <div style={styles.page}>
      <div style={styles.headerRow}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <button style={styles.btn} onClick={() => navigate("/dashboard")}>
            ⬅ Dashboard
          </button>
          <h1 style={styles.title}>Gestion numérique — Voyages</h1>
        </div>

        <span style={styles.pill}>Mois : {selectedMonth}</span>

        <label style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span style={styles.small}>Filtrer :</span>
          <input style={styles.input} type="month" value={selectedMonth} onChange={(e) => setSelectedMonth(e.target.value)} />
        </label>

        <button style={styles.btn} onClick={fetchAll} disabled={loading}>
          Rafraîchir
        </button>

        <button style={styles.btn} onClick={exportCsv} disabled={loading || filteredTrips.length === 0}>
          Export CSV
        </button>
      </div>

      {error ? <div style={styles.err}>{error}</div> : null}

      <div style={styles.grid}>
        <div style={styles.card}>
          <div style={styles.sectionTitle}>Résumé</div>
          <div style={{ display: "grid", gap: 8 }}>
            <div><b>Voyages (mois)</b> : {summary.totalTrips}</div>
            <div><b>Complétés</b> : {summary.completedTrips}</div>
            <div><b>Bénéfice net</b> : {formatMoney(summary.totalNetProfit)}</div>
          </div>
          <div style={{ marginTop: 10, ...styles.small }}>API : {API_BASE}</div>
        </div>

        <div style={styles.card}>
          <div style={styles.sectionTitle}>Prévision (règle)</div>
          <div style={{ display: "grid", gap: 8 }}>
            <div><b>Camions</b> : {safeTrucks.length}</div>
            <div><b>Voyages prévus</b> : {summary.forecastTrips} (2 / camion)</div>
            <div><b>Bénéfice prévu</b> : {formatMoney(summary.forecastNetProfit)}</div>
          </div>
          <div style={{ marginTop: 10, ...styles.small }}>(prévision basée sur 2 voyages/mois/camion à 2 500 000)</div>
        </div>

        <div style={styles.card}>
          <div style={styles.sectionTitle}>Top camions (bénéfice)</div>
          {summary.byTruckList.length === 0 ? (
            <div style={styles.small}>Aucun voyage pour ce mois.</div>
          ) : (
            <div style={{ display: "grid", gap: 8 }}>
              {summary.byTruckList.slice(0, 5).map((x) => (
                <div key={x.key} style={{ display: "flex", justifyContent: "space-between", gap: 12 }}>
                  <span style={{ fontWeight: 800 }}>{x.key}</span>
                  <span style={{ fontWeight: 900 }}>{formatMoney(x.value)}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div style={styles.cardWide}>
          <div style={styles.sectionTitle}>Ajouter un voyage</div>

          <div style={styles.formRow}>
            <div style={styles.field}>
              <label style={styles.small}>Camion</label>
              <select style={styles.input} value={truckId} onChange={(e) => setTruckId(e.target.value)}>
                {safeTrucks.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.plateNumber} — {t.brand} {t.model}
                  </option>
                ))}
              </select>
            </div>

            <div style={styles.field}>
              <label style={styles.small}>Date</label>
              <input style={styles.input} type="date" value={tripDate} onChange={(e) => setTripDate(e.target.value)} />
            </div>

            <div style={styles.field}>
              <label style={styles.small}>Statut</label>
              <select style={styles.input} value={status} onChange={(e) => setStatus(e.target.value)}>
                <option value="Completed">Completed</option>
                <option value="Planned">Planned</option>
                <option value="Cancelled">Cancelled</option>
              </select>
            </div>

            <div style={{ ...styles.field, gridColumn: "span 8" }}>
              <label style={styles.small}>Route</label>
              <input style={styles.input} value={route} onChange={(e) => setRoute(e.target.value)} />
            </div>

            <div style={styles.field}>
              <label style={styles.small}>Bénéfice net</label>
              <input style={styles.input} type="number" value={netProfit} onChange={(e) => setNetProfit(Number(e.target.value))} />
            </div>
          </div>

          <div style={{ marginTop: 12, display: "flex", gap: 10 }}>
            <button style={styles.btnDark} onClick={createTrip} disabled={loading}>
              Ajouter
            </button>
          </div>
        </div>

        <div style={{ ...styles.cardWide, gridColumn: "span 12" }}>
          <div style={styles.sectionTitle}>Voyages du mois ({selectedMonth})</div>

          <table style={styles.table}>
            <thead>
              <tr>
                <th style={styles.th}>Date</th>
                <th style={styles.th}>Camion</th>
                <th style={styles.th}>Route</th>
                <th style={styles.th}>Bénéfice net</th>
                <th style={styles.th}>Statut</th>
                <th style={styles.th}>Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredTrips.length === 0 ? (
                <tr>
                  <td style={styles.td} colSpan={6}>
                    <span style={styles.small}>Aucun voyage trouvé pour ce mois.</span>
                  </td>
                </tr>
              ) : (
                filteredTrips.map((t) => (
                  <tr key={t.id}>
                    <td style={styles.td}>{t.tripDate ? new Date(t.tripDate).toLocaleDateString("fr-CA") : ""}</td>
                    <td style={styles.td}>
                      <div style={{ fontWeight: 900 }}>{t.truck?.plateNumber || t.truckId}</div>
                      <div style={styles.small}>{t.truck ? `${t.truck.brand} ${t.truck.model}` : ""}</div>
                    </td>
                    <td style={styles.td}>{t.route}</td>
                    <td style={styles.td}><b>{formatMoney(toNumberSafe(t.netProfit))}</b></td>
                    <td style={styles.td}>{t.status}</td>
                    <td style={styles.td}>
                      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                        <button style={styles.btnSmall} onClick={() => openEditModal(t)}>
                          ✏️ Modifier
                        </button>

                        {t.status === "Completed" && (
                          <button
                            style={styles.btnSmallDanger}
                            onClick={() => deleteTrip(t.id)}
                            title="Supprimer uniquement si Completed"
                          >
                            🗑 Supprimer
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL */}
      {isModalOpen && (
        <div style={styles.overlay} onClick={closeModal}>
          <div style={styles.modal} onClick={(e) => e.stopPropagation()}>
            <div style={styles.modalHeader}>
              <h3 style={styles.modalTitle}>Modifier le voyage</h3>
              <button style={styles.btn} onClick={closeModal}>Fermer</button>
            </div>

            <div style={styles.formRow}>
              <div style={styles.field}>
                <label style={styles.small}>Camion</label>
                <select style={styles.input} value={editTruckId} onChange={(e) => setEditTruckId(e.target.value)}>
                  {safeTrucks.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.plateNumber} — {t.brand} {t.model}
                    </option>
                  ))}
                </select>
              </div>

              <div style={styles.field}>
                <label style={styles.small}>Date</label>
                <input style={styles.input} type="date" value={editDate} onChange={(e) => setEditDate(e.target.value)} />
              </div>

              <div style={styles.field}>
                <label style={styles.small}>Statut</label>
                <select style={styles.input} value={editStatus} onChange={(e) => setEditStatus(e.target.value)}>
                  <option value="Completed">Completed</option>
                  <option value="Planned">Planned</option>
                  <option value="Cancelled">Cancelled</option>
                </select>
              </div>

              <div style={{ ...styles.field, gridColumn: "span 8" }}>
                <label style={styles.small}>Route</label>
                <input style={styles.input} value={editRoute} onChange={(e) => setEditRoute(e.target.value)} />
              </div>

              <div style={styles.field}>
                <label style={styles.small}>Bénéfice net</label>
                <input style={styles.input} type="number" value={editProfit} onChange={(e) => setEditProfit(Number(e.target.value))} />
              </div>
            </div>

            <div style={styles.modalFooter}>
              {editStatus === "Completed" && (
                <button style={styles.btnDanger} onClick={() => deleteTrip(editId)} disabled={loading}>
                  🗑 Supprimer
                </button>
              )}

              <button style={styles.btn} onClick={closeModal} disabled={loading}>
                Annuler
              </button>

              <button style={styles.btnDark} onClick={saveEdit} disabled={loading}>
                Enregistrer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
