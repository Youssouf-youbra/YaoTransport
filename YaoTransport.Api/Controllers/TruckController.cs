using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using YaoTransport.Api.Data;
using YaoTransport.Api.DTOs;
using YaoTransport.Api.Entities;

namespace YaoTransport.Api.Controllers;

[ApiController]
[Route("api/trucks")]
[Authorize]
public class TrucksController : ControllerBase
{
    private readonly AppDbContext _db;

    public TrucksController(AppDbContext db)
    {
        _db = db;
    }

    private static TruckDto ToDto(Truck t) => new()
    {
        Id = t.Id,
        PlateNumber = t.PlateNumber,
        Brand = t.Brand,
        Model = t.Model,
        Year = t.Year,
        CapacityTons = t.CapacityTons,
        Status = t.Status,
        CreatedAt = t.CreatedAt,
        UpdatedAt = t.UpdatedAt,
        MaintenancesCount = t.MaintenanceRecords?.Count ?? 0
    };

    // GET api/trucks?search=&page=1&pageSize=20
    [HttpGet]
    public async Task<ActionResult<object>> GetAll(
        [FromQuery] string? search,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 20)
    {
        if (page <= 0) page = 1;
        if (pageSize <= 0) pageSize = 20;
        if (pageSize > 100) pageSize = 100;

        var query = _db.Trucks
            .Include(t => t.MaintenanceRecords)
            .AsNoTracking()
            .AsQueryable();

        if (!string.IsNullOrWhiteSpace(search))
        {
            search = search.Trim().ToLower();
            query = query.Where(t =>
                t.PlateNumber.ToLower().Contains(search) ||
                t.Brand.ToLower().Contains(search) ||
                t.Model.ToLower().Contains(search) ||
                t.Status.ToLower().Contains(search)
            );
        }

        var total = await query.CountAsync();

        var items = await query
            .OrderBy(t => t.PlateNumber)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(t => ToDto(t))
            .ToListAsync();

        return Ok(new { page, pageSize, total, items });
    }

    // GET api/trucks/{id}
    [HttpGet("{id:guid}")]
    public async Task<ActionResult<TruckDto>> GetById(Guid id)
    {
        var truck = await _db.Trucks
            .Include(t => t.MaintenanceRecords)
            .AsNoTracking()
            .FirstOrDefaultAsync(t => t.Id == id);

        if (truck == null)
            return NotFound(new { message = "Truck not found" });

        return Ok(ToDto(truck));
    }

    // POST api/trucks
    [HttpPost]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<TruckDto>> Create([FromBody] CreateTruckDto dto)
    {
        var plate = dto.PlateNumber.Trim();

        var plateExists = await _db.Trucks.AnyAsync(t => t.PlateNumber == plate);
        if (plateExists)
            return BadRequest(new { message = "PlateNumber already used" });

        var now = DateTime.UtcNow;

        var truck = new Truck
        {
            Id = Guid.NewGuid(),
            PlateNumber = plate,
            Brand = dto.Brand.Trim(),
            Model = dto.Model.Trim(),
            Year = dto.Year,
            CapacityTons = dto.CapacityTons,
            Status = dto.Status.Trim(),
            CreatedAt = now,
            UpdatedAt = now
        };

        _db.Trucks.Add(truck);
        await _db.SaveChangesAsync();

        // Reload with maintenances
        var created = await _db.Trucks
            .Include(t => t.MaintenanceRecords)
            .AsNoTracking()
            .FirstAsync(t => t.Id == truck.Id);

        return CreatedAtAction(nameof(GetById), new { id = truck.Id }, ToDto(created));
    }

    // PUT api/trucks/{id}
    [HttpPut("{id:guid}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> Update(Guid id, [FromBody] UpdateTruckDto dto)
    {
        var truck = await _db.Trucks.FirstOrDefaultAsync(t => t.Id == id);
        if (truck == null)
            return NotFound(new { message = "Truck not found" });

        var plate = dto.PlateNumber.Trim();

        var plateUsed = await _db.Trucks.AnyAsync(t => t.PlateNumber == plate && t.Id != id);
        if (plateUsed)
            return BadRequest(new { message = "PlateNumber already used" });

        truck.PlateNumber = plate;
        truck.Brand = dto.Brand.Trim();
        truck.Model = dto.Model.Trim();
        truck.Year = dto.Year;
        truck.CapacityTons = dto.CapacityTons;
        truck.Status = dto.Status.Trim();
        truck.UpdatedAt = DateTime.UtcNow;

        await _db.SaveChangesAsync();
        return NoContent();
    }

    // DELETE api/trucks/{id}
    [HttpDelete("{id:guid}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> Delete(Guid id)
    {
        var truck = await _db.Trucks.FindAsync(id);
        if (truck == null)
            return NotFound(new { message = "Truck not found" });

        _db.Trucks.Remove(truck);
        await _db.SaveChangesAsync();
        return NoContent();
    }

    // GET api/trucks/{id}/maintenances
    [HttpGet("{id:guid}/maintenances")]
    public async Task<IActionResult> GetMaintenances(Guid id)
    {
        var exists = await _db.Trucks.AnyAsync(t => t.Id == id);
        if (!exists)
            return NotFound(new { message = "Truck not found" });

        var items = await _db.MaintenanceRecords
            .AsNoTracking()
            .Where(m => m.TruckId == id)
            .OrderByDescending(m => m.Date)
            .Select(m => new
            {
                m.Id,
                m.TruckId,
                m.Date,
                m.Type,
                m.Cost,
                m.Reason,
                m.NextMaintenanceDate,
                m.OdometerKm,
                m.Notes
            })
            .ToListAsync();

        return Ok(items);
    }

    // ✅ Bonus utile business: stats maintenance
    // GET api/trucks/{id}/stats
    [HttpGet("{id:guid}/stats")]
    public async Task<IActionResult> GetStats(Guid id)
    {
        var exists = await _db.Trucks.AnyAsync(t => t.Id == id);
        if (!exists)
            return NotFound(new { message = "Truck not found" });

        var totalMaintenances = await _db.MaintenanceRecords.CountAsync(m => m.TruckId == id);
        var totalCost = await _db.MaintenanceRecords
            .Where(m => m.TruckId == id)
            .SumAsync(m => (decimal?)m.Cost) ?? 0m;

        return Ok(new
        {
            truckId = id,
            maintenancesCount = totalMaintenances,
            totalMaintenanceCost = totalCost
        });
    }
}
