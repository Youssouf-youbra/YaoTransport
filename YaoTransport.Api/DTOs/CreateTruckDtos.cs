using System.ComponentModel.DataAnnotations;

namespace YaoTransport.Api.DTOs;

public class CreateTruckDto
{
    [Required, StringLength(30)]
    public string PlateNumber { get; set; } = string.Empty;

    [Required, StringLength(60)]
    public string Brand { get; set; } = string.Empty;

    [Required, StringLength(60)]
    public string Model { get; set; } = string.Empty;

    [Range(1950, 2100)]
    public int? Year { get; set; }

    [Range(0.1, 200)]
    public decimal? CapacityTons { get; set; }

    // Active | Maintenance | OutOfService
    [Required, RegularExpression("^(Active|Maintenance|OutOfService)$",
        ErrorMessage = "Status must be Active, Maintenance or OutOfService")]
    public string Status { get; set; } = "Active";
}
