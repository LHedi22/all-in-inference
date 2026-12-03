import * as Comlink from "comlink";
import { simApi } from "./sim-api";

// The Simulation lab runs here so the page never freezes; progress callbacks are Comlink proxies.
Comlink.expose(simApi);
