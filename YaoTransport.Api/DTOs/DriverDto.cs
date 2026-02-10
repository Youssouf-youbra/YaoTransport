namespace YaoTransport.Api.DTOs;

public class DriverDto
{
    public Guid Id { get; set; }

    public string FirstName { get; set; } = "";
    public string LastName { get; set; } = "";
    public string Phone { get; set; } = "";
    public string LicenseNumber { get; set; } = "";
    public string Status { get; set; } = "";

    public Guid? TruckId { get; set; }
    public string? TruckPlateNumber { get; set; }

    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
}
