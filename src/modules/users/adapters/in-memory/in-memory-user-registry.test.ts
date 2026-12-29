import { describeUserRegistry } from "../testing/describe-user-registry.ts"
import { inMemoryUserRegistry } from "./in-memory-user-registry.ts"

describeUserRegistry("in memory", inMemoryUserRegistry)
