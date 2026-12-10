// The Radiant integration (Spec 3). It depends on the core; the core never
// depends on it (verification 2).
export { parseRadiantConfig, type RadiantConfig } from "./config.ts";
export { prepareDispatch, type DispatchRequest, type Prepared } from "./dispatch.ts";
export { units, unitsRefusal, type UnitView, type UnitsEnvelope, type UnitsOutcome } from "./units.ts";
export { route, type Adapter, type Route, type RouteInput } from "./route.ts";
export { NO_ADAPTER, type Candidate, type Rule, type Rules, type Unit } from "./validators.ts";

export { readCatalog, type Catalog, type LaunchFacts } from "./catalog.ts";
