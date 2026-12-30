# Fengshui Analysis System

[简体中文](README.md) | English

> Actively developed and maintained. This project is still under active development and maintenance; features and calculations may change as it is refined.

A traditional Chinese fengshui charting and analysis tool. It works from a building's floor plan and orientation to produce fengshui charts, with the derivation shown step by step so every result can be checked and understood.

## Status

The system is **not yet delivered or fully verified**. The prototype is usable, but the formal product's accuracy gates are not all green yet (G1, G9, G10 and G11 are still partial). Treat results as a reference for study, not as a final professional judgement. See the status declaration in the [Chinese README](README.md) for details.

## Features

- **Core charting** - generates fengshui charts from a floor plan and orientation, with the derivation shown step by step
- **Luopan compass** - compass rings, 24 mountains, flying stars and the nine palaces
- **Flying stars** - annual, monthly, daily and hourly flying stars; the star plate can be rotated for different chart types
- **Terrain analysis** - slope and aspect analysis of the surrounding terrain from elevation data, plus sand/water (mountain/water) analysis
- **Floor plan** - floor plan recognition and room layout analysis
- **Data import** - imports elevation data, imagery and road networks (see the Chinese README for the exact data sources)

## Repository layout

```
code/        formal product code (frontend / backend / shared)
data/        sample data
prototype/   interactive prototype
docs/        documentation and design notes
```

## Quick start

Prototype (no build step needed - open it in a browser, or serve it locally):

```bash
python3 -m http.server 8000 --directory prototype
# then open http://127.0.0.1:8000/
```

Formal product frontend:

```bash
cd code/frontend
python3 -m http.server 8321
# then open http://127.0.0.1:8321/
```

## Sample data

See `data/samples/` for sample datasets, and the Chinese README for the list of bundled samples.

## Notes

- Fengshui is a traditional practice; this tool is for study and reference.
- Chart calculations are still being verified against authoritative references - see the status note above.

## License

MIT License - see [LICENSE](LICENSE).
