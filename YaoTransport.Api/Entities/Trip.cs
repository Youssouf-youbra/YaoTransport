using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace YaoTransport.Api.Entities;

public class Trip
{
    [Key]
    public Guid Id { get; set; } = Guid.NewGuid();

    // FK vers Truck
    [Required]
    public Guid TruckId { get; set; }

    // Navigation (optionnel mais pratique)
    public Truck? Truck { get; set; }

    // Info métier
    [Required, MaxLength(120)]
    public string Route { get; set; } = string.Empty; // Ex: "Douala → N'Djamena"

    // Date du voyage (sert pour filtrer par mois)
    public DateTime TripDate { get; set; } = DateTime.UtcNow;

    // Bénéfice net (modifiable, comme tu veux)
    [Column(TypeName = "numeric(18,2)")]
    public decimal NetProfit { get; set; } = 2500000m;

    // Planned | Completed | Cancelled
    [Required, MaxLength(30)]
    public string Status { get; set; } = "Completed";

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}
