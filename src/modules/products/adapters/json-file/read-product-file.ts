import type { ProductDraft } from "../../domain/product.ts"

export async function readProductFile(
	_file: string | URL,
): Promise<readonly ProductDraft[]> {
	return []
}
