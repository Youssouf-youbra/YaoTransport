namespace YaoTransport.Api.Entities;

public class Driver
{
    public Guid Id { get; set; } = Guid.NewGuid();

    public string FirstName { get; set; } = string.Empty;
    public string LastName { get; set; } = string.Empty;

    public string Phone { get; set; } = string.Empty;

    // numéro permis (unique)
    public string LicenseNumber { get; set; } = string.Empty;

    public string Status { get; set; } = "Active"; // Active | Inactive

    // (optionnel) chauffeur assigné à un camion
    public Guid? TruckId { get; set; }
    public Truck? Truck { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}
