import v1 from "../../hands/v1.json";
import { handFileSchema, type HandFile } from "../poker/hand-file";

/** All hand sets the server can score against, keyed by `sessions.hand_set_version`. */
export const HAND_FILES: Record<string, HandFile> = {
  v1: handFileSchema.parse(v1),
};
