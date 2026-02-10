namespace YaoTransport.Api.DTOs;

public class TruckDto
{
    public Guid Id { get; set; }

    public string PlateNumber { get; set; } = string.Empty;
    public string Brand { get; set; } = string.Empty;
    public string Model { get; set; } = string.Empty;

    public int? Year { get; set; }
    public decimal? CapacityTons { get; set; }

    // Active | Maintenance | OutOfService
    public string Status { get; set; } = string.Empty;

    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }

    // Bonus utile pour le dashboard
    public int MaintenancesCount { get; set; }
}
