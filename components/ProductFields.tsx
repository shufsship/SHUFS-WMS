// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function ProductFields({ p }: { p?: any }) {
  return (
    <>
      <label>SKU<input name="sku" required defaultValue={p?.sku} placeholder="e.g. BOX-001" /></label>
      <label>Name<input name="name" required defaultValue={p?.name} /></label>
      <label>Unit<input name="unit" defaultValue={p?.unit ?? 'pcs'} /></label>
      <label>Unit cost<input name="unit_cost" type="number" step="0.01" min="0" defaultValue={p?.unit_cost ?? 0} /></label>
      <label>Reorder level<input name="reorder_level" type="number" min="0" defaultValue={p?.reorder_level ?? 0} /></label>
      <label>Barcode<input name="barcode" defaultValue={p?.barcode} /></label>
      <label style={{ gridColumn: '1 / -1' }}>Description<input name="description" defaultValue={p?.description} /></label>
    </>
  );
}
