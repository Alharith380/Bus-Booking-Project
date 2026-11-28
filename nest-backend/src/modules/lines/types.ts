export type RouteDto = {
  id: string;
  originCityId: string;
  destinationCityId: string;
  description?: string;
  isActive: boolean;
  origin?: { id: string; name: string; code: string; isActive: boolean };
  destination?: { id: string; name: string; code: string; isActive: boolean };
};
