namespace YaoTransport.Api.Entities;

public class Employee
{
    public Guid Id { get; set; } = Guid.NewGuid();

    public string FirstName { get; set; } = string.Empty;
    public string LastName { get; set; } = string.Empty;

    public string Email { get; set; } = string.Empty; // unique
    public string Phone { get; set; } = string.Empty;

    public string Role { get; set; } = "Staff"; // Staff | Manager | Admin (métier, pas Identity)
    public string Status { get; set; } = "Active"; // Active | Inactive

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}
