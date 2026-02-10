using System.ComponentModel.DataAnnotations;

namespace YaoTransport.Api.DTOs;

public class UpdateDriverDto
{
    [Required, StringLength(80)]
    public string FirstName { get; set; } = string.Empty;

    [Required, StringLength(80)]
    public string LastName { get; set; } = string.Empty;

    [Required, StringLength(30)]
    public string Phone { get; set; } = string.Empty;

    [Required, StringLength(50)]
    public string LicenseNumber { get; set; } = string.Empty;

    [Required, RegularExpression("^(Active|Inactive)$")]
    public string Status { get; set; } = "Active";

    public Guid? TruckId { get; set; }
}
