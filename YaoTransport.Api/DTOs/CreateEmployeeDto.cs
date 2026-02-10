namespace YaoTransport.Api.DTOs;

public class CreateEmployeeDto
{
    public string FirstName { get; set; } = string.Empty;
    public string LastName { get; set; } = string.Empty;

    public string Email { get; set; } = string.Empty;
    public string? Phone { get; set; }

    // Staff | Manager | Admin
    public string Role { get; set; } = "Staff";

    // Active | Inactive
    public string Status { get; set; } = "Active";
}
