/**
 * Geocoding service for converting coordinates to addresses
 * Uses OpenStreetMap Nominatim API (free, no API key required)
 */

export interface GeocodeResult {
  formattedAddress: string;
  streetNumber?: string;
  route?: string;
  locality?: string;
  sublocality?: string;
  city?: string;
  state?: string;
  country?: string;
  postalCode?: string;
  district?: string;
}

/**
 * Convert latitude and longitude to readable address using Nominatim API
 * @param lat - Latitude
 * @param lng - Longitude
 * @returns Promise<GeocodeResult | null>
 */
export async function reverseGeocode(lat: number, lng: number): Promise<GeocodeResult | null> {
  try {
    console.log(`🗺️ Reverse geocoding coordinates: ${lat}, ${lng}`);
    
    // Using Nominatim API with detailed format for India
    const response = await fetch(
      `https://nominatim.openstreetmap.org/reverse?` +
      `format=json&` +
      `lat=${lat}&` +
      `lon=${lng}&` +
      `zoom=18&` +
      `addressdetails=1&` +
      `accept-language=en,hi&` +
      `countrycodes=in`, // Focus on India
      {
        headers: {
          'User-Agent': 'SETU-CivicTicket/1.0 (Civic Complaint Portal)',
        }
      }
    );

    if (!response.ok) {
      throw new Error(`Geocoding API error: ${response.status}`);
    }

    const data = await response.json();
    
    if (!data || !data.address) {
      console.log('⚠️ No address data found for coordinates');
      return null;
    }

    console.log('✅ Geocoding successful:', data);

    // Extract address components with Indian context
    const address = data.address;
    const result: GeocodeResult = {
      formattedAddress: data.display_name || '',
      streetNumber: address.house_number,
      route: address.road || address.path,
      locality: address.neighbourhood || address.suburb,
      sublocality: address.village || address.hamlet,
      city: address.city || address.town || address.municipality,
      district: address.state_district || address.county,
      state: address.state,
      country: address.country,
      postalCode: address.postcode,
    };

    return result;

  } catch (error) {
    console.error('❌ Reverse geocoding failed:', error);
    return null;
  }
}

/**
 * Format address for Indian context
 * @param result - GeocodeResult
 * @returns Formatted address string
 */
export function formatIndianAddress(result: GeocodeResult): string {
  const parts: string[] = [];

  // Add house number and road
  if (result.streetNumber && result.route) {
    parts.push(`${result.streetNumber}, ${result.route}`);
  } else if (result.route) {
    parts.push(result.route);
  }

  // Add locality/area
  if (result.locality) {
    parts.push(result.locality);
  } else if (result.sublocality) {
    parts.push(result.sublocality);
  }

  // Add city
  if (result.city) {
    parts.push(result.city);
  }

  // Add district (common in Indian addresses)
  if (result.district && result.district !== result.city) {
    parts.push(result.district);
  }

  // Add state
  if (result.state) {
    parts.push(result.state);
  }

  // Add postal code
  if (result.postalCode) {
    parts.push(result.postalCode);
  }

  return parts.filter(Boolean).join(', ');
}

/**
 * Get short address (for display in UI)
 * @param result - GeocodeResult
 * @returns Short formatted address
 */
export function getShortAddress(result: GeocodeResult): string {
  const parts: string[] = [];

  // Road name
  if (result.route) {
    parts.push(result.route);
  }

  // Area/locality
  if (result.locality) {
    parts.push(result.locality);
  } else if (result.sublocality) {
    parts.push(result.sublocality);
  }

  // City
  if (result.city) {
    parts.push(result.city);
  }

  return parts.filter(Boolean).join(', ') || result.formattedAddress;
}