using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using YaoTransport.Api.Data;

namespace YaoTransport.Api.Controllers;

[ApiController]
[Route("api/finance")]
[Authorize]
public class FinanceController : ControllerBase
{
    private readonly AppDbContext _db;

    // ✅ règle métier (tu m’as donné ces valeurs)
    private const int TripsPerTruckPerMonth = 2;
    private const decimal DefaultNetProfitPerTrip = 2_500_000m;

    public FinanceController(AppDbContext db)
    {
        _db = db;
    }

    /// <summary>
    /// Résumé financier global ou par mois.
    /// Ex:
    ///  - GET /api/finance/summary
    ///  - GET /api/finance/summary?month=2026-02
    /// </summary>
    [HttpGet("summary")]
    public async Task<IActionResult> GetSummary([FromQuery] string? month = null)
    {
        // Base query
        var tripsQuery = _db.Trips.AsNoTracking();

        // Filtre optionnel par mois (YYYY-MM)
        int? year = null;
        int? m = null;

        if (!string.IsNullOrWhiteSpace(month))
        {
            // attend "YYYY-MM"
            var parts = month.Split('-', StringSplitOptions.RemoveEmptyEntries);
            if (parts.Length != 2 || !int.TryParse(parts[0], out var y) || !int.TryParse(parts[1], out var mm))
                return BadRequest("month doit être au format YYYY-MM (ex: 2026-02).");

            if (mm < 1 || mm > 12)
                return BadRequest("month invalide (mois doit être entre 01 et 12).");

            year = y;
            m = mm;

            tripsQuery = tripsQuery.Where(t => t.TripDate.Year == y && t.TripDate.Month == mm);
        }

        // Stats trips
        var totalTrips = await tripsQuery.CountAsync();
        var completedTrips = await tripsQuery.CountAsync(t => t.Status == "Completed");

        // ⚠️ Sum() sur decimal? : on force en nullable pour éviter exception si table vide
        var totalNetProfit = await tripsQuery
            .Select(t => (decimal?)t.NetProfit)
            .SumAsync() ?? 0m;

        // Trucks count (global)
        var trucksCount = await _db.Trucks.AsNoTracking().CountAsync();

        // Forecast (uniquement logique mensuelle — même si month=null, ça reste “prévision mensuelle”)
        var forecastTrips = trucksCount * TripsPerTruckPerMonth;
        var forecastNetProfit = forecastTrips * DefaultNetProfitPerTrip;

        // Top trucks (par bénéfice) — on groupe par plaque
        // NB: on joint Truck pour récupérer PlateNumber
        var topTrucks = await tripsQuery
            .Include(t => t.Truck)
            .GroupBy(t => t.Truck != null ? t.Truck.PlateNumber : t.TruckId.ToString())
            .Select(g => new TopTruckDto
            {
                Truck = g.Key,
                TotalNetProfit = g.Sum(x => x.NetProfit),
                TripsCount = g.Count()
            })
            .OrderByDescending(x => x.TotalNetProfit)
            .Take(5)
            .ToListAsync();

        var result = new FinanceSummaryDto
        {
            Scope = month ?? "global",
            Month = month, // null si global
            TrucksCount = trucksCount,
            TotalTrips = totalTrips,
            CompletedTrips = completedTrips,
            TotalNetProfit = totalNetProfit,
            ForecastTripsPerMonth = forecastTrips,
            ForecastNetProfitPerMonth = forecastNetProfit,
            TopTrucks = topTrucks
        };

        return Ok(result);
    }

    public class FinanceSummaryDto
    {
        public string Scope { get; set; } = "global";       // "global" ou "2026-02"
        public string? Month { get; set; }                  // "YYYY-MM" ou null
        public int TrucksCount { get; set; }

        public int TotalTrips { get; set; }
        public int CompletedTrips { get; set; }
        public decimal TotalNetProfit { get; set; }

        public int ForecastTripsPerMonth { get; set; }
        public decimal ForecastNetProfitPerMonth { get; set; }

        public List<TopTruckDto> TopTrucks { get; set; } = new();
    }

    public class TopTruckDto
    {
        public string Truck { get; set; } = "";
        public decimal TotalNetProfit { get; set; }
        public int TripsCount { get; set; }
    }
}
