using System.ComponentModel.DataAnnotations;

namespace YaoTransport.Api.DTOs;

public class UpdateMaintenanceRecordDto
{
    [Required]
    public Guid TruckId { get; set; }

    public DateTime? Date { get; set; }

    [Required, StringLength(50)]
    public string Type { get; set; } = string.Empty;

    [Range(0, 999999999)]
    public decimal Cost { get; set; }

    [Required, StringLength(200)]
    public string Reason { get; set; } = string.Empty;

    public DateTime? NextMaintenanceDate { get; set; }
    public int? OdometerKm { get; set; }
    public string? Notes { get; set; }
}
