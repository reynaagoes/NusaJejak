import { Router } from "express";
import { nearbyTransitQuerySchema, routeQuerySchema } from "@nusajejak/shared";
import type { Limiters } from "../app.js";
import type { Container } from "../container.js";
import { parse } from "../middleware/validate.js";

/** Endpoint publik Location & Transit Access Context. */
export function locationRoutes(c: Container, limiters: Limiters) {
  const r = Router();

  r.get("/locations/nearby-transit", limiters.external, async (req, res) => {
    const q = parse(nearbyTransitQuerySchema, req.query);
    const result = await c.location.nearbyTransit(q.lat, q.lon, q.radius);
    res.json({
      status: result.status,
      source: result.source,
      fetchedAt: result.fetchedAt,
      radiusMeters: q.radius,
      message: result.message,
      points: result.points.map((p) => ({
        id: p.osmRef,
        name: p.name,
        kind: p.kind,
        latitude: p.latitude,
        longitude: p.longitude,
        distanceMeters: p.distanceMeters,
      })),
    });
  });

  r.get("/routes/modes", (_req, res) => {
    res.json({ items: c.location.supportedRouteModes() });
  });

  r.get("/routes", limiters.external, async (req, res) => {
    const q = parse(routeQuerySchema, req.query);
    const result = await c.location.route(
      { lat: q.fromLat, lon: q.fromLon },
      { lat: q.toLat, lon: q.toLon },
      q.mode,
    );
    res.json(result);
  });

  return r;
}
