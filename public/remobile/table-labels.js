// Derive compact captions from the active columns so labels also follow permission changes.
export function prepareTables(root) {
  for (const table of root.querySelectorAll('.table-scroll > table:not(.orders-table, .report-table)')) {
    if (table.tHead?.rows.length !== 1 || table.tBodies.length !== 1) continue;
    const columns = [...table.tHead.rows[0].cells];
    if (!columns.length || columns.some(cell => cell.colSpan !== 1)) continue;
    const labels = columns.map(cell => cell.querySelector('.sr-only') ? '' : cell.textContent.trim());
    const rows = table.tBodies[0].rows;
    if ([...rows].some(row => row.cells.length !== labels.length)) continue;
    table.classList.add('adaptive-table');
    // Keep table semantics when narrow screens switch rows to CSS grid.
    table.setAttribute('role', 'table');
    columns.forEach(cell => cell.setAttribute('scope', 'col'));
    for (const row of rows) {
      row.setAttribute('role', 'row');
      for (let i = 0; i < labels.length; i++) {
        const cell = row.cells[i];
        cell.setAttribute('role', 'cell');
        cell.dataset.cellLabel = labels[i];
      }
    }
  }
}
