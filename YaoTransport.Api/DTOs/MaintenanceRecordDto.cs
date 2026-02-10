namespace YaoTransport.Api.DTOs;

public class MaintenanceRecordDto
{
    public Guid Id { get; set; }
    public Guid TruckId { get; set; }

    public DateTime Date { get; set; }
    public string Type { get; set; } = string.Empty;

    public decimal Cost { get; set; }
    public string Reason { get; set; } = string.Empty;

    public DateTime? NextMaintenanceDate { get; set; }
    public int? OdometerKm { get; set; }
    public string? Notes { get; set; }
}
