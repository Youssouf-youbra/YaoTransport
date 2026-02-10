using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using YaoTransport.Api.Data;
using YaoTransport.Api.DTOs;
using YaoTransport.Api.Entities;

namespace YaoTransport.Api.Controllers;

[ApiController]
[Route("api/drivers")]
[Authorize]
public class DriversController : ControllerBase
{
    private readonly AppDbContext _db;

    public DriversController(AppDbContext db)
    {
        _db = db;
    }

    private static DriverDto ToDto(Driver d) => new()
    {
        Id = d.Id,
        FirstName = d.FirstName,
        LastName = d.LastName,
        Phone = d.Phone,
        LicenseNumber = d.LicenseNumber,
        Status = d.Status,
        TruckId = d.TruckId,
        TruckPlateNumber = d.Truck?.PlateNumber,
        CreatedAt = d.CreatedAt,
        UpdatedAt = d.UpdatedAt
    };

    // GET api/drivers?search=&page=1&pageSize=20
    [HttpGet]
    public async Task<ActionResult<object>> GetAll(
        [FromQuery] string? search,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 20)
    {
        if (page <= 0) page = 1;
        if (pageSize <= 0) pageSize = 20;
        if (pageSize > 100) pageSize = 100;

        var query = _db.Drivers
            .Include(d => d.Truck)
            .AsNoTracking()
            .AsQueryable();

        if (!string.IsNullOrWhiteSpace(search))
        {
            search = search.Trim().ToLower();

            query = query.Where(d =>
                d.FirstName.ToLower().Contains(search) ||
                d.LastName.ToLower().Contains(search) ||
                d.Phone.ToLower().Contains(search) ||
                d.LicenseNumber.ToLower().Contains(search) ||
                (d.Truck != null && d.Truck.PlateNumber.ToLower().Contains(search))
            );
        }

        var total = await query.CountAsync();

        var items = await query
            .OrderBy(d => d.LastName)
            .ThenBy(d => d.FirstName)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(d => ToDto(d))
            .ToListAsync();

        return Ok(new { page, pageSize, total, items });
    }

    // GET api/drivers/{id}
    [HttpGet("{id:guid}")]
    public async Task<ActionResult<DriverDto>> GetById(Guid id)
    {
        var driver = await _db.Drivers
            .Include(d => d.Truck)
            .AsNoTracking()
            .FirstOrDefaultAsync(d => d.Id == id);

        if (driver == null)
            return NotFound(new { message = "Driver not found" });

        return Ok(ToDto(driver));
    }

    // POST api/drivers
    [HttpPost]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<DriverDto>> Create([FromBody] CreateDriverDto dto)
    {
        // License unique
        var licenseExists = await _db.Drivers.AnyAsync(d => d.LicenseNumber == dto.LicenseNumber);
        if (licenseExists)
            return BadRequest(new { message = "LicenseNumber already used" });

        // ✅ Règles métier si TruckId fourni
        if (dto.TruckId.HasValue)
        {
            var truck = await _db.Trucks
                .AsNoTracking()
                .FirstOrDefaultAsync(t => t.Id == dto.TruckId.Value);

            if (truck == null)
                return BadRequest(new { message = "TruckId invalid" });

            // 1) pas d’assignation si camion indisponible
            if (truck.Status == "Inactive" || truck.Status == "OutOfService")
                return BadRequest(new { message = "Cannot assign driver to an inactive/out-of-service truck" });

            // 2) pas 2 chauffeurs Active sur le même camion
            if (dto.Status == "Active")
            {
                var alreadyHasActiveDriver = await _db.Drivers
                    .AnyAsync(d => d.TruckId == truck.Id && d.Status == "Active");

                if (alreadyHasActiveDriver)
                    return BadRequest(new { message = "This truck already has an active driver" });
            }
        }

        var now = DateTime.UtcNow;

        var driver = new Driver
        {
            FirstName = dto.FirstName.Trim(),
            LastName = dto.LastName.Trim(),
            Phone = dto.Phone.Trim(),
            LicenseNumber = dto.LicenseNumber.Trim(),
            Status = dto.Status.Trim(),
            TruckId = dto.TruckId,
            CreatedAt = now,
            UpdatedAt = now
        };

        _db.Drivers.Add(driver);
        await _db.SaveChangesAsync();

        var created = await _db.Drivers
            .Include(d => d.Truck)
            .AsNoTracking()
            .FirstAsync(d => d.Id == driver.Id);

        return CreatedAtAction(nameof(GetById), new { id = driver.Id }, ToDto(created));
    }

    // PUT api/drivers/{id}
    [HttpPut("{id:guid}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> Update(Guid id, [FromBody] UpdateDriverDto dto)
    {
        var driver = await _db.Drivers.FirstOrDefaultAsync(d => d.Id == id);
        if (driver == null)
            return NotFound(new { message = "Driver not found" });

        // License unique (sauf lui)
        var licenseUsed = await _db.Drivers
            .AnyAsync(d => d.LicenseNumber == dto.LicenseNumber && d.Id != id);

        if (licenseUsed)
            return BadRequest(new { message = "LicenseNumber already used" });

        // ✅ Règles métier si TruckId fourni
        if (dto.TruckId.HasValue)
        {
            var truck = await _db.Trucks
                .AsNoTracking()
                .FirstOrDefaultAsync(t => t.Id == dto.TruckId.Value);

            if (truck == null)
                return BadRequest(new { message = "TruckId invalid" });

            if (truck.Status == "Inactive" || truck.Status == "OutOfService")
                return BadRequest(new { message = "Cannot assign driver to an inactive/out-of-service truck" });

            if (dto.Status == "Active")
            {
                var alreadyHasActiveDriver = await _db.Drivers
                    .AnyAsync(d => d.TruckId == truck.Id && d.Status == "Active" && d.Id != id);

                if (alreadyHasActiveDriver)
                    return BadRequest(new { message = "This truck already has an active driver" });
            }
        }

        driver.FirstName = dto.FirstName.Trim();
        driver.LastName = dto.LastName.Trim();
        driver.Phone = dto.Phone.Trim();
        driver.LicenseNumber = dto.LicenseNumber.Trim();
        driver.Status = dto.Status.Trim();
        driver.TruckId = dto.TruckId;
        driver.UpdatedAt = DateTime.UtcNow;

        await _db.SaveChangesAsync();
        return NoContent();
    }

    // DELETE api/drivers/{id}
    [HttpDelete("{id:guid}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> Delete(Guid id)
    {
        var driver = await _db.Drivers.FindAsync(id);
        if (driver == null)
            return NotFound(new { message = "Driver not found" });

        _db.Drivers.Remove(driver);
        await _db.SaveChangesAsync();
        return NoContent();
    }
}
