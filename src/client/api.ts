import type { Actions } from "../server/actions";
import { createActionClient } from "./shim";

export const api = createActionClient<typeof Actions>();

export type { ApiRequest, ApiResponse } from "./shim";
