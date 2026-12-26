import { z } from "zod";
import { UNSTATED_IMPACT } from "./impact.js";
export const ActionContractSchema = z.object({
    id: z.string(),
    label: z.string(),
    variant: z.enum(["primary", "secondary", "danger", "outline"]).default("primary"),
    requiredPermission: z.enum(["read", "write", "execute", "admin"]).default("read"),
    blastRadius: z.enum(["low", "medium", "critical"]).default(UNSTATED_IMPACT),
    payload: z.record(z.any()).optional(),
});
//# sourceMappingURL=types.js.map