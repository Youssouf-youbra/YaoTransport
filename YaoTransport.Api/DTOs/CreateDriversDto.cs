using System.ComponentModel.DataAnnotations;

namespace YaoTransport.Api.DTOs;

public class CreateDriverDto
{
    [Required, StringLength(80)]
    public string FirstName { get; set; } = string.Empty;

    [Required, StringLength(80)]
    public string LastName { get; set; } = string.Empty;

    [Required, StringLength(30)]
    public string Phone { get; set; } = string.Empty;

    [Required, StringLength(50)]
    public string LicenseNumber { get; set; } = string.Empty;

    // Active | Inactive
    [Required, RegularExpression("^(Active|Inactive)$", ErrorMessage = "Status must be Active or Inactive")]
    public string Status { get; set; } = "Active";

    // null si aucun camion assigné
    public Guid? TruckId { get; set; }
}
