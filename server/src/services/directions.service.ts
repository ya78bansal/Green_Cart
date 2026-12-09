/**
 * Google Directions API Service
 * 
 * Calculates route, distance, and ETA between two points using Google Maps Directions API
 */

interface DirectionsResult {
  duration: number; // minutes
  distance: string; // km
  durationText: string;
  distanceText: string;
  polyline?: string;
}

export const getDirectionsETA = async (
  originCoords: [number, number], // [lng, lat] - farmer location
  destCoords: [number, number] // [lng, lat] - customer location
): Promise<DirectionsResult> => {
  try {
    const apiKey = process.env.GOOGLE_MAPS_API_KEY;
    
    if (!apiKey) {
      console.warn('⚠️ GOOGLE_MAPS_API_KEY not found, using fallback estimate');
      return getFallbackEstimate(originCoords, destCoords);
    }

    // Google API expects lat,lng format
    const origin = `${originCoords[1]},${originCoords[0]}`;
    const destination = `${destCoords[1]},${destCoords[0]}`;

    const url =
      `https://maps.googleapis.com/maps/api/directions/json` +
      `?origin=${origin}` +
      `&destination=${destination}` +
      `&mode=driving` +
      `&key=${apiKey}`;

    console.log('🗺️ Fetching directions from Google Maps API...');
    const res = await fetch(url);
    const data = await res.json();

    if (data.status === 'OK' && data.routes && data.routes[0]) {
      const route = data.routes[0];
      const leg = route.legs[0];

      const result = {
        duration: Math.ceil(leg.duration.value / 60), // convert seconds to minutes
        distance: (leg.distance.value / 1000).toFixed(1), // convert meters to km
        durationText: leg.duration.text,
        distanceText: leg.distance.text,
        polyline: route.overview_polyline?.points,
      };

      console.log(`✅ Directions API: ${result.distanceText}, ${result.durationText}`);
      return result;
    } else {
      console.warn('⚠️ Directions API returned non-OK status:', data.status);
      return getFallbackEstimate(originCoords, destCoords);
    }
  } catch (err) {
    console.warn('⚠️ Directions API failed, using fallback estimate:', err);
    return getFallbackEstimate(originCoords, destCoords);
  }
};

/**
 * Fallback estimate using Haversine formula
 * Used when Google API is unavailable or fails
 */
function getFallbackEstimate(
  originCoords: [number, number],
  destCoords: [number, number]
): DirectionsResult {
  const distanceKm = calculateHaversineDistance(
    originCoords[1],
    originCoords[0],
    destCoords[1],
    destCoords[0]
  );

  // Assume average speed of 20 km/h in city traffic
  const durationMinutes = Math.ceil((distanceKm / 20) * 60);

  return {
    duration: Math.max(durationMinutes, 15), // minimum 15 minutes
    distance: distanceKm.toFixed(1),
    durationText: `~${durationMinutes} mins`,
    distanceText: `~${distanceKm.toFixed(1)} km`,
  };
}

/**
 * Calculate distance between two coordinates using Haversine formula
 */
function calculateHaversineDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371; // Earth's radius in km
  const dLat = toRadians(lat2 - lat1);
  const dLon = toRadians(lon2 - lon1);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function toRadians(degrees: number): number {
  return degrees * (Math.PI / 180);
}
