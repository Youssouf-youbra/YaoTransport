import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

const DG_NAME = "YOUSSOUF BRAHIM DJIBRINE";
const API_BASE = import.meta.env.VITE_API_URL ?? "http://localhost:5220";

type Paged<T> = {
  page: number;
  pageSize: number;
  total: number;
  items: T[];
};

type Truck = {
  id: string;
  status: string; // Active | Maintenance | OutOfService
};

type Driver = {
  id: string;
  status: string; // Active | Inactive
};

type Employee = {
  id: string;
  status: string; // Active | Inactive
};

type MaintenanceRecord = {
  id: string;
  truckId: string;
};

type Trip = {
  id: string;
  truckId: string;
  route: string;
  tripDate: string; // ISO
  netProfit: number;
  status: string; // Completed | Planned | Cancelled
};

function formatMoney(n: number) {
  try {
    return new Intl.NumberFormat("fr-CA").format(n);
  } catch {
    return String(n);
  }
}

export default function Dashboard() {
  const navigate = useNavigate();

  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const [trucks, setTrucks] = useState<Truck[]>([]);
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [maintenances, setMaintenances] = useState<MaintenanceRecord[]>([]);
  const [trips, setTrips] = useState<Trip[]>([]);

  function logout() {
    localStorage.removeItem("token");
    navigate("/");
  }

  function getToken() {
    return localStorage.getItem("token") || "";
  }

  async function fetchJson<T>(path: string): Promise<T> {
    const res = await fetch(`${API_BASE}${path}`, {
      headers: { Authorization: `Bearer ${getToken()}` },
    });

    const data = await res.json().catch(() => null);
    if (!res.ok) {
      throw new Error(data?.message || "Erreur API");
    }
    return data as T;
  }

  async function loadStats() {
    setLoading(true);
    setError(null);

    try {
      // Trucks + Drivers sont paginés (items)
      const trucksRes = await fetchJson<Paged<Truck>>(`/api/trucks?page=1&pageSize=200`);
      const driversRes = await fetchJson<Paged<Driver>>(`/api/drivers?page=1&pageSize=200`);

      // Employees : selon ton backend => soit paginé, soit tableau
      const empRaw = await fetchJson<any>(`/api/employees?page=1&pageSize=200`);
      const employeesList: Employee[] = Array.isArray(empRaw) ? empRaw : empRaw?.items ?? [];

      // Maintenances : selon ton backend => soit paginé, soit tableau
      const maintRaw = await fetchJson<any>(`/api/maintenancerecords?truckId=&page=1&pageSize=200`);
      const maintList: MaintenanceRecord[] = Array.isArray(maintRaw) ? maintRaw : maintRaw?.items ?? [];

      // Trips : tableau (non paginé)
      const tripsRaw = await fetchJson<any>(`/api/trips`);
      const tripsList: Trip[] = Array.isArray(tripsRaw) ? tripsRaw : tripsRaw?.items ?? [];

      setTrucks(trucksRes.items ?? []);
      setDrivers(driversRes.items ?? []);
      setEmployees(employeesList);
      setMaintenances(maintList);
      setTrips(tripsList);
    } catch (e: any) {
      setError(e?.message || "Impossible de charger les statistiques");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadStats();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const stats = useMemo(() => {
    const trucksTotal = trucks.length;
    const trucksActive = trucks.filter((t) => t.status === "Active").length;
    const trucksMaintenance = trucks.filter((t) => t.status === "Maintenance").length;
    const trucksOut = trucks.filter((t) => t.status === "OutOfService").length;

    const driversTotal = drivers.length;
    const driversActive = drivers.filter((d) => d.status === "Active").length;

    const employeesTotal = employees.length;
    const employeesActive = employees.filter((e) => e.status === "Active").length;

    const maintTotal = maintenances.length;

    // Global Trips (tous les voyages)
    const tripsTotal = trips.length;
    const tripsCompleted = trips.filter((t) => t.status === "Completed").length;
    const tripsNetProfit = trips.reduce((acc, t) => acc + (Number(t.netProfit) || 0), 0);

    return {
      trucksTotal,
      trucksActive,
      trucksMaintenance,
      trucksOut,
      driversTotal,
      driversActive,
      employeesTotal,
      employeesActive,
      maintTotal,
      tripsTotal,
      tripsCompleted,
      tripsNetProfit,
    };
  }, [trucks, drivers, employees, maintenances, trips]);

  const cardStyle: React.CSSProperties = {
    background: "white",
    borderRadius: 16,
    padding: 24,
    border: "1px solid #e5e7eb",
    cursor: "pointer",
    fontWeight: 800,
    fontSize: 18,
    textAlign: "center",
    boxShadow: "0 2px 10px rgba(0,0,0,0.04)",
  };

  const statPill: React.CSSProperties = {
    display: "inline-flex",
    alignItems: "center",
    gap: 8,
    padding: "8px 12px",
    borderRadius: 999,
    border: "1px solid #e5e7eb",
    background: "#f9fafb",
    fontWeight: 800,
    color: "#111827",
    fontSize: 12,
    whiteSpace: "nowrap",
  };

  return (
    <div style={{ display: "flex", minHeight: "100vh", background: "#f6f7fb" }}>
      {/* LEFT / MAIN */}
      <div style={{ flex: 1, padding: 40, boxSizing: "border-box" }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: 18,
            gap: 12,
            flexWrap: "wrap",
          }}
        >
          <h1 style={{ margin: 0, fontSize: 46, fontWeight: 900, color: "#1f2937" }}>
            Tableau de bord — YaoTransport
          </h1>

          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <button
              onClick={loadStats}
              style={{
                padding: "10px 14px",
                borderRadius: 12,
                border: "1px solid #e5e7eb",
                background: "white",
                cursor: "pointer",
                fontWeight: 800,
              }}
            >
              {loading ? "Chargement..." : "Rafraîchir"}
            </button>

            <button
              onClick={logout}
              style={{
                padding: "10px 14px",
                borderRadius: 12,
                border: "1px solid #e5e7eb",
                background: "white",
                cursor: "pointer",
                fontWeight: 800,
              }}
            >
              Déconnexion
            </button>
          </div>
        </div>

        {error && (
          <div
            style={{
              background: "#fff2f2",
              border: "1px solid #ffd1d1",
              color: "#9b1c1c",
              padding: "10px 12px",
              borderRadius: 12,
              marginBottom: 14,
              fontWeight: 800,
            }}
          >
            {error}
          </div>
        )}

        {/* STATS */}
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 18 }}>
          <span style={statPill}>🚚 Camions: {stats.trucksTotal}</span>
          <span style={statPill}>✅ Actifs: {stats.trucksActive}</span>
          <span style={statPill}>🛠️ Maintenance: {stats.trucksMaintenance}</span>
          <span style={statPill}>⛔ OutOfService: {stats.trucksOut}</span>

          <span style={statPill}>👷 Chauffeurs: {stats.driversTotal}</span>
          <span style={statPill}>✅ Actifs: {stats.driversActive}</span>

          <span style={statPill}>🧑‍💼 Employés: {stats.employeesTotal}</span>
          <span style={statPill}>✅ Actifs: {stats.employeesActive}</span>

          <span style={statPill}>🧾 Maintenances: {stats.maintTotal}</span>

          {/* NOUVEAU : gestion numérique (global) */}
          <span style={statPill}>🧮 Voyages (global): {stats.tripsTotal}</span>
          <span style={statPill}>✅ Complétés: {stats.tripsCompleted}</span>
          <span style={statPill}>💰 Bénéfice net (global): {formatMoney(stats.tripsNetProfit)}</span>
        </div>

        {/* MODULES */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
            gap: 18,
            maxWidth: 820,
          }}
        >
          <div style={cardStyle} onClick={() => navigate("/trucks")}>
            🚚 Camions
            <div style={{ marginTop: 8, fontSize: 13, fontWeight: 700, color: "#6b7280" }}>
              Total: {stats.trucksTotal} • Actifs: {stats.trucksActive}
            </div>
          </div>

          <div style={cardStyle} onClick={() => navigate("/drivers")}>
            👷 Chauffeurs
            <div style={{ marginTop: 8, fontSize: 13, fontWeight: 700, color: "#6b7280" }}>
              Total: {stats.driversTotal} • Actifs: {stats.driversActive}
            </div>
          </div>

          <div style={cardStyle} onClick={() => navigate("/employees")}>
            🧑‍💼 Employés
            <div style={{ marginTop: 8, fontSize: 13, fontWeight: 700, color: "#6b7280" }}>
              Total: {stats.employeesTotal} • Actifs: {stats.employeesActive}
            </div>
          </div>

          {/* NOUVEAU : Voyages */}
          <div style={cardStyle} onClick={() => navigate("/trips")}>
            🧮 Voyages (Gestion numérique)
            <div style={{ marginTop: 8, fontSize: 13, fontWeight: 700, color: "#6b7280" }}>
              Total: {stats.tripsTotal} • Bénéfice: {formatMoney(stats.tripsNetProfit)}
            </div>
          </div>
        </div>

        <div style={{ marginTop: 18, color: "#6b7280", fontWeight: 700, fontSize: 13 }}>
          API : <b>{API_BASE}</b>
        </div>
      </div>

      {/* RIGHT / DG */}
      <aside
        style={{
          width: 420,
          position: "sticky",
          top: 0,
          alignSelf: "flex-start",
          height: "100vh",
          boxSizing: "border-box",
          padding: 24,
          borderLeft: "1px solid #e5e7eb",
          background:
            "linear-gradient(180deg, rgba(17,24,39,0.04) 0%, rgba(17,24,39,0.00) 45%, rgba(17,24,39,0.04) 100%)",
        }}
      >
        <div
          style={{
            height: "100%",
            background: "white",
            border: "1px solid #e5e7eb",
            borderRadius: 22,
            padding: 20,
            boxShadow: "0 10px 30px rgba(0,0,0,0.06)",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: 14,
          }}
        >
          <div
            style={{
              width: 320,
              height: 380,
              borderRadius: 22,
              overflow: "hidden",
              border: "1px solid #e5e7eb",
              boxShadow: "0 20px 40px rgba(0,0,0,0.12)",
              background: "#f3f4f6",
            }}
          >
            <img
              src="/dg.jpeg"
              alt="Directeur général"
              style={{
                width: "100%",
                height: "100%",
                objectFit: "cover",
                display: "block",
              }}
            />
          </div>

          <div style={{ textAlign: "center" }}>
            <div style={{ fontSize: 18, fontWeight: 900, color: "#111827" }}>{DG_NAME}</div>

            <div style={{ marginTop: 6, color: "#6b7280", fontWeight: 800 }}>
              Directeur général de l’entreprise
            </div>

            <div style={{ marginTop: 6, color: "#6b7280", fontWeight: 700 }}>
              Yao Transport SARL
            </div>
          </div>

          <div
            style={{
              marginTop: 8,
              padding: 14,
              borderRadius: 16,
              border: "1px solid #e5e7eb",
              background: "#f9fafb",
              width: "100%",
              maxWidth: 340,
              textAlign: "left",
            }}
          >
            <div style={{ fontWeight: 900, color: "#111827", marginBottom: 6 }}>Mot du Directeur</div>
            <div style={{ color: "#374151", fontWeight: 600, lineHeight: 1.4 }}>
              « La rigueur, la sécurité et la performance guident notre travail au quotidien. »
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
}
