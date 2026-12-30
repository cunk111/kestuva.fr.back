import { describeProductShelf } from "../testing/describe-product-shelf.ts"
import { inMemoryProductShelf } from "./in-memory-product-shelf.ts"

describeProductShelf("in memory", inMemoryProductShelf)
