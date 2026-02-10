namespace YaoTransport.Api.Entities;

public class MaintenanceRecord
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid TruckId { get; set; }
    public Truck? Truck { get; set; }

    public DateTime Date { get; set; }
    public string Type { get; set; } = string.Empty;
    public decimal Cost { get; set; }
    public string Reason { get; set; } = string.Empty;
    public DateTime? NextMaintenanceDate { get; set; }

    public int? OdometerKm { get; set; }
    public string? Notes { get; set; }
}
