using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using YaoTransport.Api.Data;
using YaoTransport.Api.DTOs;
using YaoTransport.Api.Entities;

namespace YaoTransport.Api.Controllers;

[ApiController]
[Route("api/maintenancerecords")]
[Authorize]
public class MaintenanceRecordsController : ControllerBase
{
    private readonly AppDbContext _db;

    public MaintenanceRecordsController(AppDbContext db)
    {
        _db = db;
    }

    // GET api/maintenancerecords?truckId=&page=&pageSize=
    [HttpGet]
    public async Task<IActionResult> GetAll(
        [FromQuery] Guid? truckId,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 20)
    {
        if (page <= 0) page = 1;
        if (pageSize <= 0) pageSize = 20;
        if (pageSize > 100) pageSize = 100;

        var query = _db.MaintenanceRecords
            .AsNoTracking()
            .AsQueryable();

        if (truckId.HasValue)
            query = query.Where(m => m.TruckId == truckId.Value);

        var total = await query.CountAsync();

        var items = await query
            .OrderByDescending(m => m.Date)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(m => new MaintenanceRecordDto
            {
                Id = m.Id,
                TruckId = m.TruckId,
                Date = m.Date,
                Type = m.Type,
                Cost = m.Cost,
                Reason = m.Reason,
                NextMaintenanceDate = m.NextMaintenanceDate,
                OdometerKm = m.OdometerKm,
                Notes = m.Notes
            })
            .ToListAsync();

        return Ok(new { page, pageSize, total, items });
    }

    // GET api/maintenancerecords/{id}
    [HttpGet("{id:guid}")]
    public async Task<IActionResult> GetById(Guid id)
    {
        var m = await _db.MaintenanceRecords
            .AsNoTracking()
            .FirstOrDefaultAsync(x => x.Id == id);

        if (m == null)
            return NotFound(new { message = "MaintenanceRecord not found" });

        var dto = new MaintenanceRecordDto
        {
            Id = m.Id,
            TruckId = m.TruckId,
            Date = m.Date,
            Type = m.Type,
            Cost = m.Cost,
            Reason = m.Reason,
            NextMaintenanceDate = m.NextMaintenanceDate,
            OdometerKm = m.OdometerKm,
            Notes = m.Notes
        };

        return Ok(dto);
    }

    // POST api/maintenancerecords
    [HttpPost]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> Create([FromBody] CreateMaintenanceRecordDto dto)
    {
        // Vérifier camion
        var truck = await _db.Trucks.FirstOrDefaultAsync(t => t.Id == dto.TruckId);
        if (truck == null)
            return BadRequest(new { message = "TruckId invalid (truck not found)" });

        var record = new MaintenanceRecord
        {
            Id = Guid.NewGuid(),
            TruckId = dto.TruckId,
            Date = dto.Date ?? DateTime.UtcNow,
            Type = dto.Type.Trim(),
            Cost = dto.Cost,
            Reason = dto.Reason.Trim(),
            NextMaintenanceDate = dto.NextMaintenanceDate,
            OdometerKm = dto.OdometerKm,
            Notes = dto.Notes
        };

        _db.MaintenanceRecords.Add(record);

        // utile pour le suivi
        truck.UpdatedAt = DateTime.UtcNow;

        await _db.SaveChangesAsync();

        return CreatedAtAction(nameof(GetById), new { id = record.Id }, new { record.Id });
    }

    // PUT api/maintenancerecords/{id}
    [HttpPut("{id:guid}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> Update(Guid id, [FromBody] UpdateMaintenanceRecordDto dto)
    {
        var existing = await _db.MaintenanceRecords.FirstOrDefaultAsync(m => m.Id == id);
        if (existing == null)
            return NotFound(new { message = "MaintenanceRecord not found" });

        var truck = await _db.Trucks.FirstOrDefaultAsync(t => t.Id == dto.TruckId);
        if (truck == null)
            return BadRequest(new { message = "TruckId invalid (truck not found)" });

        existing.TruckId = dto.TruckId;
        existing.Date = dto.Date ?? existing.Date;
        existing.Type = dto.Type.Trim();
        existing.Cost = dto.Cost;
        existing.Reason = dto.Reason.Trim();
        existing.NextMaintenanceDate = dto.NextMaintenanceDate;
        existing.OdometerKm = dto.OdometerKm;
        existing.Notes = dto.Notes;

        truck.UpdatedAt = DateTime.UtcNow;

        await _db.SaveChangesAsync();
        return NoContent();
    }

    // DELETE api/maintenancerecords/{id}
    [HttpDelete("{id:guid}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> Delete(Guid id)
    {
        var existing = await _db.MaintenanceRecords.FindAsync(id);
        if (existing == null)
            return NotFound(new { message = "MaintenanceRecord not found" });

        _db.MaintenanceRecords.Remove(existing);
        await _db.SaveChangesAsync();

        return NoContent();
    }
}
