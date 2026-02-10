namespace YaoTransport.Api.Entities;

public class Truck
{
    public Guid Id { get; set; } = Guid.NewGuid();

    public string PlateNumber { get; set; } = string.Empty;
    public string Brand { get; set; } = string.Empty;
    public string Model { get; set; } = string.Empty;

    public int? Year { get; set; }
    public decimal? CapacityTons { get; set; }

    public string Status { get; set; } = "Active"; 
    // Active | Maintenance | OutOfService

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    public ICollection<MaintenanceRecord> MaintenanceRecords { get; set; } = new List<MaintenanceRecord>();
}
