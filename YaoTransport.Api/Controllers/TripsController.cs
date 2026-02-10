using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using YaoTransport.Api.Data;
using YaoTransport.Api.Entities;

namespace YaoTransport.Api.Controllers;

[ApiController]
[Route("api/trips")]
[Authorize]
public class TripsController : ControllerBase
{
    private readonly AppDbContext _db;

    public TripsController(AppDbContext db)
    {
        _db = db;
    }

    // ✅ test rapide
    [HttpGet("ping")]
    [AllowAnonymous]
    public IActionResult Ping() => Ok("Trips OK");

    // GET: api/trips
    [HttpGet]
    public async Task<IActionResult> GetAll()
    {
        var trips = await _db.Trips
            .Include(t => t.Truck)
            .OrderByDescending(t => t.TripDate)
            .ToListAsync();

        return Ok(trips);
    }

    // GET: api/trips/{id}
    [HttpGet("{id:guid}")]
    public async Task<IActionResult> GetById(Guid id)
    {
        var trip = await _db.Trips
            .Include(t => t.Truck)
            .FirstOrDefaultAsync(t => t.Id == id);

        if (trip == null) return NotFound();
        return Ok(trip);
    }

    // POST: api/trips
    [HttpPost]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> Create([FromBody] Trip trip)
    {
        if (trip == null) return BadRequest("Données manquantes");

        var truckExists = await _db.Trucks.AnyAsync(t => t.Id == trip.TruckId);
        if (!truckExists) return BadRequest("Camion invalide");

        trip.Id = Guid.NewGuid();
        trip.CreatedAt = DateTime.UtcNow;
        trip.UpdatedAt = DateTime.UtcNow;

        _db.Trips.Add(trip);
        await _db.SaveChangesAsync();

        return CreatedAtAction(nameof(GetById), new { id = trip.Id }, trip);
    }

    // PUT: api/trips/{id}
    [HttpPut("{id:guid}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> Update(Guid id, [FromBody] Trip updated)
    {
        var trip = await _db.Trips.FindAsync(id);
        if (trip == null) return NotFound();

        var truckExists = await _db.Trucks.AnyAsync(t => t.Id == updated.TruckId);
        if (!truckExists) return BadRequest("Camion invalide");

        trip.TruckId = updated.TruckId;
        trip.Route = updated.Route;
        trip.TripDate = updated.TripDate;
        trip.NetProfit = updated.NetProfit;
        trip.Status = updated.Status;
        trip.UpdatedAt = DateTime.UtcNow;

        await _db.SaveChangesAsync();
        return Ok(trip);
    }

    // DELETE: api/trips/{id}
    [HttpDelete("{id:guid}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> Delete(Guid id)
    {
        var trip = await _db.Trips.FindAsync(id);
        if (trip == null) return NotFound();

        _db.Trips.Remove(trip);
        await _db.SaveChangesAsync();
        return NoContent();
    }
}
