using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using YaoTransport.Api.Data;
using YaoTransport.Api.DTOs;
using YaoTransport.Api.Entities;

namespace YaoTransport.Api.Controllers;

[ApiController]
[Route("api/employees")]
[Authorize]
public class EmployeesController : ControllerBase
{
    private readonly AppDbContext _db;

    public EmployeesController(AppDbContext db)
    {
        _db = db;
    }

    // GET: api/employees
    [HttpGet]
    public async Task<IActionResult> GetAll()
    {
        var items = await _db.Employees
            .AsNoTracking()
            .OrderBy(e => e.LastName)
            .ThenBy(e => e.FirstName)
            .ToListAsync();

        return Ok(items);
    }

    // GET: api/employees/{id}
    [HttpGet("{id:guid}")]
    public async Task<IActionResult> GetById(Guid id)
    {
        var item = await _db.Employees
            .AsNoTracking()
            .FirstOrDefaultAsync(e => e.Id == id);

        if (item == null) return NotFound();
        return Ok(item);
    }

    // POST: api/employees
    [HttpPost]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> Create([FromBody] CreateEmployeeDto dto)
    {
        if (dto == null) return BadRequest("Body manquant");

        if (string.IsNullOrWhiteSpace(dto.FirstName) ||
            string.IsNullOrWhiteSpace(dto.LastName) ||
            string.IsNullOrWhiteSpace(dto.Email))
        {
            return BadRequest("FirstName, LastName et Email sont requis");
        }

        var email = dto.Email.Trim().ToLower();

        var exists = await _db.Employees.AnyAsync(e => e.Email.ToLower() == email);
        if (exists) return BadRequest("Email déjà utilisé");

        var role = string.IsNullOrWhiteSpace(dto.Role) ? "Staff" : dto.Role.Trim();
        var status = string.IsNullOrWhiteSpace(dto.Status) ? "Active" : dto.Status.Trim();

        var employee = new Employee
        {
            Id = Guid.NewGuid(),
            FirstName = dto.FirstName.Trim(),
            LastName = dto.LastName.Trim(),
            Email = email,
            Phone = dto.Phone?.Trim() ?? string.Empty,
            Role = role,
            Status = status,
            CreatedAt = DateTime.UtcNow,
            UpdatedAt = DateTime.UtcNow
        };

        _db.Employees.Add(employee);
        await _db.SaveChangesAsync();

        return CreatedAtAction(nameof(GetById), new { id = employee.Id }, employee);
    }

    // PUT: api/employees/{id}
    [HttpPut("{id:guid}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> Update(Guid id, [FromBody] CreateEmployeeDto dto)
    {
        if (dto == null) return BadRequest("Body manquant");

        var employee = await _db.Employees.FindAsync(id);
        if (employee == null) return NotFound();

        if (string.IsNullOrWhiteSpace(dto.FirstName) ||
            string.IsNullOrWhiteSpace(dto.LastName) ||
            string.IsNullOrWhiteSpace(dto.Email))
        {
            return BadRequest("FirstName, LastName et Email sont requis");
        }

        var email = dto.Email.Trim().ToLower();

        var emailUsedByAnother = await _db.Employees
            .AnyAsync(e => e.Email.ToLower() == email && e.Id != id);

        if (emailUsedByAnother) return BadRequest("Email déjà utilisé");

        employee.FirstName = dto.FirstName.Trim();
        employee.LastName = dto.LastName.Trim();
        employee.Email = email;
        employee.Phone = dto.Phone?.Trim() ?? string.Empty;
        employee.Role = string.IsNullOrWhiteSpace(dto.Role) ? employee.Role : dto.Role.Trim();
        employee.Status = string.IsNullOrWhiteSpace(dto.Status) ? employee.Status : dto.Status.Trim();
        employee.UpdatedAt = DateTime.UtcNow;

        await _db.SaveChangesAsync();
        return NoContent();
    }

    // DELETE: api/employees/{id}
    [HttpDelete("{id:guid}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> Delete(Guid id)
    {
        var employee = await _db.Employees.FindAsync(id);
        if (employee == null) return NotFound();

        _db.Employees.Remove(employee);
        await _db.SaveChangesAsync();

        return NoContent();
    }
}
